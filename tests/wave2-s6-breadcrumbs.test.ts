import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pageBreadcrumbScript } from '../src/lib/page-breadcrumb';

/*
 * HSS-50 / Midnight Wave 2.
 *  - Pricing App #11 S6 (Brand spec, PA PR #528): the 404 and error buttons
 *    read "Back to home" and still link to "/".
 *  - Pricing App #55 a12: BreadcrumbList markup on the info pages and /products.
 *    Markup only; no visible text is added.
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

test('S6: 404 and error buttons read "Back to home" and link to /', () => {
  for (const file of ['src/app/not-found.tsx', 'src/app/error.tsx']) {
    const src = read(file);
    assert.match(src, /<Link href="\/" className="button-secondary">Back to home<\/Link>/, file);
    assert.doesNotMatch(src, /showroom/i, file);
  }
});

test('a12: pageBreadcrumbScript builds one Home > page BreadcrumbList on the brand host', () => {
  const raw = pageBreadcrumbScript('Care & Finishes', '/care');
  assert.doesNotMatch(raw, /[<>]/);
  const data = JSON.parse(raw.replace(/\\u0026/g, '&'));
  assert.equal(data['@type'], 'BreadcrumbList');
  assert.equal(data.itemListElement.length, 2);
  assert.deepEqual(
    data.itemListElement.map((i: { position: number; name: string }) => [i.position, i.name]),
    [[1, 'Home'], [2, 'Care & Finishes']]
  );
  assert.match(data.itemListElement[0].item, /^https?:\/\/[^/]+\/$/);
  assert.match(data.itemListElement[1].item, /\/care$/);
  assert.doesNotMatch(raw, /vercel\.app/);
});

test('a12: the component renders only the script (no visible text)', () => {
  const src = read('src/components/seo/BreadcrumbJsonLd.tsx');
  assert.match(src, /<script\s+type="application\/ld\+json"/);
  assert.match(src, /pageBreadcrumbScript\(name, path\)/);
  assert.doesNotMatch(src, /<(p|div|span|h\d|nav|a)\b/);
});

const PAGES = [
  'returns', 'terms', 'care', 'shipping', 'safety', 'safe-sleep', 'faq', 'timeline', 'finishes',
  'contact', 'about-heirloom', 'how-conversion-works', 'why-hardwood', 'woods-and-finishes', 'privacy', 'products',
];

test('a12: every listed page renders its own BreadcrumbJsonLd with a matching path', () => {
  for (const slug of PAGES) {
    const src = read('src/app/' + slug + '/page.tsx');
    assert.match(src, /import BreadcrumbJsonLd from '@\/components\/seo\/BreadcrumbJsonLd';/, slug);
    const tags = [...src.matchAll(/<BreadcrumbJsonLd name="[^"]+" path="([^"]+)" \/>/g)];
    assert.equal(tags.length, 1, slug);
    assert.equal(tags[0][1], '/' + slug, slug);
  }
});

test('a12: pages that already carried a BreadcrumbList are not given a second one', () => {
  for (const file of [
    'src/app/collections/page.tsx',
    'src/app/collections/[collection]/page.tsx',
    'src/app/builders/page.tsx',
  ]) {
    assert.doesNotMatch(read(file), /<BreadcrumbJsonLd/, file);
  }
});
