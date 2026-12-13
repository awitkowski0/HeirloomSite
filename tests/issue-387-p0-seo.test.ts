import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import nextConfig from '../next.config';
import sitemap from '../src/app/sitemap';
import { getBrowsableProducts, getInventory, getTaxonomyNodes } from '../src/lib/content';
import { CRIB_SEO } from '../src/lib/crib-seo';
import { CRIB_HUB_FAQ, CRIB_HUB_SECTIONS, SHIPTO_1 } from '../src/lib/crib-hub-copy';
import { CRIBS_INTRO } from '../src/lib/s2a-home-cribs-copy';
import { merchantFeedXml } from '../src/lib/merchant-feed';
import { STANDALONE_GUIDES } from '../src/content/guides/standalone';
import { standaloneGuideArticleJsonLd } from '../src/lib/standalone-guide-schema';
import { SITE_URL, skuBuilderCode } from '../src/lib/seo';

/*
 * Pricing App #387 P0 SEO rollout (Phil GO t2987u, #25 Q10 / HOLD-1).
 */
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

const BANNED = /handcrafted|\bcrafted\b|craftsmanship|certified|\bWBE\b|nationwide|free shipping|\bmatch(?:es|ed|ing)?\b|vercel\.app|\$\d/i;
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

function checkCopy(label: string, text: string) {
  assert.doesNotMatch(text, BANNED, label + ': banned word');
  assert.doesNotMatch(text, /made by Old Town Oak/i, label);
  assert.ok(!text.includes('Kid' + "'" + 's Comfort') && !text.includes('Kid\u2019' + 's Comfort'), label);
  assert.doesNotMatch(text, /all (?:of )?(?:our|the) builders are Amish|every builder is Amish/i, label);
  assert.doesNotMatch(text, /\(\d{3}\)\s?\d{3}-\d{4}|\d{3}-\d{3}-\d{4}/, label + ': phone number');
  assert.doesNotMatch(text, /ASTM|CPSC|GREENGUARD|JPMA/, label + ': unattributed safety claim');
}

const cribs = getBrowsableProducts().filter(p => p.category === 'Cribs' || p.category === 'Mini Cribs');

