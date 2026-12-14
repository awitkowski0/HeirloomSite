/*
 * Meta Shop checkout handoff: /checkout?products=ID:qty,...&coupon=...&cart_origin=meta_shops.
 * Run with `npm test` (builds the catalogue first).
 *
 * Covers the parser (total, safe), resolution of EVERY g:id the live feed emits
 * (price and image checked against the feed's own g:price / g:image_link), the
 * idempotent cart application, and the coupon pre-fill / URL strip helpers.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { merchantFeedXml } from '@/lib/merchant-feed';
import {
  parseMetaShopProducts,
  resolveMetaShopProducts,
} from '@/lib/meta-shop-checkout';
import {
  metaShopCartItem,
  metaShopLinesToAdd,
  sanitizeCouponCode,
  stripMetaShopParams,
} from '@/lib/meta-shop-cart';
import { MAX_CART_LINES, MAX_QUANTITY_PER_LINE } from '@/lib/cart-limits';

const xml = merchantFeedXml();
const feed = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => {
  const tag = (name: string) =>
    (m[1].match(new RegExp(`<${name}>([^<]*)</${name}>`)) ?? [])[1] ?? '';
  const unescape = (s: string) =>
    s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  return {
    id: unescape(tag('g:id')),
    price: Number.parseFloat(tag('g:price')),
    image: unescape(tag('g:image_link')),
  };
});

test('feed fixture: 136 unique ids, none contain the separators , or :', () => {
  assert.equal(feed.length, 136);
  assert.equal(new Set(feed.map(f => f.id)).size, 136);
  for (const f of feed) {
    assert.ok(f.id.length > 0);
    assert.ok(!/[,:]/.test(f.id), `separator in feed id: ${f.id}`);
  }
});

test('parseMetaShopProducts: single, multiple, qty default, whitespace', () => {
  assert.deepEqual(parseMetaShopProducts('OTO-2201:1'), [{ id: 'OTO-2201', quantity: 1 }]);
  assert.deepEqual(parseMetaShopProducts('A-1:2,B-2:3'), [
    { id: 'A-1', quantity: 2 },
    { id: 'B-2', quantity: 3 },
  ]);
  assert.deepEqual(parseMetaShopProducts('A-1'), [{ id: 'A-1', quantity: 1 }]);
  assert.deepEqual(parseMetaShopProducts(' A-1 : 2 , , B-2 ,'), [
    { id: 'A-1', quantity: 2 },
    { id: 'B-2', quantity: 1 },
  ]);
  // Ids with spaces survive.
  assert.deepEqual(parseMetaShopProducts('FQP 112 Madison Nightstand 2 Drawer:2'), [
    { id: 'FQP 112 Madison Nightstand 2 Drawer', quantity: 2 },
  ]);
});

test('parseMetaShopProducts: URL-encoded values round-trip through URLSearchParams', () => {
  const id = 'FQP 112 Madison Nightstand 2 Drawer';
  for (const query of [
    `products=${encodeURIComponent(id + ':2')}&cart_origin=meta_shops`,
    `products=${encodeURIComponent(id).replace(/%20/g, '+')}%3A2`,
    `products=${id.replace(/ /g, '%20')}:2`,
  ]) {
    const raw = new URLSearchParams(query).get('products');
    assert.deepEqual(parseMetaShopProducts(raw), [{ id, quantity: 2 }], query);
  }
});

test('parseMetaShopProducts: bad quantities and malformed tokens', () => {
  assert.deepEqual(parseMetaShopProducts('A:0'), []);
  assert.deepEqual(parseMetaShopProducts('A:-3,B:1'), [{ id: 'B', quantity: 1 }]);
  assert.deepEqual(parseMetaShopProducts('A:999'), [{ id: 'A', quantity: MAX_QUANTITY_PER_LINE }]);
  assert.deepEqual(parseMetaShopProducts('A:99999999999999999999'), [{ id: 'A', quantity: MAX_QUANTITY_PER_LINE }]);
  // Non-numeric / decimal tail stays in the id, so it will not resolve.
  assert.deepEqual(parseMetaShopProducts('A:abc'), [{ id: 'A:abc', quantity: 1 }]);
  assert.deepEqual(parseMetaShopProducts('A:1.5'), [{ id: 'A:1.5', quantity: 1 }]);
  assert.deepEqual(parseMetaShopProducts(':3'), [{ id: ':3', quantity: 1 }]);
  for (const bad of ['', ' ', ',', ',,,', undefined, null]) {
    assert.deepEqual(parseMetaShopProducts(bad as string | undefined), []);
  }
});

test('parseMetaShopProducts: duplicates merge and clamp, line count is capped', () => {
  assert.deepEqual(parseMetaShopProducts('A:2,A:3'), [{ id: 'A', quantity: 5 }]);
  assert.deepEqual(parseMetaShopProducts('A:15,A:15'), [{ id: 'A', quantity: MAX_QUANTITY_PER_LINE }]);
  const many = Array.from({ length: MAX_CART_LINES + 25 }, (_, i) => `ID${i}:1`).join(',');
  assert.equal(parseMetaShopProducts(many).length, MAX_CART_LINES);
});

test('resolveMetaShopProducts: unknown ids dropped, valid ones kept in order', () => {
  const [a, b] = feed;
  const lines = parseMetaShopProducts(`NOPE:1,${a.id}:2,junk:abc,${b.id}:1,OTO-1301:1`);
  const resolved = resolveMetaShopProducts(lines);
  assert.deepEqual(resolved.map(r => [r.product.id, r.quantity]), [[a.id, 2], [b.id, 1]]);
  assert.deepEqual(resolveMetaShopProducts(parseMetaShopProducts('NOPE:1')), []);
});

test('EVERY feed.xml g:id resolves to its exact product, price and image', () => {
  let resolvedCount = 0;
  for (const f of feed) {
    const raw = new URLSearchParams({ products: `${f.id}:1` }).get('products');
    const [line] = resolveMetaShopProducts(parseMetaShopProducts(raw));
    assert.ok(line, `feed id did not resolve: ${f.id}`);
    assert.equal(line.product.id, f.id);
    assert.equal(line.quantity, 1);
    assert.equal(line.product.priceDollars, f.price, `price mismatch for ${f.id}`);
    assert.ok(line.product.productName.length > 0 && line.product.wood.length > 0 && line.product.stainName.length > 0, f.id);
    assert.ok(line.product.image, `no image for ${f.id}`);
    assert.ok(f.image.endsWith(line.product.image), `image mismatch for ${f.id}: ${line.product.image} vs ${f.image}`);
    const item = metaShopCartItem(line.product, 1);
    assert.equal(item.price, f.price);
    assert.match(item.id, /^ci_/);
    resolvedCount++;
  }
  assert.equal(resolvedCount, 136);
});

test('all 136 ids in one products value resolve (capped at the cart line limit)', () => {
  const raw = feed.map(f => `${f.id}:1`).join(',');
  assert.equal(parseMetaShopProducts(raw).length, MAX_CART_LINES);
  const first = feed.slice(0, MAX_CART_LINES).map(f => f.id);
  assert.deepEqual(resolveMetaShopProducts(parseMetaShopProducts(raw)).map(r => r.product.id), first);
});

test('metaShopLinesToAdd: empty cart adds every line once; re-applying adds nothing', () => {
  const lines = resolveMetaShopProducts(parseMetaShopProducts(`${feed[0].id}:2,${feed[1].id}:1,${feed[0].id}:1`));
  const cart: Array<{ id: string; quantity: number }> = [];
  const first = metaShopLinesToAdd(cart, lines);
  assert.equal(first.length, 2);
  assert.equal(first[0].quantity, 3);
  cart.push(...first);
  assert.deepEqual(metaShopLinesToAdd(cart, lines), []); // reload / StrictMode re-run
  assert.deepEqual(metaShopLinesToAdd(cart, lines), []);
  // A line the shopper removed comes back only on a fresh visit with an empty cart line.
  const after = cart.filter(c => c.id !== first[1].id);
  assert.deepEqual(metaShopLinesToAdd(after, lines).map(i => i.id), [first[1].id]);
});

test('coupon: sanitised for pre-fill only, odd values are a no-op', () => {
  assert.equal(sanitizeCouponCode('WELCOME25'), 'WELCOME25');
  assert.equal(sanitizeCouponCode('  save_10-x '), 'save_10-x');
  for (const bad of ['', ' ', 'a b', '<script>', 'x'.repeat(41), 'a;b', undefined, null]) {
    assert.equal(sanitizeCouponCode(bad as string | undefined), '');
  }
});

test('stripMetaShopParams drops products and coupon, keeps cart_origin and utm', () => {
  assert.equal(stripMetaShopParams('?products=A%3A1&coupon=X&cart_origin=meta_shops'), '?cart_origin=meta_shops');
  assert.equal(stripMetaShopParams('?products=A%3A1&cart_origin=meta_shops&utm_source=ig'), '?cart_origin=meta_shops&utm_source=ig');
  assert.equal(stripMetaShopParams('?products=A%3A1'), '');
  assert.equal(stripMetaShopParams(''), '');
});

test('proxy rewrites /checkout?products=... to /checkout/meta-shop, plain /checkout untouched', () => {
  const src = readFileSync(fileURLToPath(new URL('../src/proxy.ts', import.meta.url)), 'utf8');
  assert.match(src, /pathname === '\/checkout' && req\.nextUrl\.searchParams\.has\('products'\)/);
  assert.match(src, /url\.pathname = '\/checkout\/meta-shop'/);
  assert.match(src, /pathname === '\/checkout\/meta-shop'\) return NextResponse\.next\(\)/);
});
