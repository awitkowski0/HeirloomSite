/*
 * Product JSON-LD (src/lib/seo.ts productJsonLd): one Offer per page, the
 * builder as brand, the no-returns policy. Run with `npm test`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BRAND_SITE_URL, SITE_NAME, builderBrand, productJsonLd } from '../src/lib/seo';

type Ld = Record<string, unknown> & { offers: Record<string, unknown> };

function ld(over: Partial<Parameters<typeof productJsonLd>[0]> = {}): Ld {
  return productJsonLd({
    name: 'Newport Crib in Carbon',
    path: '/product/newport-crib/carbon',
    description: 'A crib',
    images: ['/data/products/Newport%20Crib/newport_crib_3.jpg'],
    sku: 'OTO-1301-BrownMaple_OCS_100_Carbon',
    priceDollars: 1900,
    inStock: true,
    ...over,
  }) as unknown as Ld;
}

test('a colour page is its own product: colour name, colour SKU, its own URL on Product and Offer', () => {
  const p = ld();
  assert.equal(p['@type'], 'Product');
  assert.equal(p.name, 'Newport Crib in Carbon');
  assert.equal(p.sku, 'OTO-1301-BrownMaple_OCS_100_Carbon');
  assert.match(String(p.url), /\/product\/newport-crib\/carbon$/);
  assert.equal(p.offers.url, p.url);
});

test('offers is a single Offer with the page price, USD, availability and NewCondition', () => {
  const o = ld().offers;
  assert.equal(o['@type'], 'Offer');
  assert.equal(o.price, 1900);
  assert.equal(o.priceCurrency, 'USD');
  assert.equal(o.availability, 'https://schema.org/InStock');
  assert.equal(o.itemCondition, 'https://schema.org/NewCondition');
  for (const k of ['lowPrice', 'highPrice', 'offerCount', 'priceValidUntil']) {
    assert.ok(!(k in o), `offers must not carry ${k}`);
  }
  assert.equal(ld({ inStock: false }).offers.availability, 'https://schema.org/OutOfStock');
});

test('brand is the builder (same table as the feed g:brand); Heirloom is the seller', () => {
  assert.deepEqual(ld().brand, { '@type': 'Brand', name: 'Old Town Oak' });
  const fisher = ld({ sku: 'FQP-201-BrownMaple_OCS_100_Seely', name: 'Arched Top in Seely' });
  assert.deepEqual(fisher.brand, { '@type': 'Brand', name: 'Fisher' });
  assert.equal(builderBrand('FQP 112 Madison Nightstand 2 Drawer'), 'Fisher');
  const seller = ld().offers.seller as Record<string, unknown>;
  assert.equal(seller['@type'], 'Organization');
  assert.equal(seller.name, SITE_NAME);
  // No builder prefix (rugs, lamps): the store name, as before.
  assert.deepEqual(ld({ sku: 'rdir-1' }).brand, { '@type': 'Brand', name: SITE_NAME });
});

test('return policy: cancel window with full refund (FiniteReturnWindow, days from the constant), US, links /returns', async () => {
  const { CANCEL_WINDOW_DAYS } = await import('../src/lib/return-policy-text');
  const policy = ld().offers.hasMerchantReturnPolicy as Record<string, unknown>;
  assert.equal(policy['@type'], 'MerchantReturnPolicy');
  assert.equal(policy.returnPolicyCategory, 'https://schema.org/MerchantReturnFiniteReturnWindow');
  assert.equal(policy.merchantReturnDays, CANCEL_WINDOW_DAYS);
  assert.equal(policy.refundType, 'https://schema.org/FullRefund');
  assert.equal(policy.applicableCountry, 'US');
  assert.match(String(policy.merchantReturnLink), /\/returns$/);
});

test('shipping details list Curbside and White Glove for PA/NJ/MD with handling and transit, and no dollar shippingRate', () => {
  type Ship = {
    name: string;
    shippingRate?: unknown;
    shippingDestination: { addressRegion: string[] };
    deliveryTime: {
      handlingTime: { minValue: number; maxValue: number };
      transitTime: { minValue: number; maxValue: number; unitCode: string };
    };
  };
  const ships = ld({ priceDollars: 2500 }).offers.shippingDetails as Ship[];
  assert.equal(ships.length, 2);
  assert.equal(ships[0].name, 'Curbside');
  assert.equal(ships[1].name, 'White Glove');
  assert.equal(ships[0].shippingRate, undefined);
  assert.equal(ships[1].shippingRate, undefined);
  assert.deepEqual(ships[0].shippingDestination.addressRegion, ['PA', 'NJ', 'MD']);
  assert.deepEqual(ships[1].shippingDestination.addressRegion, ['PA', 'NJ', 'MD']);
  assert.deepEqual(
    [ships[0].deliveryTime.handlingTime.minValue, ships[0].deliveryTime.handlingTime.maxValue],
    [30, 40]
  );
  assert.equal(ships[0].deliveryTime.transitTime.minValue, 1);
  assert.equal(ships[0].deliveryTime.transitTime.maxValue, 10);
  assert.equal(ships[0].deliveryTime.transitTime.unitCode, 'DAY');
  const fisher = ld({ sku: 'FQP-101', priceDollars: 2000 }).offers.shippingDetails as Ship[];
  assert.equal(fisher[0].shippingRate, undefined);
  assert.deepEqual(
    [fisher[0].deliveryTime.handlingTime.minValue, fisher[0].deliveryTime.handlingTime.maxValue],
    [50, 70]
  );
  assert.equal(fisher[0].deliveryTime.transitTime.minValue, 1);
  assert.equal(fisher[0].deliveryTime.transitTime.maxValue, 10);
});

test('no invented identifiers, ratings or business address', () => {
  const json = JSON.stringify(ld());
  for (const k of ['aggregateRating', 'review', 'gtin', 'mpn', 'priceValidUntil', 'shippingRate', 'LocalBusiness', 'streetAddress']) {
    assert.ok(!json.includes(`"${k}"`) && !json.includes(`"@type":"${k}"`), `unexpected ${k}`);
  }
  assert.ok(BRAND_SITE_URL.startsWith('https://'));
});

test('return policy text is the exact /returns wording (returns + cancellation), nothing invented', async () => {
  const { readFileSync } = await import('node:fs');
  const { RETURNS_POLICY_TEXT, CANCELLATION_POLICY_TEXT, DEPOSIT_POLICY_TEXT } = await import('../src/lib/seo');
  const page = readFileSync(new URL('../src/app/returns/page.tsx', import.meta.url), 'utf8')
    .replace(/\{' '\}/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');
  // HSS-60: /returns renders the shared constants, so the page source names them.
  assert.ok(page.includes('{RETURNS_POLICY_TEXT}'), 'returns sentence not on /returns');
  assert.ok(page.includes('Cancelling: {CANCELLATION_POLICY_TEXT}'), 'cancellation wording not on /returns');
  const policy = ld().offers.hasMerchantReturnPolicy as Record<string, unknown>;
  assert.equal(
    policy.description,
    `${RETURNS_POLICY_TEXT} Cancelling: ${CANCELLATION_POLICY_TEXT} ${DEPOSIT_POLICY_TEXT}`
  );
  for (const k of ['returnMethod', 'returnShippingFeesAmount', 'restockingFee']) {
    assert.ok(!(k in policy), `no ${k}: nothing is shipped back`);
  }
});

test('no origin / made-in claims in Product markup (PA/NJ/MD is the delivery area only)', () => {
  const p = ld();
  const json = JSON.stringify(p);
  for (const k of ['countryOfOrigin', 'countryOfAssembly', 'areaServed', 'address', 'manufacturer']) {
    assert.ok(!json.includes(`"${k}"`), `unexpected ${k}`);
  }
  assert.doesNotMatch(json, /pennsylvania|made in|artisan/i);
});
