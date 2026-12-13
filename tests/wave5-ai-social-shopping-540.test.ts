/*
 * Wave 5, Pricing App PR #540 (AI-answer and social shopping audit), P1 row
 * "Hub, collection and info pages: no og:image". Pages that set their own
 * openGraph/twitter lose the layout's image and twitter card, so each one
 * now builds them through socialMeta().
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { socialMeta } from '../src/lib/social-meta';
import { DEFAULT_OG_IMAGE, DEFAULT_OG_IMAGE_URL } from '../src/lib/seo';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

test('socialMeta returns og:image, og:url and a large twitter card on the brand host', () => {
  const m = socialMeta({ path: '/pick', title: 'T', description: 'D' });
  const og = m.openGraph as Record<string, unknown>;
  const tw = m.twitter as Record<string, unknown>;
  assert.equal(og.url, '/pick');
  assert.equal(og.type, 'website');
  assert.equal(og.title, 'T');
  assert.equal(og.description, 'D');
  assert.deepEqual(og.images, [DEFAULT_OG_IMAGE]);
  assert.equal(tw.card, 'summary_large_image');
  assert.deepEqual(tw.images, [DEFAULT_OG_IMAGE_URL]);
  assert.equal(DEFAULT_OG_IMAGE_URL, 'https://heirloomcribsandmore.com/og-default.jpg');
  assert.doesNotMatch(JSON.stringify(m), /vercel\.app/);
});

test('socialMeta leaves title and description out when not given', () => {
  const m = socialMeta({ path: '/blog' });
  assert.ok(!('title' in (m.openGraph as object)));
  assert.ok(!('description' in (m.twitter as object)));
});

const PAGES: [string, string][] = [
  ['src/app/page.tsx', "path: '/'"],
  ['src/app/collections/page.tsx', "path: '/collections'"],
  ['src/app/builders/page.tsx', "path: '/builders'"],
  ['src/app/pick/page.tsx', "path: '/pick'"],
  ['src/app/blog/page.tsx', "path: '/blog'"],
  ['src/app/products/[category]/page.tsx', 'path: `/products/${slug}`'],
  ['src/app/builders/[builder]/[section]/page.tsx', 'socialMeta({ path, title, description })'],
  ['src/components/builders/content/fishers-quality-products.tsx', "path: '/builders/fishers-quality-products'"],
  ['src/components/builders/content/kids-comfort.tsx', "path: '/builders/kids-comfort'"],
  ['src/components/builders/content/old-town-oak.tsx', "path: '/builders/old-town-oak'"],
];

for (const [file, needle] of PAGES) {
  test(`${file} builds its social tags with socialMeta`, () => {
    const src = read(file);
    assert.ok(src.includes("from '@/lib/social-meta'"), 'imports socialMeta');
    assert.ok(src.includes(needle), `uses ${needle}`);
    assert.doesNotMatch(src, /openGraph:\s*\{[^}]*\}\s*,\s*\n\s*twitter:\s*\{\s*title/);
  });
}

test('the helper has no held or banned wording and no vercel.app host', () => {
  const src = read('src/lib/social-meta.ts');
  assert.doesNotMatch(src, /vercel\.app\s*['"`]/);
  assert.doesNotMatch(src, /nationwide|handcrafted|certified|free shipping|made in usa/i);
});
