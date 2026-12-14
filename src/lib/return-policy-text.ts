/**
 * The returns, cancellation and refund wording, in one place (HS #209). The text
 * is the LOCKED wording Phil approved on 2026-12-14 (t3051u), quoted verbatim
 * from FINAL-LOCKED-2026-12-14.md. Every page, FAQ answer, product line,
 * checkout term, email line and the MerchantReturnPolicy JSON-LD description
 * reads from here, so an edit lands in this file only. Keep this file free of
 * imports: client components use it.
 *
 * The cancel window is stated in words, not as a number: it ends at the end of
 * the next business day after the deposit is received, so there is no
 * day-count constant and nothing here belongs in a schema.org day field.
 * House style: no contractions ("not able to"), US spelling ("canceled").
 */

/** Short name for the window, used in the build-start lines. */
export const CANCEL_WINDOW_NAME = '1-business-day cancel window';

/** The one definition of a business day. Stated in full on /returns. */
export const BUSINESS_DAYS_DEFINITION = 'Business days are Monday to Friday, Eastern Time, not counting holidays.';

/* ---------- /returns ---------- */

export const RETURNS_PAGE_INTRO =
  'Every piece we sell is made to order for your nursery. Here is how your order works, when you can still cancel, and what we do if something arrives damaged.';

export const NO_RETURNS_HEADING = 'No returns on made-to-order furniture';

export const NO_RETURNS_BODY =
  'Our builders make each crib, dresser, nightstand and chest in the wood, stain and style you choose. ' +
  'Because each piece is made just for you, we are not able to accept returns, exchanges or refunds.';

export const ORDER_STEP_1 = 'You place your order. Nothing is charged yet, and you can cancel at no cost.';
/** Step 2 is split around the "Terms of Sale" link. */
export const ORDER_STEP_2_BEFORE_LINK =
  'We review it with you. We confirm the details and lead time, then send a secure invoice within 48 hours. Please read our';
export const ORDER_STEP_2_LINK_TEXT = 'Terms of Sale';
export const ORDER_STEP_2_AFTER_LINK = 'before you pay.';
export const ORDER_STEP_3 = 'You pay your deposit. Custom orders need a 50% deposit by credit card or Affirm.';
export const ORDER_STEP_4 =
  'You have 1 business day to cancel. You can cancel in writing until the end of the next business day after we receive your deposit. ' +
  'We will refund your deposit in full. ' +
  BUSINESS_DAYS_DEFINITION;
export const ORDER_STEP_5 =
  'We place your order with the builder. This happens at the end of the next business day after we receive your deposit, and your build starts. ' +
  'From then on, the order can no longer be canceled, and the deposit is non-refundable.';
export const ORDER_STEP_6 =
  'We deliver your furniture. Your balance is due before we schedule delivery. Shipping is charged separately. ' +
  'The shipping shown at checkout is what you pay. Choose Curbside or White Glove. Only White Glove includes assembly. ' +
  'We ship in PA, NJ and MD. Contact us for shipping in other states.';

/** First two sentences of the refund line (also used in the FAQ answer). */
export const REFUND_LINE_SHORT =
  'Canceled orders are refunded to the original form of payment. Processing times vary by bank and Affirm.';

/** The refund line: /returns "Refunds", /terms, checkout. */
export const REFUND_LINE_TEXT =
  REFUND_LINE_SHORT + ' Please contact them with any questions about when your refund will appear.';

/* ---------- /terms and checkout ---------- */

/** Canceling before the deposit is paid. */
export const CANCEL_BEFORE_DEPOSIT_TEXT = 'You can cancel at no cost before you pay your deposit.';

/** Canceling after the deposit is received. */
export const CANCEL_AFTER_DEPOSIT_TEXT =
  'After we receive your deposit, you can cancel in writing until the end of the next business day, before we place your order with the builder, ' +
  'and we will refund your deposit in full. After that, the order can no longer be canceled, and the deposit is non-refundable.';

/** /terms "Cancellation." and the checkout term, after the label. */
export const CANCELLATION_POLICY_TEXT = CANCEL_BEFORE_DEPOSIT_TEXT + ' ' + CANCEL_AFTER_DEPOSIT_TEXT;

/** /terms "No returns." and the checkout term, before "See Returns, Cancellations & Refunds." */
export const NO_RETURNS_TERMS_TEXT =
  'Our cribs, dressers, nightstands and chests are built to your specifications. ' +
  'Because each piece is made just for you, we are not able to accept returns, exchanges or refunds.';

/* ---------- FAQ ---------- */

/** "Can I cancel after I order?", up to the closing "See ... for full details." sentence. */
export const FAQ_CANCEL_ANSWER_BODY =
  'Yes. You can cancel at no cost before you pay your deposit. After we receive your deposit, you have until the end of the next business day to cancel in writing, ' +
  'and we will refund your deposit in full. Once your order goes to the builder, it can no longer be canceled, and the deposit is non-refundable. ' +
  REFUND_LINE_SHORT +
  ' Because each piece is made just for you, we are not able to accept returns, exchanges or refunds.';

export const FAQ_SEE_DETAILS_SENTENCE = 'See Returns, Cancellations & Refunds for full details.';

/** The whole FAQ answer as plain text (FAQ schema, tests). */
export const FAQ_CANCEL_ANSWER_TEXT = FAQ_CANCEL_ANSWER_BODY + ' ' + FAQ_SEE_DETAILS_SENTENCE;

/* ---------- JSON-LD / Merchant ---------- */

/** MerchantReturnPolicy description. The category stays MerchantReturnNotPermitted; the window rides only here. */
export const JSONLD_RETURN_DESCRIPTION =
  'Made-to-order case goods are not eligible for return, exchange or refund. You can cancel at no cost before you pay your deposit. ' +
  'After we receive your deposit, you can cancel in writing until the end of the next business day for a full deposit refund. ' +
  'After that, the order can no longer be canceled, and the deposit is non-refundable. Custom orders require a 50% deposit.';

/* ---------- Product page and checkout ---------- */

/** Product page "Returns" line, collection FAQs, About page. */
export const PRODUCT_NOTE_TEXT =
  'Each piece is made just for you, and we are not able to accept returns, exchanges or refunds. ' +
  'You can cancel at no cost before you pay your deposit. After we receive it, you have until the end of the next business day to cancel in writing for a full deposit refund. ' +
  'After that, the order can no longer be canceled, and the deposit is non-refundable.';

/** The short line, under Add to Cart. Links "Returns, Cancellations & Refunds" to /returns. */
export const SHORT_RETURN_LINE =
  'Each piece is made to order, and we are not able to accept returns, exchanges or refunds. ' +
  'You can cancel at no cost before you pay your deposit. See Returns, Cancellations & Refunds.';
export const RETURNS_LINK_TEXT = 'Returns, Cancellations & Refunds';

/* ---------- Build-start lines ---------- */

/** "Your build starts once your 1-business-day cancel window ends." */
export const BUILD_STARTS_TEXT = 'Your build starts once your ' + CANCEL_WINDOW_NAME + ' ends.';

/** "Once your 1-business-day cancel window ends, we place your order with the builder, and your build starts." */
export function orderGoesToBuilderText(builder: string): string {
  return 'Once your ' + CANCEL_WINDOW_NAME + ' ends, we place your order with ' + builder + ', and your build starts.';
}
