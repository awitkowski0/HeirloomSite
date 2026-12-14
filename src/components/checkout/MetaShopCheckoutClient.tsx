'use client';

import { useEffect, useRef } from 'react';
import CheckoutClient from './CheckoutClient';
import type { Recommendation } from './AlsoLike';
import { useCart } from '@/context/useCart';
import { formatPrice } from '@/lib/format';
import type { CheckoutDeeplinkProduct } from '@/lib/checkout-deeplink';
import { metaShopLinesToAdd, stripMetaShopParams } from '@/lib/meta-shop-cart';

interface Props {
  lines: ReadonlyArray<{ product: CheckoutDeeplinkProduct; quantity: number }>;
  /** A sanitised coupon code to pre-fill (not apply), or ''. */
  couponPrefill: string;
  recommendations: Record<string, Recommendation[]>;
}

/**
 * Lands a Meta Shop /checkout?products=... buyer on the normal checkout with
 * the cart filled.
 *
 * The products are resolved on the server from the feed's own ids, so name,
 * price and image come from the catalogue, never the URL. Here they are added to
 * the existing localStorage cart once the stored cart has loaded. Three things
 * keep a reload or a re-render from adding them twice: a ref (React's dev
 * double-invoke), skipping any line the cart already holds, and - once applied -
 * dropping products and coupon from the address bar, so a reload is just the
 * ordinary /checkout with the persisted cart.
 */
export default function MetaShopCheckoutClient({ lines, couponPrefill, recommendations }: Props) {
  const { addToCart, cart, hydrated } = useCart();
  const applied = useRef(false);

  useEffect(() => {
    if (!hydrated || applied.current) return;
    applied.current = true;
    for (const item of metaShopLinesToAdd(cart, lines)) addToCart(item);
    const { pathname, search, hash } = window.location;
    const next = `${pathname}${stripMetaShopParams(search)}${hash}`;
    if (next !== `${pathname}${search}${hash}`) {
      window.history.replaceState(window.history.state, '', next);
    }
  }, [addToCart, cart, hydrated, lines]);

  return (
    <>
      {lines.map(({ product, quantity }) => (
        <section
          key={product.id}
          className="container deeplink-summary"
          aria-label="Selected product"
          data-feed-id={product.id}
        >
          {product.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.image}
              alt={product.productName}
              width={96}
              height={96}
              className="deeplink-summary-image"
            />
          ) : null}
          <div>
            <p className="deeplink-summary-name">{product.productName}</p>
            <p className="deeplink-summary-price">
              <span data-checkout-price={product.priceDollars.toFixed(2)}>
                {formatPrice(product.priceDollars)}
              </span>
              {' · Qty '}
              {quantity}
            </p>
          </div>
        </section>
      ))}
      <CheckoutClient recommendations={recommendations} couponPrefill={couponPrefill} />
    </>
  );
}
