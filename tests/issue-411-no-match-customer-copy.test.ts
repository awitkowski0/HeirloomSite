import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/*
 * Pricing App #411: customer-facing src copy must not use match / matching /
 * matched. The three leftover strings CoS named are pinned to the approved
 * wording; a scan of rendered src strings fails if the banned term returns.
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

const BANNED = /\b(?:match|matches|matching|matched)\b|\bto match\b/i;

const PINS: { file: string; after: string; before: string }[] = [
  {
    file: 'src/lib/taxonomy.ts',
    after: 'Wooden toys and play items chosen to coordinate with our crib and dresser finishes.',
    before: 'Wooden toys and play items chosen to match our crib and dresser finishes.',
  },
  {
    file: 'src/components/search/SearchResults.tsx',
    after: 'No results for that search.',
    before: 'Nothing matched that search.',
  },
  {
    file: 'src/components/gallery/GalleryBrowser.tsx',
    after: 'No pieces in that finish yet.',
    before: 'No pieces match that finish.',
  },
];

const stripComments = (s: string) =>
  s
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(n)) out.push(relative(root, p));
  }
  return out;
}

/** Template literals, JSX text, and quoted prose (a space, so not identifiers). */
function customerStrings(src: string): string[] {
  const body = stripComments(src).replace(/^import .*$/gm, '');
  const parts: string[] = [];
  for (const m of body.matchAll(/`([^`]*)`/g)) parts.push(m[1]);
  for (const m of body.matchAll(/'([^'\n]* [^\n']*)'/g)) parts.push(m[1]);
  for (const m of body.matchAll(/"([^"\n]* [^\n"]*)"/g)) parts.push(m[1]);
  for (const m of body.matchAll(/>([^<>{}`]+)</g)) parts.push(m[1]);
  return parts.map(s => s.replace(/\$\{[^}]*\}/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
}

test('NAME-2 follow-up: the three CoS customer strings use the approved wording', () => {
  for (const { file, after, before } of PINS) {
    const text = read(file);
    assert.ok(text.includes(after), `${file} missing approved wording: ${after}`);
    assert.ok(!text.includes(before), `${file} still has the old wording: ${before}`);
  }
});

test("NAME-2 follow-up: no match/matching/matched in customer-facing src strings", () => {
  const hits: string[] = [];
  for (const file of walk(resolve(root, 'src'))) {
    const found = customerStrings(read(file)).filter(s => BANNED.test(s));
    for (const s of found) hits.push(`${file}: ${s}`);
  }
  assert.deepEqual(hits, []);
});
