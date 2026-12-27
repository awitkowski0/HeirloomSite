import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STANDALONE_GUIDES } from '../src/content/guides/standalone';
import { getAllGuides } from '../src/lib/soro/guides';
import sitemap from '../src/app/sitemap';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');
const SLUG = 'when-to-lower-a-crib-mattress';
const PATH = '/guides/' + SLUG;
const TITLE = 'When to Lower a Crib Mattress, and How to Do It';
const DESCRIPTION = 'When to lower a crib mattress: highest for a newborn, middle before sitting up, lowest before standing. AAP guidance plus a quick one-wrench how-to video.';
const src = read('src/app/guides/' + SLUG + '/page.tsx');

function schema(name: string): Record<string, unknown> {
  const m = src.match(new RegExp('const ' + name + ' = ([\\s\\S]*?\\n});'));
  assert.ok(m, name);
  return JSON.parse(m[1]);
}

test('metadata uses the approved title, description and brand-host paths', () => {
  assert.ok(src.includes('const TITLE = ' + JSON.stringify(TITLE) + ';'));
  assert.ok(src.includes(DESCRIPTION));
  assert.equal(DESCRIPTION.length, 154);
  assert.ok(src.includes("const PATH = '" + PATH + "'"));
  assert.match(src, /title: \{ absolute: TITLE \}/);
  assert.match(src, /alternates:\s*\{\s*canonical:\s*PATH\s*\}/);
  assert.match(src, /url:\s*PATH/);
  assert.doesNotMatch(src, /vercel\.app/);
});

test('video and poster are present; video has controls and does not autoplay', () => {
  const video = 'public/images/guides/' + SLUG + '/' + SLUG + '.mp4';
  const poster = 'public/images/guides/' + SLUG + '/' + SLUG + '-poster.webp';
  assert.ok(existsSync(resolve(root, video)));
  assert.ok(existsSync(resolve(root, poster)));
  assert.equal(createHash('sha256').update(readFileSync(resolve(root, video))).digest('hex'), '3c4d8c7dcba396675baf1f394e8448e421d4447f60e65e89a57f3df1bd57b25b');
  const tag = src.match(/<video[\s\S]*?\/>/);
  assert.ok(tag);
  assert.match(tag[0], /preload="metadata"/);
  assert.match(tag[0], /\bcontrols\b/);
  assert.match(tag[0], /\bplaysInline\b/);
  assert.match(tag[0], /poster=\{HERO_SRC\}/);
  assert.doesNotMatch(tag[0], /autoplay|autoPlay|muted/i);
  assert.ok(src.includes('Newport solid wood convertible crib in a nursery, shown with the mattress at its highest setting'));
});

test('VideoObject and FAQPage structured data', () => {
  const v = schema('VIDEO_JSON_LD');
  assert.equal(v['@type'], 'VideoObject');
  assert.equal(v.name, 'How to Lower a Crib Mattress on a Solid Wood Crib');
  assert.equal(v.duration, 'PT56S');
  assert.equal(v.uploadDate, '2026-12-27');
  assert.equal(v.contentUrl, 'https://heirloomcribsandmore.com/images/guides/' + SLUG + '/' + SLUG + '.mp4');
  assert.equal(v.thumbnailUrl, 'https://heirloomcribsandmore.com/images/guides/' + SLUG + '/' + SLUG + '-poster.webp');
  const f = schema('FAQ_JSON_LD');
  assert.equal(f['@type'], 'FAQPage');
  assert.equal((f.mainEntity as unknown[]).length, 5);
});

test('listed on /guides and in the sitemap once; footer and article links', async () => {
  const listed = await getAllGuides();
  assert.equal(listed.filter(g => g.slug === SLUG).length, 1);
  assert.equal(STANDALONE_GUIDES.filter(g => g.slug === SLUG).length, 1);
  const urls = (await sitemap()).map(e => e.url);
  assert.equal(urls.filter(u => u.endsWith(PATH)).length, 1);
  assert.ok(read('src/components/layout/Footer.tsx').includes('href="' + PATH + '"'));
  assert.ok(src.includes('<Link href="/product/newport-crib" className="doc-link">Newport Crib page</Link>'));
  assert.ok(src.includes('<Link href="/guides/crib-conversion-kit-compatibility-checks" className="doc-link">Crib Conversion Kit Compatibility Checks</Link>'));
  assert.match(src, /aria-label="Breadcrumb"/);
});

test('approved copy only, with no banned wording', () => {
  assert.ok(src.includes('Lower a crib mattress before your baby can sit up, and move it to the lowest setting before your baby learns to pull up to stand.'));
  assert.doesNotMatch(src, /WRITER notes|PROOF notes|DRAFT ONLY|VIDEO EMBED/);
  assert.doesNotMatch(src, /certified|\bWBE\b|crafted|craftsmanship|nationwide|free shipping|\bmatch/i);
});
