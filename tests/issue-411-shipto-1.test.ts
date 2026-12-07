import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DELIVERY_AREA_SENTENCE,
  SERVICE_AREA_LINE,
  WAREHOUSE_FOOTER_LINE,
} from '../src/lib/published-contact';
import { SHARED_PRODUCT_HIGHLIGHTS } from '../src/lib/merchant-feed';
import { FACT_DELIVERY } from '../src/lib/product-fact-block';

/*
 * Pricing App #411 SHIPTO-1 (CoS assign comment 7450651351): every
 * customer-facing ship-to string is Phil's exact sentence.
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const EXACT = 'We ship to PA, NJ and MD. Contact us for shipping in other states.';

function walk(dir: string, acc: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next' || name === 'data' || name === '.git') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc);
    else if (/\.(ts|tsx|js|mjs|md|json)$/.test(name)) acc.push(p);
  }
  return acc;
}

test('SHIPTO-1 constants equal the exact public sentence', () => {
  assert.equal(DELIVERY_AREA_SENTENCE, EXACT);
  assert.equal(SERVICE_AREA_LINE, EXACT);
  assert.ok(WAREHOUSE_FOOTER_LINE.endsWith(EXACT));
  assert.equal(SHARED_PRODUCT_HIGHLIGHTS[0], EXACT);
  assert.ok(FACT_DELIVERY.startsWith(EXACT));
});

test('src has no retired ship-to variants; every ship-to line is the exact sentence or a JSX half', () => {
  const re = /ship to|shipping to other/i;
  // Needles built in parts so this file is not itself a retired-variant hit.
  const oldNames = 'We ship to ' + 'Pennsylvania';
  const oldTo = 'shipping to ' + 'other states';
  const serialPa = 'We ship to PA, NJ,' + ' and MD';
  const hits: string[] = [];
  for (const file of walk(root)) {
    const rel = relative(root, file);
    const text = readFileSync(file, 'utf8');
    assert.ok(!text.includes(oldNames), rel + ' still has the retired full-name variant');
    assert.ok(!text.includes(oldTo), rel + ' still has the retired to-other-states variant');
    assert.ok(!text.includes(serialPa), rel + ' still has the retired serial-comma variant');
    if (!rel.startsWith('src/')) continue;
    for (const [i, line] of text.split(/\n/).entries()) {
      if (!re.test(line)) continue;
      const flat = line.replace(/\s+/g, ' ').trim();
      const ok = flat.includes(EXACT) || flat.includes('We ship to PA, NJ and MD.');
      if (!ok) hits.push(`${rel}:${i + 1}: ${flat}`);
    }
  }
  assert.deepEqual(hits, []);
});
