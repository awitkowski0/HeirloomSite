/**
 * Checkout guardrails for AI shopping agents and every other shopper
 * (Phil t3304u, HPA #666). Thresholds live here, not in env.
 *
 * Not marked server-only: the values carry no secrets.
 */

/** Most units of one line, by the kind of piece. */
export const LINE_QUANTITY_CAPS = {
  crib: 2,
  casePiece: 2,
  addon: 4,
} as const;

/** Inventory categories that are cribs. */
export const CRIB_CATEGORIES: readonly string[] = ['Cribs', 'Mini Cribs'];

/** Inventory categories that are case pieces. */
export const CASE_PIECE_CATEGORIES: readonly string[] = [
  'Dressers',
  'Changing Tables',
  'Nightstands',
  'Chests',
];

/** Inventory categories that are add-ons, rail kits and accessories. */
export const ADDON_CATEGORIES: readonly string[] = ['Guard Rails & Conversions', 'Accessories'];

/** Review hold before the deposit is captured. */
export const REVIEW_HOLD = {
  /** Order total in cents above which the order is held for admin review. */
  totalCentsAbove: 600000,
  /** Cart lines above which the order is held for admin review. */
  linesAbove: 6,
} as const;

/** Velocity limit: orders allowed per email or shipping address in the window. */
export const VELOCITY_LIMIT = {
  maxOrders: 2,
  windowHours: 24,
} as const;

/** Shown when a guardrail stops an order. No contractions, no blunt "cannot". */
export const GUARDRAIL_CONTACT_MESSAGE =
  'This order is larger than we can place online. Please contact us, and we will be glad to help you complete it.';
