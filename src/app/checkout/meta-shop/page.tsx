import type { Metadata } from 'next';
import CheckoutClient from '@/components/checkout/CheckoutClient';
import MetaShopCheckoutClient from '@/components/checkout/MetaShopCheckoutClient';
import type { Recommendation } from '@/components/checkout/AlsoLike';
import recommendations from '@/data/recommendations.json';
import { parseMetaShopProducts, resolveMetaShopProducts } from '@/lib/meta-shop-checkout';
import { sanitizeCouponCode } from '@/lib/meta-shop-cart';

/*
 * Internal landing for the Meta Shop checkout handoff. The public URL is
 * /checkout?products=ID:qty,...&coupon=...&cart_origin=meta_shops; proxy.ts
 * rewrites it here (query string intact) so the plain /checkout stays a static
 * page. Rendered per request so the products are in the server HTML. Unlike the
 * single-product Merchant Center link, bad input never 404s: unknown ids are
 * ignored, and with nothing valid the buyer simply gets the ordinary checkout.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Checkout',
  robots: { index: false, follow: false },
};

const first = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v);

export default async function MetaShopCheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ products?: string | string[]; coupon?: string | string[] }>;
}) {
  const sp = await searchParams;
  const lines = resolveMetaShopProducts(parseMetaShopProducts(first(sp.products)));
  const couponPrefill = sanitizeCouponCode(first(sp.coupon));
  const recs = recommendations as Record<string, Recommendation[]>;

  if (lines.length === 0) {
    return <CheckoutClient recommendations={recs} couponPrefill={couponPrefill} />;
  }
  return (
    <MetaShopCheckoutClient lines={lines} couponPrefill={couponPrefill} recommendations={recs} />
  );
}
