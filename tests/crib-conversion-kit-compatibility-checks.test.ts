/*
 * Static guide /guides/crib-conversion-kit-compatibility-checks (Soro article
 * f447066e, copied word for word except the builder-names sentence).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkCopy } from '../src/lib/soro/copy-check.mjs';
import { STANDALONE_GUIDES } from '../src/content/guides/standalone';
import { getAllGuides } from '../src/lib/soro/guides';
import sitemap from '../src/app/sitemap';
import { BRAND_SITE_URL } from '../src/lib/seo';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

const SLUG = 'crib-conversion-kit-compatibility-checks';
const PAGE = 'src/app/guides/' + SLUG + '/page.tsx';
const HERO = 'public/images/guides/' + SLUG + '/addison-crib.jpg';
const CATALOGUE = 'public/data/products/Addison Crib/addison_crib_0.jpg';
const PATH = '/guides/' + SLUG;
const TITLE = 'Crib Conversion Kit Compatibility Checks';
const DESCRIPTION =
  'Crib conversion kit compatibility depends on the exact crib model, hardware, and rail design. Learn what to confirm before you order hardwood furniture.';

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

test('hero is the Addison Crib catalogue photo, copied byte-for-byte', () => {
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

test('banned wording is absent, no builder names, no shipping line needed', () => {
  const src = read(PAGE);
  const hits = checkCopy(src, 1);
  assert.deepEqual(hits, [], hits.map(h => h.line + ' [' + h.label + '] ' + h.text).join('\n'));
  assert.doesNotMatch(src, /old town oak|\bFQP\b|\bKC\b|keystone|kids? comfort|fisher/i);
  assert.doesNotMatch(src, /certified|\bWBE\b|crafted|nationwide|free shipping|\bmatch/i);
  assert.doesNotMatch(src, /we ship to|we deliver/i);
});

test('source wording is present, with the one builder-names edit; own-site links are site paths', () => {
  const src = read(PAGE);
  assert.ok(src.includes('At Heirloom Cribs & More, we offer newly built <Link href="/builders" className="doc-link">solid hardwood furniture</Link>. These are not veneer surfaces over particle board.'));
  assert.ok(src.includes('save the setup instructions, conversion instructions, hardware list'));
  assert.ok(src.includes('consult the CPSC and the instructions provided with your specific furniture.'));
  assert.ok(src.includes('href="/how-conversion-works"') && src.includes('href="/care"'));
  assert.doesNotMatch(src, /href="https:\/\/(www\.)?heirloomcribsandmore\.com/);
});
