/*
 * Review hold reaches a person (CoS ask-x5kxzq): the shop alert email that is
 * already sent on checkout carries a visible REVIEW flag. Run with npm test.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sendQuoteAlert } from '../src/lib/email';
import { reviewHoldFor } from '../src/lib/order-guardrails';
import type { PricedCart, ShippingDetails } from '../src/lib/pricing';
import type { QuoteResult } from '../src/lib/quote';

const env = process.env as Record<string, string | undefined>;

const shipping: ShippingDetails = {
  email: 'parent@example.com', phone: '717-555-0100', firstName: 'Test', lastName: 'Parent',
  address: '12 Main St', city: 'Lancaster', state: 'PA', zip: '17601',
};
const quote = {
  orderRef: 'HC-TEST01', invoiceId: 'in_test', customerId: 'cus_test',
  split: { dueNowCents: 350000, dueLaterCents: 350000 }, paymentOption: 'deposit',
} as unknown as QuoteResult;

function cart(totalCents: number, n: number): PricedCart {
  return {
    lines: Array.from({ length: n }, () => ({
      productName: 'Addison Crib', wood: 'Natural', stainName: 'Natural',
      unitCents: 100000, quantity: 1, lineCents: 100000, addons: [],
    })),
    shippingMethod: 'threshold', subtotalCents: totalCents, discountCents: 0, coupon: null,
    shippingCents: 0, taxCents: 0, totalCents,
  };
}

async function capture(priced: PricedCart, flags: readonly string[]) {
  const saved = { r: env.RESEND_API_KEY, f: env.ORDER_FROM_EMAIL, n: env.ORDER_NOTIFICATION_EMAIL, s: env.STRIPE_SECRET_KEY };
  env.RESEND_API_KEY = 'test-key'; env.ORDER_FROM_EMAIL = 'orders@example.com';
  env.ORDER_NOTIFICATION_EMAIL = 'owner@example.com'; delete env.STRIPE_SECRET_KEY;
  const realFetch = globalThis.fetch;
  const sent: Array<{ subject: string; html: string }> = [];
  globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
    sent.push(JSON.parse(String(init?.body)));
    return new Response('{}', { status: 200 });
  }) as typeof fetch;
  try {
    await sendQuoteAlert(priced, shipping, quote, false, flags);
  } finally {
    globalThis.fetch = realFetch;
    for (const [k, v] of [['RESEND_API_KEY', saved.r], ['ORDER_FROM_EMAIL', saved.f], ['ORDER_NOTIFICATION_EMAIL', saved.n], ['STRIPE_SECRET_KEY', saved.s]] as const) {
      if (v === undefined) delete env[k]; else env[k] = v;
    }
  }
  return sent[0];
}

test('review hold: the labels read REVIEW: total over $6,000 and REVIEW: more than 6 lines', () => {
  const lines = (n: number) => Array.from({ length: n }, () => ({})) as never[];
  assert.deepEqual(reviewHoldFor({ totalCents: 600001, lines: lines(1) }).reasons, ['REVIEW: total over $6,000']);
  assert.deepEqual(reviewHoldFor({ totalCents: 100000, lines: lines(7) }).reasons, ['REVIEW: more than 6 lines']);
  assert.deepEqual(reviewHoldFor({ totalCents: 700000, lines: lines(7) }).reasons, ['REVIEW: total over $6,000', 'REVIEW: more than 6 lines']);
});

test('review hold: the shop alert subject and body show the REVIEW flag', async () => {
  const priced = cart(700000, 7);
  const hold = reviewHoldFor(priced);
  const mail = await capture(priced, hold.reasons);
  assert.ok(mail, 'alert sent');
  assert.ok(mail.subject.startsWith('REVIEW: '), mail.subject);
  assert.ok(mail.html.includes('REVIEW: total over $6,000'));
  assert.ok(mail.html.includes('REVIEW: more than 6 lines'));
  assert.ok(mail.html.includes('Please review this order before the deposit invoice is sent.'));
});

test('no review hold: the shop alert has no REVIEW flag', async () => {
  const priced = cart(200000, 2);
  assert.equal(reviewHoldFor(priced).hold, false);
  const mail = await capture(priced, []);
  assert.ok(mail, 'alert sent');
  assert.ok(!mail.subject.includes('REVIEW'));
  assert.ok(!mail.html.includes('REVIEW:'));
});