test('every browsable crib has an upgraded, compliant SEO title and meta description', () => {
  assert.equal(cribs.length, 16);
  assert.deepEqual(Object.keys(CRIB_SEO).sort(), cribs.map(c => c.slug).sort());
  for (const c of cribs) {
    const seo = CRIB_SEO[c.slug];
    const full = seo.title + ' | Heirloom Cribs & More';
    assert.ok(full.length >= 50 && full.length <= 70, c.slug + ' title length ' + full.length);
    assert.ok(seo.description.length >= 140 && seo.description.length <= 160, c.slug + ' description length ' + seo.description.length);
    assert.match(full, /Convertible Crib|Crib with Mattress/);
    assert.match(seo.description, /solid (?:brown maple|hardwood)/);
    assert.match(seo.description, /made to order/);
    checkCopy(c.slug, seo.title + ' ' + seo.description);
    // Origin follows the builder on the SKU.
    const sku = getInventory().find(i => i.slug === c.slug && i.sku)?.sku;
    const code = skuBuilderCode(sku);
    assert.equal(seo.builder, code, c.slug);
    if (code === 'FQP') {
      assert.match(seo.description, /Fisher's Quality Products/);
      assert.match(seo.title + seo.description, /in PA/);
      assert.doesNotMatch(seo.description, /USA/);
    } else {
      assert.match(seo.description, /Old Town Oak, made in USA/);
      assert.doesNotMatch(seo.description, /in PA\b(?!, NJ)/);
    }
  }
});

test('product page metadata uses CRIB_SEO; feed.xml titles do not read it (SYNC-1)', () => {
  const page = read('src/app/product/[slug]/[[...variant]]/page.tsx');
  assert.match(page, /\.\.\.FIRST_RECS_BASE_TITLES, \.\.\.CRIB_SEO_TITLES/);
  assert.match(page, /cribSeo\?\.description \?\?/);
  assert.doesNotMatch(read('src/lib/merchant-feed.ts'), /crib-seo|CRIB_SEO/);
  const xml = merchantFeedXml(getInventory());
  for (const seo of Object.values(CRIB_SEO)) assert.ok(!xml.includes(seo.title), 'feed carries ' + seo.title);
});

test('one canonical crib hub: ~1,200 words, visible FAQ, FAQPage parity, SHIPTO-1', () => {
  const sectionText = CRIB_HUB_SECTIONS.flatMap(s => [s.heading, ...s.paragraphs]).join(' ');
  const faqText = CRIB_HUB_FAQ.flatMap(f => [f.question, f.answer]).join(' ');
  const total = words(CRIBS_INTRO) + words(sectionText) + words(faqText);
  assert.ok(total >= 1100 && total <= 1400, 'hub words ' + total);
  checkCopy('hub', sectionText + ' ' + faqText);
  assert.equal(SHIPTO_1, 'We ship to PA, NJ and MD. Contact us for shipping in other states.');
  assert.ok(sectionText.includes(SHIPTO_1));
  assert.match(sectionText, /Amish and craft builders/);
  assert.match(sectionText, /Old Town Oak furniture is made in the USA/);
  assert.match(sectionText, /Fisher's pieces are made in PA/);
  assert.match(sectionText, /Kids Comfort furniture is made in the USA/);
  assert.match(sectionText, /assembly is included only with White Glove/);
  assert.ok(CRIB_HUB_FAQ.length >= 5);
  const comp = read('src/components/products/CribHub.tsx');
  assert.match(comp, /faqPageJsonLd\(CRIB_HUB_FAQ\.map\(f => \(\{ question: f\.question, answerText: f\.answer \}\)\)\)/);
  assert.match(comp, /\{f\.question\}[\s\S]*\{f\.answer\}/);
  assert.match(read('src/app/products/[category]/page.tsx'), /slug === 'cribs' && <CribHub \/>/);
});

test('/products/all-cribs is gone as a route and 308s to /products/cribs', async () => {
  const slugs = getTaxonomyNodes().map(n => n.slug);
  assert.ok(slugs.includes('cribs'));
  assert.ok(!slugs.includes('all-cribs'));
  const list = (await nextConfig.redirects!()) as unknown as Array<Record<string, unknown>>;
  const rule = list.find(r => r.source === '/products/all-cribs');
  assert.ok(rule);
  assert.equal(rule!.destination, '/products/cribs');
  assert.equal(rule!.permanent, true);
});

test('sitemap: 89 URLs, lastmod on every URL, no all-cribs, no vercel.app, no build stamp', async () => {
  const entries = await sitemap();
  assert.equal(entries.length, 89);
  const now = Date.now();
  for (const e of entries) {
    assert.ok(e.lastModified, 'no lastmod: ' + e.url);
    const t = Date.parse(String(e.lastModified));
    assert.ok(Number.isFinite(t), e.url);
    assert.ok(now - t > 60_000 || String(e.lastModified).endsWith('-05:00'), 'looks like a build stamp: ' + e.url);
    assert.doesNotMatch(e.url, /vercel\.app|all-cribs/);
  }
  assert.ok(entries.some(e => e.url.endsWith('/products/cribs')));
  const again = await sitemap();
  assert.deepEqual(again.map(e => e.lastModified), entries.map(e => e.lastModified));
});

test('every standalone guide emits Article JSON-LD on the brand host', () => {
  for (const g of STANDALONE_GUIDES) {
    const page = read('src/app/guides/' + g.slug + '/page.tsx');
    assert.match(page, new RegExp("standaloneGuideArticleJsonLd\\(\\{ slug: '" + g.slug + "'"));
    assert.equal((page.match(/standaloneGuideArticleJsonLd\(/g) ?? []).length, 1);
    const ld = standaloneGuideArticleJsonLd({ slug: g.slug, headline: g.title, description: 'd', image: '/x.jpg' });
    assert.equal(ld['@type'], 'Article');
    assert.equal(ld['@context'], 'https://schema.org');
    assert.equal(ld.headline, g.title);
    assert.equal(ld.dateModified, g.dateModified);
    assert.ok(ld.datePublished);
    const json = JSON.stringify(ld);
    // Brand host in production; SITE_URL resolves to localhost only in local tests.
    assert.ok(json.includes(SITE_URL + '/guides/' + g.slug), json);
    assert.ok(SITE_URL === 'https://heirloomcribsandmore.com' || SITE_URL.startsWith('http://localhost'), SITE_URL);
    assert.doesNotMatch(json, /vercel\.app/);
    assert.ok(ld.author && ld.publisher && ld.mainEntityOfPage && ld.image);
  }
});

test("Fisher's Quality Products page: rich, compliant, made in PA", () => {
  const src = read('src/components/builders/content/fishers-quality-products.tsx');
  const story = src.slice(src.indexOf('export function Story()'));
  const text = story
    .replace(/<[^>]+>/g, ' ')
    .replace(/[{}\x60]/g, ' ')
    .replace(/\$\s*Q\.q7/g, ' ')
    .replace(/export function Story\(\)|return \(|\);|className="[^"]*"/g, ' ');
  const n = words(text);
  assert.ok(n > 650, 'Fisher story words ' + n);
  checkCopy('fishers', text);
  assert.match(text, /made in PA/);
  assert.ok(text.includes('We ship to PA, NJ and MD. Contact us for shipping in other states.'));
  assert.doesNotMatch(text, /made in (?:the )?USA/i);
  assert.match(story, /href="\/products\/cribs"/);
  for (const s of ['arched-top', 'bloomington', 'darlington', 'hudson', 'mission', 'moyerton', 'princeton']) {
    assert.match(story, new RegExp('href="/product/' + s + '"'));
  }
});
