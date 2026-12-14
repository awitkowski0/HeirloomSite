import 'server-only';
import { MAX_CART_LINES, MAX_QUANTITY_PER_LINE } from './cart-limits';
import {
  checkoutProductForFeedId,
  type CheckoutDeeplinkProduct,
} from './checkout-deeplink';

/**
 * Meta Shop checkout handoff.
 *
 * Meta sends a Shop buyer to
 *   /checkout?products=ID:qty,ID2:qty2&coupon=CODE&cart_origin=meta_shops
 * where each ID is the catalogue item id Meta read from feed.xml, i.e. the
 * feed's g:id (the inventory SKU). The Merchant Center deep link
 * (/checkout/{id}:{qty}, src/lib/checkout-deeplink.ts) already resolves a feed
 * id to a product, price and image from the server-side catalogue; this module
 * adds the multi-line, query-string form on top of it and reuses that resolver,
 * so both entry points agree on every feed id and the URL can never set a
 * price.
 *
 * Feed ids contain spaces (percent-encoded or "+" in a query) but never a comma
 * or a colon, so "," separates lines and the LAST colon in a token separates
 * the quantity.
 */

export interface MetaShopLine {
  /** The feed id (g:id / SKU). */
  id: string;
  /** Whole number in [1, MAX_QUANTITY_PER_LINE]. */
  quantity: number;
}

export interface MetaShopResolvedLine {
  product: CheckoutDeeplinkProduct;
  quantity: number;
}

/** Longest products value read; a real cart is a few hundred characters. */
const MAX_RAW_LENGTH = 4000;

/**
 * Parse "ID:qty,ID2:qty2" into lines. Pure and total (never throws):
 *  - empty tokens and whitespace are ignored;
 *  - a missing quantity means 1;
 *  - a numeric quantity below 1 (0, negatives) drops the token;
 *  - a quantity above MAX_QUANTITY_PER_LINE is clamped to it;
 *  - a non-numeric tail stays part of the id (it will not resolve and is
 *    dropped later);
 *  - a repeated id is merged, quantity clamped again;
 *  - at most MAX_CART_LINES distinct ids are kept.
 * Whether an id exists is decided by resolveMetaShopProducts, not here.
 */
export function parseMetaShopProducts(raw: string | null | undefined): MetaShopLine[] {
  if (typeof raw !== 'string') return [];
  const merged = new Map<string, number>();
  for (const part of raw.slice(0, MAX_RAW_LENGTH).split(',')) {
    const token = part.trim();
    if (!token) continue;
    let id = token;
    let quantity = 1;
    const idx = token.lastIndexOf(':');
    if (idx > 0) {
      const tail = token.slice(idx + 1).trim();
      if (/^-?\d+$/.test(tail)) {
        const q = Number.parseInt(tail, 10);
        if (!Number.isFinite(q) || q < 1) continue;
        quantity = Math.min(q, MAX_QUANTITY_PER_LINE);
        id = token.slice(0, idx).trim();
      }
    }
    if (!id) continue;
    if (!merged.has(id) && merged.size >= MAX_CART_LINES) continue;
    merged.set(id, Math.min((merged.get(id) ?? 0) + quantity, MAX_QUANTITY_PER_LINE));
  }
  return [...merged].map(([id, quantity]) => ({ id, quantity }));
}

/** Resolve lines against the feed's own id set; unknown ids are dropped. */
export function resolveMetaShopProducts(lines: readonly MetaShopLine[]): MetaShopResolvedLine[] {
  const out: MetaShopResolvedLine[] = [];
  for (const line of lines) {
    const product = checkoutProductForFeedId(line.id);
    if (product) out.push({ product, quantity: line.quantity });
  }
  return out;
}
