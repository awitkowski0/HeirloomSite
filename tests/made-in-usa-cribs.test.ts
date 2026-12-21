/*
 * Static guide /guides/made-in-usa-cribs (Soro article 95a9a474, copied word
 * for word from the final proofed copy, 21 Dec 2026). Built like
 * tests/crib-conversion-kit-compatibility-checks.test.ts.
 *
 * The site copy check still holds "made in USA" and "Amish" as origin lines.
 * Phil lifted the Amish hold for "Amish and craft builders" (t2987u, Dec 13)
 * and approved this article (t3317u), so this test checks the brief's banned
 * list directly and allows only those held-origin hits from checkCopy.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkCopy, checkShipTo } from '../src/lib/soro/copy-check.mjs';
import { STANDALONE_GUIDES } from '../src/content/guides/standalone';
import { getAllGuides } from '../src/lib/soro/guides';
import sitemap from '../src/app/sitemap';
import { BRAND_SITE_URL } from '../src/lib/seo';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

const SLUG = 'made-in-usa-cribs';
const PAGE = 'src/app/guides/' + SLUG + '/page.tsx';
const HERO = 'public/images/guides/' + SLUG + '/mackenzie-crib-slat-back.jpg';
const CATALOGUE = 'public/data/products/Mackenzie Crib (Slat Back)/mackenzie_crib_slat_back_0.jpg';
const PATH = '/guides/' + SLUG;
const TITLE = 'Made in USA Cribs Built for the Years Ahead';
const DESCRIPTION =
  'Made in USA cribs can offer solid hardwood, lasting design, and clear conversion planning. Learn what to ask before you order a nursery crib with care.';
const SHIPTO_1 = 'We ship in PA, NJ and MD. Contact us for shipping in other states.';

test('page metadata: title, description, relative canonical and og:url, image alt equals the title', () => {
  const src = read(PAGE);
  assert.ok(src.includes("const TITLE = '" + TITLE + "'"));
  assert.ok(src.includes(DESCRIPTION));
  assert.ok(src.includes("const PATH = '" + PATH + "'"));
  assert.match(src, /alternates:\s*\{\s*canonical:\s*PATH\s*\}/);
  assert.match(src, /url:\s*PATH/);
  assert.match(src, /const HERO_ALT = TITLE;/);
  assert.doesNotMatch(src, /vercel\.app/);
  assert.equal(BRAND_SITE_URL, 'https://heirloomcribsandmore.com');
});

test('hero is the Mackenzie Crib (Slat Back) catalogue photo, copied byte-for-byte', () => {
  assert.ok(existsSync(resolve(root, HERO)));
  const a = readFileSync(resolve(root, HERO));
  const b = readFileSync(resolve(root, CATALOGUE));
  assert.equal(createHash('sha256').update(a).digest('hex'), createHash('sha256').update(b).digest('hex'));
  assert.ok(read(PAGE).includes("const HERO_SRC = '/" + HERO.slice('public/'.length) + "'"));
});

test('listed on /guides and in the sitemap once, footer links to it, breadcrumb is visible', async () => {
  const listed = await getAllGuides();
  assert.equal(listed.filter(g => g.slug === SLUG).length, 1);
  assert.equal(STANDALONE_GUIDES.filter(g => g.slug === SLUG).length, 1);
  const urls = (await sitemap()).map(e => e.url);
  assert.equal(urls.filter(u => u.endsWith(PATH)).length, 1);
  assert.ok(read('src/components/layout/Footer.tsx').includes('href="' + PATH + '"'));
  const src = read(PAGE);
  assert.match(src, /aria-label="Breadcrumb"/);
  assert.match(src, /breadcrumbJsonLd/);
});

/** Visible article text: the body between the hero and the end of the page, tags removed. */
function bodyText(src: string): string {
  const start = src.indexOf('</figure>');
  const end = src.lastIndexOf('</div>');
  return src
    .slice(start, end)
    .replace(/<[^>]+>/g, '')
    .replace(/\{TITLE\}/g, TITLE);
}

test('banned wording is absent, no contractions, no builder names, SHIPTO-1 verbatim', () => {
  const src = read(PAGE);
  const text = bodyText(src);
  assert.doesNotMatch(text, /\b\w+n[\u2019']t\b|\b(it|that|there|here|what|who|he|she|they|we|you|i)[\u2019'](s|re|ve|ll|d|m)\b|\blet[\u2019']s\b/i);
  assert.doesNotMatch(text, /\bcannot\b|\bcan not\b/i);
  assert.doesNotMatch(src, /old town oak|\bFQP\b|\bKC\b|keystone|kids? comfort|fisher/i);
  assert.doesNotMatch(src, /certified|\bWBE\b|crafted|craftsmanship|nationwide|free shipping|\bmatch/i);
  assert.ok(src.includes(SHIPTO_1));
  assert.deepEqual(checkShipTo(src), []);
  // Only the held origin lines "made in" and "Amish" may be flagged by the site copy check.
  const other = checkCopy(src, 1).filter(h => !/^held origin line: (made in|Amish)$/.test(h.label));
  assert.deepEqual(other, [], other.map(h => h.line + ' [' + h.label + '] ' + h.text).join('\n'));
  // "Amish" appears only inside the approved phrase "Amish and craft builders".
  for (const m of text.matchAll(/amish[^.]*/gi)) assert.match(m[0], /^Amish and craft builders/);
});

test('source wording is present; own-site links are site paths, including the product link', () => {
  const src = read(PAGE);
  assert.ok(src.includes('A crib may be the first substantial piece of furniture you choose for your child.'));
  assert.ok(src.includes('leave room for the years this furniture is meant to serve.'));
  assert.ok(src.includes('<Link href="/how-conversion-works" className="doc-link">4-in-1 convertible crib</Link>'));
  assert.ok(src.includes('<Link href="/guides/crib-conversion-kit-compatibility-checks" className="doc-link">a kit</Link>'));
  assert.ok(src.includes('href="/product/mackenzie-crib-slat-back"'));
  assert.doesNotMatch(src, /href="https:\/\/(www\.)?heirloomcribsandmore\.com/);
});
