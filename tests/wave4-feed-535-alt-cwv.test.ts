/*
 * Wave 4 (HSS-52): Pricing App #535 feed enrichment, the safe part only, plus
 * the image priority polish. Run with `npm test`.
 *
 * #535 is a proposal; its three Phil decisions (material on 22 rows, age_group
 * on cribs, custom labels) stay OUT of the feed, and this file pins that.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getInventory } from '../src/lib/content';
import {
  FEED_DIMENSIONS_IN,
  feedItems,
  itemDimensionElements,
  merchantFeedXml,
} from '../src/lib/merchant-feed';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const xml = merchantFeedXml();
const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];

function tag(item: string, name: string): string[] {
  return [...item.matchAll(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`, 'g'))].map(m => m[1]);
}
function byId(id: string): string {
  const hit = items.find(i => i.includes(`<g:id>${id}</g:id>`));
  assert.ok(hit, `feed row ${id} missing`);
  return hit;
}

const FRACTIONS: Record<string, number> = { '¼': 0.25, '½': 0.5, '¾': 0.75 };
/** "50¼" -> 50.25, "21½" -> 21.5, "18.75" -> 18.75 */
function inches(raw: string): number {
  const m = raw.match(/^(\d+)?([¼½¾])?$/);
  if (m && (m[1] || m[2])) return Number(m[1] ?? 0) + (m[2] ? FRACTIONS[m[2]] : 0);
  return Number(raw);
}
const NUM = '(\\d+(?:\\.\\d+)?[¼½¾]?|[¼½¾])';
function fromPage(description: string, word: string): number {
  const re = new RegExp(`${NUM}\\s+inches\\s+${word}`, 'i');
  const m = description.match(re);
  assert.ok(m, `page text has no "N inches ${word}"`);
  return inches(m[1]);
}

test('wave 4: feed still has 136 items with unique ids and unique links', () => {
  assert.equal(items.length, 136);
  const ids = items.map(i => tag(i, 'g:id')[0]);
  assert.equal(new Set(ids).size, 136);
  const links = items.map(i => tag(i, 'g:link')[0]);
  assert.equal(new Set(links).size, 136);
});

test('#535: exactly the 15 sourced case goods carry width, height and length in inches', () => {
  const skus = Object.keys(FEED_DIMENSIONS_IN);
  assert.equal(skus.length, 15);
  const withSize = items.filter(i => tag(i, 'g:product_width').length > 0);
  assert.equal(withSize.length, 15);
  assert.deepEqual(
    withSize.map(i => tag(i, 'g:id')[0]).sort(),
    [...skus].sort(),
  );
  for (const item of withSize) {
    for (const name of ['g:product_width', 'g:product_height', 'g:product_length']) {
      const values = tag(item, name);
      assert.equal(values.length, 1, name);
      assert.match(values[0], /^\d+(\.\d+)? in$/, name);
    }
  }
  assert.equal(tag(byId('OTO-1206'), 'g:product_width')[0], '56 in');
  assert.equal(tag(byId('OTO-1206'), 'g:product_height')[0], '35 in');
  assert.equal(tag(byId('OTO-1206'), 'g:product_length')[0], '21 in');
  assert.deepEqual(itemDimensionElements('OTO-1380-nothing'), []);
});

test('#535: every size is the one the product page itself states', () => {
  const inventory = getInventory();
  for (const [sku, [width, height, length]] of Object.entries(FEED_DIMENSIONS_IN)) {
    const item = inventory.find(i => i.sku === sku);
    assert.ok(item, `${sku} missing from inventory`);
    const text = (item.description || '').replace(/\s+/g, ' ');
    assert.equal(fromPage(text, 'wide'), width, `${sku} width`);
    assert.equal(fromPage(text, 'high'), height, `${sku} height`);
    assert.equal(fromPage(text, 'deep'), length, `${sku} length`);
  }
});

