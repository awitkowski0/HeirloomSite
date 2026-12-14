/**
 * The returns and cancellation policy wording, in one place (HSS-60, Phil
 * t3014u; Brand QC passed it with no edits). Every page, FAQ answer, product
 * fact, checkout term and the MerchantReturnPolicy JSON-LD reads from here, so
 * a later edit lands in this file only. Keep this file free of imports: client
 * components use it.
 *
 * THE WINDOW IS ONE EDIT. Phil may switch "1 day" to "24 hours" or "1 business
 * day": change CANCEL_WINDOW_PHRASE (and CANCEL_WINDOW_DAYS if the number of
 * days changes; "24 hours" and "1 business day" are both 1) and every page,
 * test and the schema value follow.
 */

/** How the cancel window reads in customer-facing text: "1 day", "24 hours", "1 business day". */
export const CANCEL_WINDOW_PHRASE = '1 day';

/** The same window as a whole number of days. Not used in the schema: MerchantReturnNotPermitted carries no merchantReturnDays (CoS on HS #209). */
export const CANCEL_WINDOW_DAYS = 1;

/** Made-to-order case goods: no returns, exchanges or refunds. */
export const RETURNS_POLICY_TEXT =
  'Made-to-order case goods cannot be returned, exchanged or refunded.';

/** Cancelling before the deposit is paid. */
export const CANCEL_BEFORE_DEPOSIT_TEXT =
  'You can cancel at no cost at any point before your deposit is paid.';

/** Cancelling after the deposit is received: the cancel window, then final. */
export const CANCEL_AFTER_DEPOSIT_TEXT =
  `After your deposit is received, you have ${CANCEL_WINDOW_PHRASE} to cancel, in writing, before we place your order ` +
  'with the builder, and your deposit is refunded in full. After that, the order cannot be cancelled ' +
  'and the deposit is non-refundable.';

/** The whole cancellation paragraph, after the "Cancelling:" label. */
export const CANCELLATION_POLICY_TEXT = `${CANCEL_BEFORE_DEPOSIT_TEXT} ${CANCEL_AFTER_DEPOSIT_TEXT}`;

/** The full policy as one string: returns sentence, then "Cancelling: ...". */
export const RETURN_AND_CANCEL_POLICY_TEXT = `${RETURNS_POLICY_TEXT} Cancelling: ${CANCELLATION_POLICY_TEXT}`;

/**
 * Same policy with a lower-case first letter, for the product-page "Returns"
 * line, which sits after its label ("Returns" then the text).
 */
export const RETURN_AND_CANCEL_POLICY_LOWER =
  RETURN_AND_CANCEL_POLICY_TEXT.charAt(0).toLowerCase() + RETURN_AND_CANCEL_POLICY_TEXT.slice(1);

/** /returns, "How an order becomes final", last step. */
export const ORDER_PLACED_STEP_TEXT =
  `Your order is placed with the builder. After we receive your deposit, you have ${CANCEL_WINDOW_PHRASE} to cancel, ` +
  'in writing, before we place your order with the builder, and your deposit is refunded in full. ' +
  'After that, the order can no longer be cancelled and the deposit is non-refundable.';

/** About page and builder page: when the order goes to the builder. */
export const ORDER_TO_BUILDER_TEXT =
  'After the cancel window ends, we place the order with the builder and the build starts.';
