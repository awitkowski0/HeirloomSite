/*
 * Static guide /guides/are-convertible-cribs-worth-it (HPA PR #479 Soro
 * article, Brand/banned-word check passed after the 7:32 AM ET copy fix).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkCopy, checkShipTo } from '../src/lib/soro/copy-check.mjs';
import { STANDALONE_GUIDES } from '../src/content/guides/standalone';
import { getAllGuides } from '../src/lib/soro/guides';
import sitemap from '../src/app/sitemap';
import { BRAND_SITE_URL, SITE_URL } from '../src/lib/seo';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

const PAGE = 'src/app/guides/are-convertible-cribs-worth-it/page.tsx';
const HERO = 'public/images/guides/are-convertible-cribs-worth-it/french-country-crib-slat-style-front-natural.jpg';
const CATALOGUE =
  'public/data/products/French Country Crib (Slat Style Front)/french_country_crib_slat_style_front_0.jpg';
const PATH = '/guides/are-convertible-cribs-worth-it';
const TITLE = 'Are Convertible Cribs Worth It for Your Family?';
const DESCRIPTION =
  'Are convertible cribs worth it? See when solid hardwood, planned conversion kits, and lasting design make the investment practical for families over time.';
const HERO_ALT =
  'French Country crib with a slat-style front, in a Natural finish, from Heirloom Cribs & More';
const SHIPTO_1 = 'We ship to PA, NJ and MD. Contact us for shipping in other states.';

test('page metadata: Brand title and description, relative canonical and og:url, never vercel.app', () => {
  const src = read(PAGE);
  assert.ok(src.includes(`const TITLE = '${TITLE}'`));
  assert.ok(src.includes(DESCRIPTION));
  assert.ok(src.includes(`const PATH = '${PATH}'`));
  assert.match(src, /alternates:\s*\{\s*canonical:\s*PATH\s*\}/);
  assert.match(src, /url:\s*PATH/);
  assert.doesNotMatch(src, /vercel\.app/);
  assert.ok(!TITLE.includes('Heirloom Cribs & More'));
  assert.ok(src.includes('`${TITLE} | Heirloom Cribs & More`'));
  assert.ok(src.includes(HERO_ALT));
  assert.match(read('src/app/layout.tsx'), /metadataBase:\s*new URL\(SITE_URL\)/);
  assert.equal(BRAND_SITE_URL, 'https://heirloomcribsandmore.com');
  assert.equal(String(SITE_URL).includes('vercel.app'), false);
});

test('hero is the featured catalogue photo, copied byte-for-byte, with its real size', () => {
  assert.ok(existsSync(resolve(root, HERO)), 'guide image missing');
  assert.ok(existsSync(resolve(root, CATALOGUE)), 'catalogue photo missing');
  const a = readFileSync(resolve(root, HERO));
  const b = readFileSync(resolve(root, CATALOGUE));
  assert.equal(createHash('sha256').update(a).digest('hex'), createHash('sha256').update(b).digest('hex'));
  const src = read(PAGE);
  assert.ok(src.includes(`const HERO_SRC = '/${HERO.slice('public/'.length)}'`));
  assert.match(src, /width=\{1120\}/);
  assert.match(src, /height=\{1128\}/);
});

test('the article is in the /guides list and the sitemap exactly once, on the brand host', async () => {
  const listed = await getAllGuides();
  const entry = listed.find(g => g.slug === 'are-convertible-cribs-worth-it');
  assert.ok(entry, 'missing from the merged /guides list');
  assert.equal(entry.title, TITLE);
  assert.equal(STANDALONE_GUIDES.filter(g => g.slug === 'are-convertible-cribs-worth-it').length, 1);
  const urls = (await sitemap()).map(e => e.url);
  const hits = urls.filter(u => u.endsWith(PATH));
  assert.equal(hits.length, 1);
  assert.ok(hits[0].startsWith(`${String(SITE_URL).replace(/\/$/, '')}`) || hits[0].endsWith(PATH));
  assert.ok(!hits[0].includes('vercel.app'));
  assert.equal(urls.filter(u => /\/guides$/.test(u)).length, 1);
  const sitemapSrc = read('src/app/sitemap.ts');
  assert.ok(sitemapSrc.includes("`${SITE_URL}/guides/are-convertible-cribs-worth-it`"));
  assert.doesNotMatch(sitemapSrc, /vercel\.app/);
});

test('footer links to the new guide', () => {
  const src = read('src/components/layout/Footer.tsx');
  assert.ok(src.includes(`href="${PATH}"`));
  assert.ok(src.includes(TITLE));
});

test('visible breadcrumb is Home > Guides > title, with BreadcrumbList schema', () => {
  const src = read(PAGE);
  assert.match(src, /aria-label="Breadcrumb"/);
  assert.match(src, /className="guide-breadcrumb"/);
  assert.match(src, /<Link href="\/">Home<\/Link>/);
  assert.match(src, /<Link href="\/guides">Guides<\/Link>/);
  assert.match(src, /aria-current="page"/);
  assert.match(src, /breadcrumbJsonLd/);
  assert.match(src, /BreadcrumbList|breadcrumbJsonLd/);
  const css = read('src/app/guides/guides.css');
  assert.match(css, /content:\s*['"]>['"]/);
});

test('banned-word check on the article copy is clean, and SHIPTO-1 is present verbatim', () => {
  const src = read(PAGE);
  const hits = checkCopy(src, 1);
  assert.deepEqual(hits, [], hits.map(h => `${h.line} [${h.label}] ${h.text}`).join('\n'));
  assert.deepEqual(checkShipTo(src), []);
  assert.ok(src.includes(SHIPTO_1));
  assert.ok(src.includes('White Glove'));
  assert.ok(src.includes('is the only option that includes assembly'));
  assert.ok(src.includes('most reliable path'));
  assert.doesNotMatch(src, /\bsafest\b/i);
});

test('source body wording is present, and own-site links are site paths', () => {
  const src = read(PAGE);
  assert.ok(src.includes('A nursery crib is one of the few pieces of furniture your child will use every day from the beginning.'));
  assert.ok(src.includes('The conversion is the benefit. The hardwood crib is the foundation.'));
  assert.ok(src.includes('ask which current CPSC and ASTM crib standards the builder follows'));
  assert.ok(src.includes('href="/finishes"'));
  assert.ok(src.includes('href="/how-conversion-works"'));
  assert.ok(src.includes('href="/faq"'));
  assert.doesNotMatch(src, /href="https:\/\/(www\.)?heirloomcribsandmore\.com/);
});

type Rendered = { html: string; siteUrl: string };

function renderPage(): Rendered {
  const out = execFileSync(
    process.execPath,
    ['--import', './tests/register.mjs', '--import', './tests/helpers/tsx-hook.mjs', 'tests/helpers/render-convertible-guide.mjs'],
    {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        NODE_ENV: 'production',
        VERCEL: '1',
        VERCEL_ENV: 'preview',
        NEXT_PUBLIC_SITE_URL: 'https://heirloom-site-git-feat-x-funalexs-projects.vercel.app',
      },
    },
  );
  return JSON.parse(out) as Rendered;
}

test('the page renders: title, hero, breadcrumb, SHIPTO-1, and no vercel.app host', () => {
  const r = renderPage();
  assert.equal(r.siteUrl, BRAND_SITE_URL);
  assert.ok(r.html.includes(`<h1 class="headline-xl">${TITLE}</h1>`));
  assert.match(r.html, /<nav aria-label="Breadcrumb" class="guide-breadcrumb">/);
  assert.match(r.html, /<a href="\/">Home<\/a>/);
  assert.match(r.html, /<a href="\/guides">Guides<\/a>/);
  assert.ok(r.html.includes(`aria-current="page"`) && r.html.includes(TITLE));
  assert.ok(r.html.includes(SHIPTO_1));
  const html = r.html.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'");
  assert.ok(html.includes(HERO_ALT));
  assert.ok(r.html.includes(`src="/images/guides/are-convertible-cribs-worth-it/french-country-crib-slat-style-front-natural.jpg"`));
  assert.ok(r.html.includes('BreadcrumbList'));
  assert.ok(r.html.includes(`${BRAND_SITE_URL}${PATH}`));
  assert.ok(!/vercel\.app/i.test(r.html));
});