test('#535 Phil-gated attributes stay out of the feed', () => {
  for (const name of [
    'g:age_group',
    'g:custom_label_0',
    'g:custom_label_1',
    'g:custom_label_2',
    'g:custom_label_3',
    'g:custom_label_4',
    'g:mpn',
    'g:gtin',
    'g:gender',
    'g:shipping',
  ]) {
    assert.equal(xml.includes(`<${name}>`), false, name);
  }
  // Material is untouched: still the builder base column wherever it was emitted.
  for (const item of items) {
    for (const m of tag(item, 'g:material')) assert.equal(m, 'Solid hardwood, Brown Maple');
  }
});

test('#535 17-row drift stays resolved: the 17 Fisher cribs use the live 3-level type, the 6 wood cribs Antique Slate', () => {
  const fisher = items.filter(i => /<g:id>FQP-\d+[^<]*<\/g:id>/.test(i) && /<g:product_type>Nursery Furniture &gt; Cribs/.test(i));
  assert.equal(fisher.length, 17);
  for (const item of fisher) {
    assert.equal(tag(item, 'g:product_type')[0].split(' &gt; ').length, 3);
  }
  for (const id of ['FQP-101', 'FQP-301', 'FQP-401', 'FQP-501', 'FQP-601', 'FQP-701']) {
    assert.equal(tag(byId(id), 'g:color')[0], 'Antique Slate', id);
  }
  assert.equal(tag(byId('FQP-201-BrownMaple_OCS_100_Antique Slate'), 'g:product_type')[0].endsWith('Arched Top'), true);
});

test('wave 4 feed copy invariants: SHIPTO-1 on every item, brand host only, no banned words', () => {
  const ship = 'We ship in PA, NJ and MD. Contact us for shipping in other states.';
  for (const item of items) {
    assert.ok(tag(item, 'g:product_highlight').includes(ship), tag(item, 'g:id')[0]);
  }
  assert.equal(xml.includes('vercel.app'), false);
  for (const link of [...tag(xml, 'g:link'), ...tag(xml, 'g:image_link')]) {
    assert.ok(link.startsWith('https://heirloomcribsandmore.com/'), link);
  }
  // 'craftsmanship' is not checked here: the Mission crib's catalogue description
  // already carries it (two uses, product.json). That is catalogue copy for Brand,
  // not something this feed PR adds, so it is reported in the PR body instead.
  const banned = [
    ['certi', 'fied'],
    ['hand', 'crafted'],
    ['nation', 'wide'],
    ['free ', 'shipping'],
    ['made in ', 'USA'],
    ['Am', 'ish'],
  ].map(p => p.join(''));
  const lower = xml.toLowerCase();
  for (const word of banned) assert.equal(lower.includes(word.toLowerCase()), false, word);
  assert.equal(/\bWBE\b/.test(xml), false);
  assert.equal(/\(\d{3}\)\s?\d{3}-\d{4}/.test(xml), false);
  assert.ok(feedItems(getInventory()).length === 136);
});

test('CWV: the home hero photo asks for high fetch priority on both render paths', () => {
  const src = readFileSync(resolve(root, 'src/components/home/HomeHero.tsx'), 'utf8');
  assert.equal((src.match(/<Image[\s\S]*?\/>/g) ?? []).filter(b => b.includes('heroImage')).length, 2);
  for (const block of (src.match(/<Image[\s\S]*?\/>/g) ?? []).filter(b => b.includes('heroImage'))) {
    assert.match(block, /priority/);
    assert.match(block, /fetchPriority="high"/);
    assert.match(block, /alt="A nursery furnished/);
  }
});

test('CWV: the first gallery row is not lazy-loaded; later rows stay lazy', () => {
  const card = readFileSync(resolve(root, 'src/components/gallery/GalleryCard.tsx'), 'utf8');
  const browser = readFileSync(resolve(root, 'src/components/gallery/GalleryBrowser.tsx'), 'utf8');
  assert.match(card, /priority\?: boolean/);
  assert.match(card, /priority=\{priority\}/);
  assert.match(browser, /visible\.map\(\(v, i\)/);
  assert.match(browser, /priority=\{i < 3\}/);
});
