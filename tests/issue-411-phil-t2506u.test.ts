/*
 * HeirloomSite PR #190 (Pricing App #411), Phil t2506u relayed by CoS Dec 4, 1:48 PM ET:
 *  1. S4 assembly line, verbatim, on /shipping and the product delivery assurance.
 *  2. No dollar rates on product pages; a relative link to /shipping instead.
 *  3. One delivery-area sentence in the footer, /shipping and product pages.
 * Run with `npm test`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ASSEMBLY_LOCAL_LIMITS_LINE,
  DELIVERY_AREA_CONTACT_HREF,
  DELIVERY_AREA_CONTACT_TEXT,
  DELIVERY_AREA_SENTENCE,
  WAREHOUSE_FOOTER_LINE,
} from '../src/lib/published-contact';
import { getInventory, getProductBySlug } from '../src/lib/content';
import {
  FACT_DELIVERY,
  FACT_SHIPPING,
  factLineParts,
  formatFactLine,
  productFactLines,
} from '../src/lib/product-fact-block';
import { merchantFeedXml } from '../src/lib/merchant-feed';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

/** Flatten a TSX page to its visible text the way the older page tests do. */
function visible(rel: string): string {
  return read(rel)
    .replace(/\{' '\}/g, ' ')
    .replace(/&rsquo;/g, '\u2019')
    .replace(/&amp;/g, '&')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .replace(/ ([.,;])/g, '$1');
}

const S4 =
  'Assembly may not be available everywhere our delivery partners go, because of local limits. Please contact us for full shipping and delivery details before you order.';
const AREA = 'We ship to Pennsylvania, New Jersey, and Maryland. Contact us for shipping to other states.';

test('the two approved sentences are exact', () => {
  assert.equal(ASSEMBLY_LOCAL_LIMITS_LINE, S4);
  assert.equal(DELIVERY_AREA_SENTENCE, AREA);
  assert.equal(DELIVERY_AREA_CONTACT_TEXT, 'Contact us');
  assert.equal(DELIVERY_AREA_CONTACT_HREF, '/contact');
});

test('S4: assembly line is on /shipping (Delivery options) and in the product delivery assurance, verbatim', () => {
  const shipping = visible('src/app/shipping/page.tsx');
  assert.ok(shipping.includes(S4), '/shipping lacks the S4 line');
  // It sits in the Delivery options section, after White Glove, before Delivery charges.
  const opts = shipping.indexOf('Delivery options');
  const at = shipping.indexOf(S4);
  const charges = shipping.indexOf('Delivery charges');
  assert.ok(opts >= 0 && at > opts && at < charges, 'S4 line not in Delivery options');
  assert.ok(shipping.includes('White Glove is the only service that includes assembly. ' + S4));
  const assurances = read('src/components/product/PurchaseAssurances.tsx');
  assert.ok(assurances.includes('ASSEMBLY_LOCAL_LIMITS_LINE'), 'product assurance missing the S4 line');
});

test('delivery-area sentence: footer, /shipping and product pages use the one sentence; "Contact us" links to /contact', () => {
  // Footer: warehouse street line (ADDR-1) kept; sentence replaces the old delivery sentence.
  assert.ok(WAREHOUSE_FOOTER_LINE.includes('4651 A Hanoverville Rd, Bethlehem, PA 18020'));
  assert.ok(WAREHOUSE_FOOTER_LINE.endsWith(` ${AREA}`));
  assert.doesNotMatch(WAREHOUSE_FOOTER_LINE, /We deliver in|other delivery areas/);
  const footer = read('src/components/layout/Footer.tsx');
  assert.match(footer, /<Link href=\{DELIVERY_AREA_CONTACT_HREF\}>\{DELIVERY_AREA_CONTACT_TEXT\}<\/Link>/);
  assert.equal(WAREHOUSE_FOOTER_LINE.split(DELIVERY_AREA_CONTACT_TEXT).length, 2, 'one "Contact us" to link');

  // /shipping: sentence, with a relative /contact link on "Contact us".
  const shipping = visible('src/app/shipping/page.tsx');
  assert.ok(shipping.includes(AREA), '/shipping lacks the delivery-area sentence');
  assert.doesNotMatch(shipping, /We deliver in/);
  assert.match(read('src/app/shipping/page.tsx'), /<Link href="\/contact" className="doc-link">\s*Contact us\s*<\/Link>\{' '\}\s*for shipping to other states/);

  // Product pages: the Delivery fact line.
  assert.ok(FACT_DELIVERY.startsWith(AREA));
  for (const slug of ['hudson', 'addison-crib', 'french-country-4-drawer-dresser']) {
    const product = getProductBySlug(slug)!;
    const delivery = productFactLines(product, product.configurations[0]).find(l => l.label === 'Delivery')!;
    assert.ok(formatFactLine(delivery).includes(AREA), slug);
    const parts = factLineParts(delivery);
    assert.deepEqual(parts.filter(p => typeof p !== 'string'), [{ text: 'Contact us', href: '/contact' }]);
    assert.equal(parts.map(p => (typeof p === 'string' ? p : p.text)).join(''), formatFactLine(delivery));
  }
});

test('Phil said no to dollar rates on product pages: no $175 / $299 anywhere on a product page, link to /shipping instead', () => {
  assert.doesNotMatch(FACT_SHIPPING, /\$|Curbside from|White Glove from/);
  assert.ok(FACT_SHIPPING.includes('See delivery options and charges.'));
  for (const slug of ['hudson', 'addison-crib', 'arched-top', 'nightstand-2-drawer']) {
    const product = getProductBySlug(slug)!;
    const lines = productFactLines(product, product.configurations[0]);
    const shipping = lines.find(l => l.label === 'Shipping')!;
    const text = lines.map(formatFactLine).join('\n');
    assert.doesNotMatch(text, /\$175|\$299|\$\d/, slug);
    assert.deepEqual(
      factLineParts(shipping).filter(p => typeof p !== 'string'),
      [{ text: 'See delivery options and charges.', href: '/shipping' }],
      slug,
    );
  }
  // The product page chrome has no dollar rates either (source level).
  for (const f of [
    'src/components/product/PurchaseAssurances.tsx',
    'src/components/product/ProductFactBlock.tsx',
    'src/lib/product-fact-block.ts',
    'src/lib/delivery-line.ts',
  ]) {
    assert.doesNotMatch(read(f).replace(/\/\*[\s\S]*?\*\//g, ''), /\$175|\$299|\$325|Curbside from|White Glove from/, f);
  }
  // The shipping page copy is unchanged on rates: none added.
  assert.doesNotMatch(visible('src/app/shipping/page.tsx'), /\$\d/);
});

test('content rules: PA/NJ/MD only, no banned words, no new claims in the added copy', () => {
  const added = [S4, AREA, FACT_DELIVERY, FACT_SHIPPING].join(' ');
  assert.doesNotMatch(added, /\b(crafted|handcrafted|certified|WBE|nationwide|free shipping)\b/i);
  assert.doesNotMatch(added, /\bare available\b/);
  assert.doesNotMatch(added, /\bNew York\b|\bDelaware\b|\bVirginia\b/);
  // Feed untouched by this part: still no g:shipping and no dollar highlight.
  const xml = merchantFeedXml(getInventory());
  assert.doesNotMatch(xml, /<g:shipping>/);
  assert.doesNotMatch(xml, /<g:product_highlight>[^<]*\$/);
});
