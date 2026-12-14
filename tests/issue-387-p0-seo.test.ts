import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import nextConfig from '../next.config';
import sitemap from '../src/app/sitemap';
import { getBrowsableProducts, getInventory, getTaxonomyNodes } from '../src/lib/content';
import { CRIB_SEO } from '../src/lib/crib-seo';
import {
  HUB_BUILDERS,
  HUB_BUILDERS_HEADING,
  HUB_BUILDERS_SUB,
  HUB_INTRO,
  HUB_QUESTIONS,
  HUB_WHY,
  segmentsText,
} from '../src/lib/crib-hub-copy';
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

test('v4 crib hub (Phil t2998u): approved copy word for word, two builder cards, no FAQPage', () => {
  const copy = {
    intro: 'Our solid hardwood cribs are made to order in brown maple by Amish and craft builders, in the stain you choose. Each 4-in-1 convertible crib grows from a crib into a toddler bed, a day bed and a full-size bed with the conversion kits made for that model.',
    why3: 'Each crib is made to order. See the timeline from order to delivery.',
    q5: 'Where do you deliver? Delivery is available in PA, NJ and MD, with Curbside or White Glove delivery. Shipping is charged separately, and assembly comes only with White Glove. For other states, contact us.',
  };
  assert.equal(HUB_INTRO, copy.intro);
  assert.equal(segmentsText(HUB_WHY[2]), copy.why3);
  assert.equal(HUB_WHY.length, 3);
  assert.equal(HUB_QUESTIONS.length, 5);
  const q5 = HUB_QUESTIONS[4];
  assert.equal(q5.q + ' ' + q5.a, copy.q5);
  assert.equal(HUB_BUILDERS_HEADING, 'Our Amish and craft builders');
  assert.equal(HUB_BUILDERS_SUB, 'Choose a builder to see its cribs.');
  assert.deepEqual(HUB_BUILDERS.map(b => [b.name, b.href]), [
    ['Old Town Oak', '/builders/old-town-oak'],
    ["Fisher's Quality Products", '/builders/fishers-quality-products/cribs'],
  ]);
  const all = [HUB_INTRO, ...HUB_BUILDERS.map(b => b.body), ...HUB_WHY.map(segmentsText), ...HUB_QUESTIONS.map(x => x.q + ' ' + x.a)].join(' ');
  checkCopy('hub', all);
  assert.doesNotMatch(all, /(Old Town Oak|Fisher's Quality Products|Kids Comfort) (is|are) Amish/);
  const comp = read('src/components/products/CribHub.tsx');
  assert.doesNotMatch(comp, /faqPageJsonLd|FAQPage/);
  assert.ok(/Kids Comfort builder card: coming soon/.test(comp));
  const page = read('src/app/products/[category]/page.tsx');
  assert.ok(/slug === 'cribs' && <CribHub \/>/.test(page));
  assert.ok(/collectionPageJsonLd\(/.test(page));
  assert.doesNotMatch(page, /faqPageJsonLd/);
  for (const b of HUB_BUILDERS) assert.ok(existsSync(resolve(root, 'public' + b.image.src)), b.image.src);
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
  assert.ok(text.includes('We ship in PA, NJ and MD. Contact us for shipping in other states.'));
  assert.doesNotMatch(text, /made in (?:the )?USA/i);
  assert.match(story, /href="\/products\/cribs"/);
  for (const s of ['arched-top', 'bloomington', 'darlington', 'hudson', 'mission', 'moyerton', 'princeton']) {
    assert.match(story, new RegExp('href="/product/' + s + '"'));
  }
});
