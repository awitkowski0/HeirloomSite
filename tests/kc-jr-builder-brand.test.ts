import { test } from 'node:test';
import assert from 'node:assert/strict';
import { feedItems, merchantFeedXml, structuredMaterial } from '../src/lib/merchant-feed';
import { SITE_NAME, productJsonLd, resolveBuilderBrand, handlingBusinessDays } from '../src/lib/seo';
import type { InventoryItem } from '../src/types';

type Ld = {
  brand: { name: string };
  offers: { seller: { name: string } };
};

function item(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    productName: 'Test Crib',
    wood: 'Default Title',
    category: 'Cribs',
    collection: null,
    variantType: 'none',
    description: 'A crib',
    extendedDescription: null,
    title: 'Test Crib',
    metaDescription: null,
    basePrice: 2500,
    tags: [],
    sku: 'JR-3202',
    slug: 'test-crib',
    dimensions: null,
    weight: null,
    addons: [],
    includes: [],
    bundle: [],
    related: [],
    stains: [{ name: 'Default Title', inStock: true, priceAddition: 0, image: '/data/products/test.jpg' }],
    ...overrides,
  };
}

function check(i: InventoryItem, expected: string) {
  const p = productJsonLd({
    name: i.productName,
    path: '/product/test-crib',
    description: 'A crib',
    images: ['/data/products/test.jpg'],
    sku: i.sku,
    builder: i.builder,
    vendor: i.vendor,
    priceDollars: i.basePrice,
    inStock: true,
  }) as unknown as Ld;
  assert.equal(p.brand.name, expected);
  assert.equal(p.offers.seller.name, 'Heirloom Cribs & More');
  const xml = merchantFeedXml([i]);
  assert.equal((xml.match(/<item>/g) ?? []).length, 1);
  assert.ok(xml.includes('<g:id>' + i.sku + '</g:id>'));
  assert.ok(xml.includes('<g:brand>' + expected + '</g:brand>'), xml);
}

for (const sku of ['JR-3202', 'JR-3202-BrownMaple_OCS_100_Natural', 'KC-10', 'KC-10-BrownMaple_OCS_100_Natural']) {
  test(sku + ' is Kids Comfort in Product JSON-LD and the merchant feed; Heirloom is the seller', () => {
    const i = item({ sku });
    check(i, 'Kids Comfort');
    assert.equal(structuredMaterial(i), 'Solid hardwood, Brown Maple');
    assert.deepEqual(handlingBusinessDays(sku), { minValue: 40, maxValue: 40 });
    const xml = merchantFeedXml([i]);
    assert.ok(xml.includes('<g:min_handling_time>40</g:min_handling_time>'));
    assert.ok(xml.includes('<g:max_handling_time>40</g:max_handling_time>'));
  });
}

test('declared product builder and vendor take priority over the SKU in both channels', () => {
  check(item({ sku: 'CUSTOM-1', builder: 'Kids Comfort' }), 'Kids Comfort');
  check(item({ sku: 'CUSTOM-2', vendor: 'KC' }), 'Kids Comfort');
  check(item({ sku: 'OTO-10', builder: 'Kids Comfort', vendor: 'Old Town Oak' }), 'Kids Comfort');
  check(item({ sku: 'KC-10', builder: 'Old Town Oak' }), 'Old Town Oak');
  check(item({ sku: 'JR-3202', builder: 'TODO' }), 'Kids Comfort');
  check(item({ sku: 'OTO-10' }), 'Old Town Oak');
});

test('Kids Comfort JR- items with no price or held as drafts stay out of the feed', () => {
  for (const sku of ['JR-3202', 'KC-10']) {
    assert.deepEqual(feedItems([
      item({ sku, basePrice: 0 }),
      item({ sku, basePrice: -1 }),
      item({ sku, basePrice: Number.NaN }),
      item({ sku, draft: true }),
      item({ sku, category: 'Accessories' }),
    ]), []);
  }
  assert.equal(resolveBuilderBrand({ sku: 'JRX-10' }), null);
  assert.equal(SITE_NAME, 'Heirloom Cribs & More');
  const unknown = productJsonLd({
    name: 'Rug', path: '/product/rug', description: 'A rug', images: [],
    sku: 'RUG-1', priceDollars: 100, inStock: true,
  }) as unknown as Ld;
  assert.equal(unknown.brand.name, SITE_NAME);
  assert.equal(unknown.offers.seller.name, SITE_NAME);
});
