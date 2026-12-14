/*
 * Wave 7 landing-page fixes from Google Ads' Wave 6 live landing-page audit
 * (knowledge/processes/google-ads/GOOGLE-ADS-EDITOR-IMPORT-AND-LP-AUDIT-2026-12-13.md
 * in the Pricing App):
 *   P0-1  Mini Newport opened on held Natural -> it now opens on Almond, the
 *         first approved finish.
 *   P1-2  Delivery area, lead time and returns summary directly under Add to Cart.
 *   P1-3  Phone-width sticky Add to Cart bar.
 * Run with `npm test`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { getInventory, getProductBySlug } from '../src/lib/content';
import { defaultConfigurations, itemLink, merchantFeedXml } from '../src/lib/merchant-feed';
import {
  SUMMARY_LEAD_TIME_FQP,
  SUMMARY_LEAD_TIME_OTO,
  SUMMARY_RETURNS,
  purchaseSummaryLines,
} from '../src/lib/purchase-summary';
import {
  FACT_LEAD_TIME_FQP,
  FACT_LEAD_TIME_OTO,
  FACT_RETURNS,
} from '../src/lib/product-fact-block';
import { DELIVERY_AREA_SENTENCE } from '../src/lib/published-contact';
import { PRODUCT_NOTE_TEXT, SHORT_RETURN_LINE } from '../src/lib/return-policy-text';

const SHIPTO_1 = 'We ship in PA, NJ and MD. Contact us for shipping in other states.';
const src = (p: string) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

// Needles are built in parts so this file never contains a banned word itself.
const j = (...p: string[]) => p.join('');
const BANNED = [
  j('certi', 'fied'),
  j('hand', 'crafted'),
  j('craf', 'ted'),
  j('craftsman', 'ship'),
  j('nation', 'wide'),
  j('free ', 'shipping'),
  j('421 ', 'Ma', 'nor'),
  j('Am', 'ish'),
  j('made in ', 'usa'),
  j('american ', 'hardwood'),
  j('W', 'BE'),
];
const BANNED_WORD_RE = [/\bmatch(es|ed|ing)?\b/i];
function assertClean(label: string, text: string) {
  const lower = text.toLowerCase();
  for (const b of BANNED) {
    assert.equal(b === j('W', 'BE') ? /\bWBE\b/.test(text) : lower.includes(b.toLowerCase()), false, `${label}: banned "${b}"`);
  }
  for (const re of BANNED_WORD_RE) assert.equal(re.test(text), false, `${label}: banned ${re}`);
  assert.equal(/\$\s?\d[\d,]*\s*(\/|per)?\s*(shipping|delivery)/i.test(text), false, `${label}: dollar shipping rate`);
  assert.equal(/vercel\.app/i.test(text), false, `${label}: vercel.app`);
}

// ---------- P0-1 Mini Newport default finish ----------

const HELD_MINI_NEWPORT = ['Natural', 'Carbon', 'Earthtone', 'Manchester'];

test('P0-1: Mini Newport opens on Almond, the first approved (non-held) finish, not held Natural', () => {
  const product = getProductBySlug('mini-newport-with-mattress');
  assert.ok(product, 'Mini Newport missing');
  const first = product.configurations[0];
  assert.equal(first.wood, 'Almond');
  assert.ok(!HELD_MINI_NEWPORT.includes(first.wood), 'first configuration must not be a held finish');
  // What the page and the configurator both open on: the first in-stock stain of the first configuration.
  const opening = first.stains.find(s => s.inStock !== false);
  assert.equal(opening?.name, 'Almond');
  assert.match(String(first.sku), /OTO-1380-.*_Almond$/);
});

test('P0-1: no finish is hidden or repriced: all 10 finishes are still on the page, all at the same price', () => {
  const product = getProductBySlug('mini-newport-with-mattress')!;
  const names = product.configurations.map(c => c.wood).sort();
  assert.deepEqual(names, [
    'Almond', 'Asbury Brown', 'Carbon', 'Earthtone', 'Ebony', 'Harvest', 'Manchester', 'Michaels Cherry', 'Natural', 'Sandstone',
  ]);
  for (const c of product.configurations) assert.equal(c.basePrice, 1800, c.wood);
  assert.equal(JSON.parse(src('public/data/products/Mini Newport with Mattress/product.json')).defaultVariant, 'Almond');
});

test('P0-1: the feed follows the page: Almond is the base-page item, Natural links to its own finish URL', () => {
  const inv = getInventory();
  const defaults = [...defaultConfigurations(inv)].filter(i => i.slug === 'mini-newport-with-mattress');
  assert.equal(defaults.length, 1);
  assert.equal(defaults[0].wood, 'Almond');
  assert.equal(itemLink(defaults[0], true), 'https://heirloomcribsandmore.com/product/mini-newport-with-mattress');
  const natural = inv.find(i => i.slug === 'mini-newport-with-mattress' && i.wood === 'Natural')!;
  assert.match(itemLink(natural, false), /^https:\/\/heirloomcribsandmore\.com\/product\/mini-newport-with-mattress\/natural$/);
  const xml = merchantFeedXml(inv);
  assert.equal((xml.match(/<item>/g) ?? []).length, 136, 'feed item count unchanged');
  assert.equal(/vercel\.app/i.test(xml), false);
});

test('P0-1: the other OTO-1380-style products keep their own defaults (change is Mini Newport only)', () => {
  for (const slug of ['newport-crib', 'mackenzie-crib-slat-back']) {
    const p = getProductBySlug(slug);
    assert.ok(p, slug);
    assert.equal(p.configurations[0].wood, 'Natural', slug);
  }
});

// ---------- P1-2 delivery area, lead time, returns beside Add to Cart ----------

test('P1-2: the summary strings equal the published product-facts strings exactly', () => {
  assert.equal(SUMMARY_LEAD_TIME_OTO, FACT_LEAD_TIME_OTO);
  assert.equal(SUMMARY_LEAD_TIME_FQP, FACT_LEAD_TIME_FQP);
  // HS #209: the summary under Add to Cart carries the locked short line; FACT_RETURNS carries the full product note.
  assert.equal(SUMMARY_RETURNS, SHORT_RETURN_LINE);
  assert.equal(FACT_RETURNS, PRODUCT_NOTE_TEXT);
  assert.equal(DELIVERY_AREA_SENTENCE, SHIPTO_1);
});

test('P1-2: the summary shows the exact SHIPTO-1 sentence, the builder lead time and the returns line', () => {
  const oto = purchaseSummaryLines('OTO-1380-BrownMaple_OCS_100_Almond');
  assert.deepEqual(oto.map(l => l.label), ['Delivery', 'Lead time', 'Returns']);
  assert.equal(oto[0].text, SHIPTO_1);
  const fisher = purchaseSummaryLines('FQP-301-BrownMaple_OCS_100_Seely');
  assert.equal(fisher[1].text, SUMMARY_LEAD_TIME_FQP);
  // A builder with no published lead time gets no lead-time line rather than a guess.
  assert.deepEqual(purchaseSummaryLines('rdir-1').map(l => l.label), ['Delivery', 'Returns']);
  assert.deepEqual(purchaseSummaryLines(null).map(l => l.label), ['Delivery', 'Returns']);
});

test('P1-2: the component renders the sentence from purchase-summary lines, with Contact us as a /contact link', () => {
  // .tsx cannot be imported by the test loader, so the component source is checked instead.
  const comp = src('src/components/product/PurchaseSummary.tsx');
  assert.match(comp, /purchaseSummaryLines\(sku\)/);
  assert.match(comp, /<Link href=\{line\.link\.href\}/);
  assert.match(comp, /data-purchase-summary/);
  const [delivery] = purchaseSummaryLines('OTO-1380-x');
  assert.deepEqual(delivery.link, { text: 'Contact us', href: '/contact' });
  assert.ok(delivery.text.includes(delivery.link!.text));
  assertClean('PurchaseSummary lines', purchaseSummaryLines('OTO-1380-x').map(l => l.text).join(' '));
});

test('P1-2: the summary is mounted once, directly after the primary Add to Cart button', () => {
  const cfg = src('src/components/product/ProductConfigurator.tsx');
  assert.equal((cfg.match(/<PurchaseSummary /g) ?? []).length, 1);
  const iButton = cfg.indexOf('{renderAddToCartButton(primaryCtaRef)}');
  const iSummary = cfg.indexOf('<PurchaseSummary ');
  const iCompare = cfg.indexOf('className="product-compare"');
  assert.ok(iButton > 0 && iSummary > iButton && iSummary < iCompare);
});

// ---------- P1-3 sticky mobile Add to Cart ----------

test('P1-3: the sticky bar runs the same handler and label as the real button, only on phone-width screens', () => {
  const cfg = src('src/components/product/ProductConfigurator.tsx');
  assert.match(cfg, /<StickyBuyBar[\s\S]*?targetRef=\{primaryCtaRef\}[\s\S]*?label=\{addToCartLabel\}[\s\S]*?onClick=\{handleAddToCart\}/);
  assert.equal((cfg.match(/<StickyBuyBar/g) ?? []).length, 1);
  const bar = src('src/components/product/StickyBuyBar.tsx');
  assert.match(bar, /role="region"/);
  assert.match(bar, /aria-label="Quick add to cart"/);
  assert.match(bar, /data-sticky-buy-bar/);
  assert.match(bar, /IntersectionObserver/);
  assert.match(bar, /\.bottom-nav/);
  const css = src('src/components/product/StickyBuyBar.module.css');
  assert.match(css, /\.bar \{\s*display: none;/, 'hidden by default (desktop)');
  assert.match(css, /@media \(max-width: 1023px\)/);
  assert.match(css, /position: fixed/);
  assert.match(css, /bottom: var\(--bottom-nav-h, 0px\)/);
  assert.match(css, /visibility: hidden/);
  const z = Number(/z-index: (\d+)/.exec(css)?.[1]);
  assert.ok(z > 50 && z < 900, 'above the bottom nav (50), below the consent banner (900)');
});

test('P1-3: the bar renders into the server HTML but is hidden until the real button has scrolled past', () => {
  const bar = src('src/components/product/StickyBuyBar.tsx');
  assert.match(bar, /data-visible=\{visible \? 'true' : 'false'\}/);
  assert.match(bar, /boundingClientRect\.top < 0/);
  assert.match(bar, /tabIndex=\{visible \? 0 : -1\}/);
});

// ---------- hygiene ----------

test('hygiene: new and changed files have no banned words, dollar shipping rates or vercel.app', () => {
  for (const f of [
    'src/lib/purchase-summary.ts',
    'src/components/product/PurchaseSummary.tsx',
    'src/components/product/PurchaseSummary.module.css',
    'src/components/product/StickyBuyBar.tsx',
    'src/components/product/StickyBuyBar.module.css',
    'src/components/product/ProductConfigurator.tsx',
  ]) {
    assertClean(f, src(f));
  }
});
