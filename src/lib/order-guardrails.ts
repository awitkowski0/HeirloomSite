import 'server-only';

import { getInventory } from './content';
import { PricingError, type IncomingCartLine, type PricedCart } from './pricing';
import {
  ADDON_CATEGORIES,
  CASE_PIECE_CATEGORIES,
  CRIB_CATEGORIES,
  GUARDRAIL_CONTACT_MESSAGE,
  REVIEW_HOLD,
  LINE_QUANTITY_CAPS,
} from './order-guardrails-config';

export class GuardrailError extends PricingError {
  constructor(message = GUARDRAIL_CONTACT_MESSAGE) {
    super(message, 400);
    this.name = 'GuardrailError';
  }
}

/** Cap for one line, from the inventory category of the product. Unknown categories use the add-on cap. */
export function lineCapFor(productName: string, wood: string): number {
  const item = getInventory().find(i => i.productName === productName && i.wood === wood)
    ?? getInventory().find(i => i.productName === productName);
  const category = item?.category ?? '';
  if (CRIB_CATEGORIES.includes(category)) return LINE_QUANTITY_CAPS.crib;
  if (CASE_PIECE_CATEGORIES.includes(category)) return LINE_QUANTITY_CAPS.casePiece;
  if (ADDON_CATEGORIES.includes(category)) return LINE_QUANTITY_CAPS.addon;
  return LINE_QUANTITY_CAPS.addon;
}

/**
 * Per-line quantity caps: crib 2, each case piece 2, add-ons and rail kits 4.
 * Quantities of the same product and wood on separate lines are added together.
 * Throws GuardrailError with the contact-us message when a cap is exceeded.
 */
export function enforceLineQuantityCaps(cart: unknown): void {
  if (!Array.isArray(cart)) return; // priceCart reports a malformed cart.
  const totals = new Map<string, { productName: string; wood: string; qty: number }>();
  for (const raw of cart as IncomingCartLine[]) {
    if (typeof raw !== 'object' || raw === null) continue;
    if (typeof raw.productName !== 'string' || typeof raw.wood !== 'string') continue;
    const qty =
      typeof raw.quantity === 'number' && Number.isInteger(raw.quantity) && raw.quantity > 0
        ? raw.quantity
        : 1;
    const key = raw.productName + '\u0000' + raw.wood;
    const prev = totals.get(key);
    totals.set(key, { productName: raw.productName, wood: raw.wood, qty: (prev?.qty ?? 0) + qty });
  }
  for (const line of totals.values()) {
    if (line.qty > lineCapFor(line.productName, line.wood)) throw new GuardrailError();
  }
}

export interface ReviewHold {
  hold: boolean;
  reasons: string[];
}

/** Review hold: total above $6,000 or more than 6 lines. Reasons are the labels shown in the shop alert. */
export function reviewHoldFor(priced: Pick<PricedCart, 'totalCents' | 'lines'>): ReviewHold {
  const reasons: string[] = [];
  if (priced.totalCents > REVIEW_HOLD.totalCentsAbove) reasons.push('REVIEW: total over $6,000');
  if (priced.lines.length > REVIEW_HOLD.linesAbove) reasons.push('REVIEW: more than 6 lines');
  return { hold: reasons.length > 0, reasons };
}
