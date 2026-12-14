import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/*
 * Pricing App #44 leftover slice (not /faq). Brand 6917264617 / L-20261115-1:
 * replace leftover customer-facing match/matching/to match with approved
 * wording only. /faq, the concept mock, and PR #45 stay untouched.
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

const BANNED = /\b(?:match|matches|matching|matched)\b|\bto match\b/i;

const CHANGED_PRODUCTS = [
  '3-4 Guard Rail',
  'Addison Full Bed Rail Kit',
  'Arched Top',
  'Addison Toddler Bed',
  'Bloomington',
  'Darlington',
  'French Country 3-4 Guard Rail',
  'Full Bed Rail Kit',
  'Full Guard Rail',
  'Guard Rail',
  'Mackenzie 3-4 Guard Rail',
  'Mackenzie Crib (Panel Back)',
  'Mackenzie Full Guard Rail',
  'Mission',
  'Newport 3-4 Guard Rail',
  'Newport Full Guard Rail',
  'Newport Toddler Bed',
  'Toddler Conversion Rail',
  'West Lake 3-4 Guard Rail',
  'West Lake Full Bed Rail Kit',
  'West Lake Full Guard Rail',
  'West Lake Toddler Bed',
];

test('leftover guide pages use approved wording and have no match/matching/to match', () => {
  const care = read('src/app/care/page.tsx');
  // #394: the two /finishes Q&As now live in guide-schema.ts (one source for page and FAQPage markup).
  const finishes = read('src/app/finishes/page.tsx') + read('src/lib/guide-schema.ts');
  const timeline = read('src/app/timeline/page.tsx');
  const woods = read('src/app/woods-and-finishes/page.tsx');

  assert.match(care, /Already have\s+a piece in the room\? Ask us before ordering\./);
  assert.doesNotMatch(care, BANNED);

  assert.ok(finishes.includes('Already have a piece in the room? Ask us before'));
  assert.ok(
    finishes.includes(
      'Ask us before deposit if a sensitivity or a piece already in the room needs a precise answer.',
    ),
  );
  assert.doesNotMatch(finishes, BANNED);

  assert.ok(timeline.includes('which finish to choose for your nursery'));
  assert.doesNotMatch(timeline, /which finish will match your room/);
  assert.doesNotMatch(timeline, BANNED);

  assert.ok(woods.includes("If you are unsure which finish to choose for your nursery, ask us before you order."));
  // Brand #177 comment 7379651299 after-string (straight apostrophe).
  assert.ok(woods.includes("For a room you have already planned"));
  assert.doesNotMatch(woods, BANNED);
});

test('changed product.json customer copy has no match/matching/to match', () => {
  for (const name of CHANGED_PRODUCTS) {
    const json = read(`public/data/products/${name}/product.json`);
    assert.doesNotMatch(json, BANNED, name);
  }
  // After merging current origin/dev, 7 product.json conflicts kept the already-merged
  // #52 after-strings ("for the <crib name>"), which are Brand-approved on #44.
  const rail = read('public/data/products/3-4 Guard Rail/product.json');
  assert.ok(rail.includes('for the Addison crib'));
  const addisonToddler = read('public/data/products/Addison Toddler Bed/product.json');
  assert.ok(addisonToddler.includes('for the Addison crib'));
  const fullBed = read('public/data/products/Full Bed Rail Kit/product.json');
  assert.ok(fullBed.includes('for the French Country crib'));
  const fullGuard = read('public/data/products/Full Guard Rail/product.json');
  assert.ok(fullGuard.includes('for the Addison crib'));
  const newportToddler = read('public/data/products/Newport Toddler Bed/product.json');
  assert.ok(newportToddler.includes('for the Newport crib'));
  const toddlerRail = read('public/data/products/Toddler Conversion Rail/product.json');
  assert.ok(toddlerRail.includes('for the French Country crib'));
  const westLakeFull = read('public/data/products/West Lake Full Bed Rail Kit/product.json');
  assert.ok(westLakeFull.includes('for the West Lake crib'));
  const westLakeToddler = read('public/data/products/West Lake Toddler Bed/product.json');
  assert.ok(westLakeToddler.includes('for the West Lake crib'));
});

test('Brand #177 7379651299 after-strings, plus /faq; Kids Comfort growth line is a paraphrase', () => {
  const faq = read('src/app/faq/page.tsx');
  assert.ok(faq.includes('which finish to choose for your nursery'));
  assert.doesNotMatch(faq, BANNED);

  const arched = read('public/data/products/Arched Top/product.json');
  assert.ok(
    arched.includes(
      'Versatile and finished in the wood tone you choose, it is the crib parents fall in love with the first time they see it, and keep loving long after the baby years.'
    ),
  );
  assert.doesNotMatch(arched, /finished to match your style/);

  const taxonomy = read('src/lib/taxonomy.ts');
  assert.ok(
    taxonomy.includes(
      'Hardwood dressers and changing pieces from the same collection as your crib.',
    ),
  );
  assert.ok(
    taxonomy.includes(
      'Hardwood nightstands and chests from the same collection as your crib.',
    ),
  );
  assert.ok(
    taxonomy.includes(
      'Wooden toys and play items chosen to coordinate with our crib and dresser finishes.',
    ),
  );

  const kids = read('src/components/builders/content/kids-comfort.tsx');
  assert.ok(
    kids.includes(
      'Kids Comfort describes its cribs as built to grow with your child through each stage (Kids Comfort catalog).',
    ),
  );
  assert.doesNotMatch(kids, /will match your child's progressive growth phases/);
  assert.doesNotMatch(kids, BANNED);
});
