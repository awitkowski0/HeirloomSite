import { NextResponse } from 'next/server';
import { StripeNotConfiguredError } from '@/lib/stripe-server';
import {
  priceCart,
  cartSubtotalCents,
  validateShipping,
  requireShippingMethod,
  requireTermsAcceptance,
  PricingError,
  type CartCoupon,
} from '@/lib/pricing';
import { resolveCoupon, CouponError } from '@/lib/coupon';
import { isPaymentOption, resolvePaymentOption } from '@/lib/order-terms';
import {
  verifyTurnstile,
  TurnstileError,
  turnstileEnabled,
  TURNSTILE_ACTIONS,
} from '@/lib/turnstile';
import { createQuote } from '@/lib/quote';
import { enforceLineQuantityCaps, reviewHoldFor } from '@/lib/order-guardrails';
import { checkVelocity, recordOrder, normalizeEmail, normalizeAddress } from '@/lib/order-velocity';
import { sendQuoteAlert, sendQuoteConfirmation } from '@/lib/email';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Submit a quote. Nothing is charged here and no card is involved.
 *
 * Replaces POST /api/stripe/create-payment-intent. The shop wants a commitment
 * and a 50% deposit invoiced after review, not a card payment - which is what
 * the terms the customer accepts have said all along.
 *
 * Order of operations is load-bearing. Turnstile runs first because this
 * endpoint now creates Stripe objects AND sends mail to an address the caller
 * supplies; every rejection therefore happens before anything is created and
 * before anything is sent.
 */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  try {
    await verifyTurnstile(
      body.turnstileToken,
      req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for'),
      TURNSTILE_ACTIONS.checkout
    );

    // Per-line quantity caps (Phil t3304u): crib 2, case piece 2, add-ons and rail kits 4.
    enforceLineQuantityCaps(body.cart);

    const shipping = validateShipping(body);
    requireTermsAcceptance(body);

    // Velocity limit (Phil t3304u): at most 2 orders in 24 hours per email or
    // shipping address. Checked before anything is created.
    const velocityKeys = [
      'email:' + normalizeEmail(shipping.email),
      'address:' + normalizeAddress([shipping.address, shipping.city, shipping.state, shipping.zip]),
    ];
    checkVelocity(velocityKeys);

    const requestedPayment = isPaymentOption(body.paymentOption) ? body.paymentOption : 'deposit';
    const shippingMethod = requireShippingMethod(body);

    // Re-resolved here rather than trusted from an earlier /api/coupon/validate
    // call: the cart can have changed since then, and the coupon itself may
    // have been deactivated or expired in the meantime.
    let coupon: CartCoupon | null = null;
    if (typeof body.couponCode === 'string' && body.couponCode.trim() !== '') {
      const subtotalCents = cartSubtotalCents(body.cart);
      const resolved = await resolveCoupon(body.couponCode, subtotalCents);
      coupon = {
        code: resolved.code,
        promotionCodeId: resolved.promotionCodeId,
        amountOffCents: resolved.amountOffCents,
      };
    }

    // Tax depends on the destination AND on the delivery charge, so pricing
    // runs after the address is validated, not alongside it.
    const priced = priceCart(body.cart, shipping.state, shippingMethod, coupon);

    // Affirm has an amount range and the total is only known now. Resolving
    // before createQuote keeps the resolved option inside the order hash, so
    // the invoice a customer gets back is keyed to what we actually billed.
    const paymentOption = resolvePaymentOption(requestedPayment, priced.totalCents);

    // Review hold (Phil t3304u): total above $6,000 or more than 6 lines. The order is
    // still recorded as a draft invoice, which charges nothing; the hold is marked in the
    // shop alert email and logged for admin review before the deposit invoice is sent. Writing the flag onto
    // the Stripe invoice would change the Stripe call, so it is not done here.
    const reviewHold = reviewHoldFor(priced);

    const quote = await createQuote(priced, shipping, paymentOption);
    recordOrder(velocityKeys);
    if (reviewHold.hold) {
      console.warn(
        'REVIEW HOLD before deposit: order ' + quote.orderRef + ' needs admin review (' +
          reviewHold.reasons.join(', ') + ').'
      );
    }

    /*
     * Awaited, not fired and forgotten.
     *
     * Vercel does not guarantee a function keeps running once the response is
     * returned, so a detached promise here is a coin flip on whether anyone is
     * told about the order. Both sends fail soft, so awaiting them cannot fail
     * the request - only delay it.
     */
    const livemode = process.env.STRIPE_SECRET_KEY?.startsWith('sk_live') ?? false;
    const alert = sendQuoteAlert(priced, shipping, quote, livemode, reviewHold.hold ? reviewHold.reasons : []);
    /*
     * Tracked separately from the shop alert because the client is told about
     * it. The success screen used to promise an email unconditionally, which
     * was a lie on any deployment without Resend - and the customer would then
     * wait for a confirmation instead of noting the reference on screen, which
     * in that case is the only record they have.
     */
    let confirmation: Promise<boolean> = Promise.resolve(false);
    /*
     * Belt and braces while Turnstile is unconfigured in production: still
     * record the order and still tell the shop, but do not send mail to an
     * address a stranger typed. That contains any abuse to our own inbox,
     * where it is visible, instead of to third parties whose complaints would
     * burn the sending domain.
     */
    if (turnstileEnabled() || process.env.NODE_ENV !== 'production') {
      confirmation = sendQuoteConfirmation(priced, shipping, quote);
    } else {
      console.error(
        'Turnstile is not configured; skipping the customer confirmation email for ' +
          `${quote.orderRef} rather than mailing an unverified address.`
      );
    }
    const [, confirmationResult] = await Promise.allSettled([alert, confirmation]);
    const confirmationSent =
      confirmationResult.status === 'fulfilled' && confirmationResult.value;

    return NextResponse.json({
      orderRef: quote.orderRef,
      totals: {
        subtotalCents: priced.subtotalCents,
        discountCents: priced.discountCents,
        shippingCents: priced.shippingCents,
        taxCents: priced.taxCents,
        totalCents: priced.totalCents,
      },
      dueNowCents: quote.split.dueNowCents,
      dueLaterCents: quote.split.dueLaterCents,
      // Null on a draft, always - Stripe only mints it at finalisation. Named
      // in the response so the client is not left wondering where it went.
      hostedInvoiceUrl: null as string | null,
      confirmationSent,
    });
  } catch (err) {
    if (err instanceof StripeNotConfiguredError) {
      // 503, not 500: the service is unconfigured, not broken. The message
      // names an absent variable, never a value.
      console.error('quotes: Stripe is not configured.', err.message);
      return NextResponse.json(
        { error: 'Ordering is not configured on this deployment. Please contact us to place your order.' },
        { status: 503 }
      );
    }
    if (err instanceof TurnstileError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof PricingError) {
      // Safe to surface: names a product, a stain or a field, never anything
      // internal.
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof CouponError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('createQuote error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
