import type { CartItem } from '@/types';
import { cartItemId } from '@/context/cartStore';
import { MAX_QUANTITY_PER_LINE } from './cart-limits';
import type { CheckoutDeeplinkProduct } from './checkout-deeplink';

/*
 * The browser half of the Meta Shop checkout handoff (see meta-shop-checkout.ts
 * for the server half). Pure functions, so the "do not add twice" rule is
 * testable without a DOM.
 */

/** The cart line for a resolved feed product, priced from the server catalogue. */
export function metaShopCartItem(product: CheckoutDeeplinkProduct, quantity: number): CartItem {
  const base = {
    productName: product.productName,
    wood: product.wood,
    stainName: product.stainName,
  };
  return {
    ...base,
    id: cartItemId(base),
    price: product.priceDollars,
    image: product.image,
    quantity: Math.min(Math.max(Math.trunc(quantity) || 1, 1), MAX_QUANTITY_PER_LINE),
  };
}

/**
 * The lines still to add. A line the cart already holds is skipped rather than
 * topped up, so reloading the same link (or React running the effect twice)
 * never inflates a quantity. Applying the result and then calling this again
 * with the new cart returns [].
 */
export function metaShopLinesToAdd(
  cart: readonly Pick<CartItem, 'id'>[],
  lines: ReadonlyArray<{ product: CheckoutDeeplinkProduct; quantity: number }>
): CartItem[] {
  const held = new Set(cart.map(line => line.id));
  const out: CartItem[] = [];
  for (const { product, quantity } of lines) {
    const item = metaShopCartItem(product, quantity);
    if (held.has(item.id)) continue;
    held.add(item.id);
    out.push(item);
  }
  return out;
}

/**
 * The coupon value from the link, or '' if it is not a plausible code. Only
 * pre-fills the coupon box: applying a code still goes through the normal
 * Apply button (Turnstile + /api/coupon/validate), so nothing is discounted
 * from the URL alone. Same 40-character ceiling as src/lib/coupon.ts.
 */
export function sanitizeCouponCode(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return '';
  const code = raw.trim();
  return /^[A-Za-z0-9_-]{1,40}$/.test(code) ? code : '';
}

/**
 * The query string with the one-shot handoff params (products, coupon) removed
 * and everything else (cart_origin, utm_*) kept. Returns '' or '?a=b'.
 */
export function stripMetaShopParams(search: string): string {
  const params = new URLSearchParams(search);
  params.delete('products');
  params.delete('coupon');
  const rest = params.toString();
  return rest ? `?${rest}` : '';
}
