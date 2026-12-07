import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/*
 * Pricing App #411 / NAME-2: the builder name is "Kids Comfort", with no
 * apostrophe. Host Ops found "Kid's Comfort" in the footer (PR #192).
 *
 * This test fails if the typo (straight or curly apostrophe, or a common
 * HTML entity) appears in src/ or in tests, except the typo needle in
 * tests/issue-307-titles-no-builder.test.ts (so titles cannot start with
 * it) and the typo() helper in this file.
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Built in parts so this file is not itself a typo hit. */
const typo = (apos: string) => 'Kid' + apos + 's Comfort';
const FORMS = [
  typo("'"),
  typo('\u2019'),
  typo('\u2018'),
  typo('&rsquo;'),
  typo('&#8217;'),
  typo('&#39;'),
  typo('&apos;'),
];

const ALLOWED = new Set([
  // Title-prefix needle so product titles cannot start with the typo.
  'tests/issue-307-titles-no-builder.test.ts',
  // This file builds the typo from parts in typo().
  'tests/issue-411-name-2-kids-comfort.test.ts',
]);

function walk(dir: string, acc: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.next' || name === 'data' || name === '.git') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc);
    else if (/\.(ts|tsx|js|mjs|md|json|css)$/.test(name)) acc.push(p);
  }
  return acc;
}

function hitsIn(text: string): string[] {
  const found: string[] = [];
  for (const form of FORMS) {
    if (text.includes(form)) found.push(form);
  }
  return found;
}

test('NAME-2: Kid\'s Comfort (any apostrophe) is absent from src and tests, except typo needles', () => {
  const hits: string[] = [];
  for (const file of walk(join(root, 'src')).concat(walk(join(root, 'tests')))) {
    const rel = relative(root, file);
    const text = readFileSync(file, 'utf8');
    const found = hitsIn(text);
    if (found.length === 0) continue;
    if (ALLOWED.has(rel)) continue;
    hits.push(`${rel}: ${found.join(', ')}`);
  }
  assert.deepEqual(hits, []);
});

test('NAME-2: footer builder link reads Kids Comfort, slug unchanged', () => {
  const footer = readFileSync(join(root, 'src/components/layout/Footer.tsx'), 'utf8');
  assert.match(footer, /href="\/builders\/kids-comfort">Kids Comfort<\/Link>/);
  assert.doesNotMatch(footer, /Kid(&rsquo;|'|\u2019)s Comfort/);
});
