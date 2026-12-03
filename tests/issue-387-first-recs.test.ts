/*
 * Pricing App #387 first-recs brief (CoS comment 7378862196): French Country
 * slat crib, French Country collection, Hudson. Run with `npm test`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DESCRIPTION_LINKS,
  FEATURED_FRENCH_COUNTRY_CRIB,
  FIRST_RECS_PRODUCT_SLUGS,
  GUIDE_LINKS,
  HUDSON_SUMMARY,
  PAGE_BASE_TITLES,
  PAGE_H1_NAMES,
  SAFETY_LINE,
} from '../src/lib/first-recs';
import { FRENCH_COUNTRY_INTRO } from '../src/lib/collection-intros';
import { getProductBySlug } from '../src/lib/content';
import { getProductsInCollection } from '../src/lib/collections';
import { BRAND_SITE_URL, SITE_URL, itemListJsonLd, productJsonLd } from '../src/lib/seo';
import { FEED_TITLE_NAMES, productTitleName } from '../src/lib/product-title';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');
const squash = (s: string) =>
  s.replace(/&rsquo;/g, '\u2019').replace(/\{'\s*'\}/g, ' ').replace(/\s+/g, ' ');
assert.equal(BRAND_SITE_URL, 'https://heirloomcribsandmore.com');
const BRAND = SITE_URL; // the brand host in production; seo.ts never emits a *.vercel.app host
const FC = 'french-country-crib-slat-style-front';

test('#387 Hudson title and H1 are the brief wording; the feed title is unchanged', () => {
  assert.equal(PAGE_H1_NAMES.hudson, 'Hudson 4-in-1 Convertible Crib');
  assert.equal(PAGE_BASE_TITLES.hudson, 'Hudson 4-in-1 Convertible Crib, Made in Pennsylvania');
  assert.equal(`${PAGE_BASE_TITLES.hudson} | Heirloom Cribs & More`, 'Hudson 4-in-1 Convertible Crib, Made in Pennsylvania | Heirloom Cribs & More');
  // Feed (Merchant) title is not part of this PR.
  assert.equal(productTitleName('hudson', 'Hudson'), 'Hudson Crib');
  assert.equal(FEED_TITLE_NAMES.hudson, 'Hudson Crib');
  // FC slat crib keeps its title and H1.
  assert.equal(PAGE_H1_NAMES[FC], undefined);
  assert.equal(PAGE_BASE_TITLES[FC], undefined);
  assert.equal(getProductBySlug(FC)?.productName, 'French Country Crib (Slat Style Front)');
});

test('#387 no builder name in the Hudson title; no 3-in-1; no banned words', () => {
  const blob = [PAGE_H1_NAMES.hudson, PAGE_BASE_TITLES.hudson, HUDSON_SUMMARY, SAFETY_LINE, ...GUIDE_LINKS.map(l => l.label), FEATURED_FRENCH_COUNTRY_CRIB.lead, FEATURED_FRENCH_COUNTRY_CRIB.label].join('\n');
  assert.doesNotMatch(PAGE_BASE_TITLES.hudson, /Fisher|Babyletto/);
  assert.doesNotMatch(blob, /3-in-1|nationwide|vercel\.app/i);
  const needles = [['c','r','a','f','t','e','d'], ['c','e','r','t','i','f','i','e','d']].map(a => a.join(''));
  for (const n of needles) assert.equal(blob.toLowerCase().includes(n), false);
  assert.doesNotMatch(blob, /\bWBE\b/);
});

test('#387 Hudson Product JSON-LD name follows the new H1; schema URLs stay on the brand host', () => {
  const ld = productJsonLd({ name: PAGE_H1_NAMES.hudson, path: '/product/hudson', description: 'x', images: ['/a.jpg'], sku: 'FQP-301', priceDollars: 1950, inStock: true }) as Record<string, unknown>;
  assert.equal(ld.name, 'Hudson 4-in-1 Convertible Crib');
  assert.equal(ld.url, `${BRAND}/product/hudson`);
  assert.equal(JSON.stringify(ld).includes('vercel.app'), false);
  assert.equal('aggregateRating' in ld, false);
});

test('#387 summary and safety lines are verbatim from live pages', () => {
  const hudson = getProductBySlug('hudson');
  assert.ok(hudson);
  assert.ok(squash(hudson.configurations[0].description ?? '').includes(HUDSON_SUMMARY));
  const safety = squash(read('src/app/safety/page.tsx'));
  assert.ok(safety.includes(SAFETY_LINE), '/safety must contain the safety line verbatim');
  const footer = squash(read('src/components/layout/Footer.tsx'));
  for (const link of GUIDE_LINKS) {
    const label = link.label.replace(/&/g, '&amp;');
    assert.ok(footer.includes(`href="${link.href}">${label}</Link>`), `footer label for ${link.href}`);
  }
});

test('#387 description links wrap existing wording on exactly the two product slugs', () => {
  assert.deepEqual([...FIRST_RECS_PRODUCT_SLUGS].sort(), [FC, 'hudson']);
  for (const slug of FIRST_RECS_PRODUCT_SLUGS) {
    const description = getProductBySlug(slug)?.configurations[0].description ?? '';
    const rules = DESCRIPTION_LINKS[slug];
    assert.ok(rules && rules.length === 2);
    for (const { re, href } of rules) {
      re.lastIndex = 0;
      assert.ok(re.test(squash(description)), `${slug}: ${href} phrase present in description`);
    }
    assert.deepEqual(rules.map(r => r.href), ['/how-conversion-works', '/finishes']);
  }
});

test('#387 no dimensions are on file, so no Dimensions block or additionalProperty is added', () => {
  for (const slug of FIRST_RECS_PRODUCT_SLUGS) {
    const product = getProductBySlug(slug);
    for (const config of product?.configurations ?? []) {
      assert.equal((config as { dimensions?: unknown }).dimensions ?? null, null, `${slug} has dimensions on file`);
    }
  }
  const page = read('src/app/product/[slug]/[[...variant]]/page.tsx');
  assert.doesNotMatch(page, /additionalProperty|Dimensions/);
});

test('#387 collection: H1, title kept; ItemList has the slat crib; body links to slat crib, care, finishes, safety, conversion', () => {
  assert.equal(FRENCH_COUNTRY_INTRO.h1, 'French Country Cribs and Dressers');
  assert.equal(FRENCH_COUNTRY_INTRO.title, 'French Country Cribs and Dressers | Heirloom Cribs & More');
  const products = getProductsInCollection('French Country');
  assert.ok(products.length >= 13);
  const ld = itemListJsonLd(products, '/collections/french-country') as unknown as { itemListElement: { url: string }[]; url: string };
  assert.ok(ld.itemListElement.some(e => e.url === `${BRAND}/product/${FC}`));
  assert.equal(ld.url, `${BRAND}/collections/french-country`);
  const hrefs = FRENCH_COUNTRY_INTRO.links.map(l => l.href);
  for (const h of ['/care', '/finishes', '/safety', '/how-conversion-works']) assert.ok(hrefs.includes(h), h);
  assert.equal(FEATURED_FRENCH_COUNTRY_CRIB.slug, FC);
  const page = read('src/app/collections/[collection]/page.tsx');
  assert.match(page, /FEATURED_FRENCH_COUNTRY_CRIB\.slug/);
  assert.doesNotMatch(page, /aggregateRating/i);
});

test('#387 product page renders the guide links and summary only for the brief slugs', () => {
  const page = read('src/app/product/[slug]/[[...variant]]/page.tsx');
  assert.match(page, /hasFirstRecsLinks\(slug\) && <ProductGuideLinks \/>/);
  assert.match(page, /SUMMARY_BY_SLUG\[slug\]/);
  assert.doesNotMatch(page, /aggregateRating/i);
});

test('#387 Brand edit (HS #187 comment 7379466218): featured lead reads "The slat-style crib is the <crib link>."', () => {
  assert.equal(FEATURED_FRENCH_COUNTRY_CRIB.lead, 'The slat-style crib is the');
  assert.equal(
    `${FEATURED_FRENCH_COUNTRY_CRIB.lead} ${FEATURED_FRENCH_COUNTRY_CRIB.label}.`,
    'The slat-style crib is the French Country Crib (Slat Style Front).'
  );
  const page = read('src/app/collections/[collection]/page.tsx');
  assert.match(page, /\{FEATURED_FRENCH_COUNTRY_CRIB\.label\}\s*<\/Link>\./);
  assert.doesNotMatch(page + read('src/lib/first-recs.ts'), /lead:\s*'Start with the crib:'/);
});
