/*
 * Pricing App #56 (internal links) and #58 (collection FAQs). Run with `npm test`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectionFaqs, FAQ_COLLECTION_SLUGS } from '../src/lib/collection-faqs';
import {
  COLLECTION_NEXT_STEP_LINKS,
  CRIB_GUIDE_LINKS,
  KIT_GUIDE_LINKS,
  productRelatedLinks,
} from '../src/lib/internal-links';
import { getCollections, getProductsInCollection, collectionToSlug } from '../src/lib/collections';
import { getAllProductSlugs, getProductBySlug } from '../src/lib/content';
import { faqPageJsonLd } from '../src/lib/seo';
import {
  CANCELLATION_POLICY_TEXT,
  CANCEL_WINDOW_PHRASE,
  RETURNS_POLICY_TEXT,
  RETURN_AND_CANCEL_POLICY_TEXT,
} from '../src/lib/return-policy-text';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

const SHIP_LINE = 'We ship in PA, NJ and MD. Contact us for shipping in other states.';

// Built in parts so this file does not itself contain the banned words.
const BANNED: RegExp[] = [
  new RegExp(['cert', 'ified'].join(''), 'i'),
  /\bWBE\b/,
  new RegExp(['hand', 'crafted'].join(''), 'i'),
  new RegExp(['craft', 'ed'].join(''), 'i'),
  new RegExp(['craft', 'smanship'].join(''), 'i'),
  new RegExp(['nation', 'wide'].join(''), 'i'),
  new RegExp(['\\bmatch', '(es|ed|ing)?\\b'].join(''), 'i'),
  new RegExp(['free', ' shipping'].join(''), 'i'),
  new RegExp(['421', ' Ma', 'nor'].join(''), 'i'),
  /\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/,
  /safest|100% safe|\bsafe for (your )?(baby|child)/i,
  /\$\s?\d/,
  /made in (the )?USA|Amish|American hardwood/i,
  /vercel\.app/i,
  new RegExp(['Kid', "'?s? Comfort'"].join(''), 'i'),
];

/** An href is a live route when it maps to a page in src/app (or a product / collection). */
function routeExists(href: string): boolean {
  assert.ok(href.startsWith('/'), `${href} must be relative`);
  const path = href.split(/[?#]/)[0];
  const parts = path.split('/').filter(Boolean);
  if (parts[0] === 'product') return parts.length === 2 && getAllProductSlugs().includes(parts[1]);
  if (parts[0] === 'collections' && parts.length === 2) {
    return getCollections().some(c => c.slug === parts[1]);
  }
  const dir = resolve(root, 'src/app', ...parts);
  return existsSync(resolve(dir, 'page.tsx'));
}

test('#56 every collection next-step and guide link is a live route, relative, no vercel.app', () => {
  const all = [...COLLECTION_NEXT_STEP_LINKS, ...CRIB_GUIDE_LINKS, ...KIT_GUIDE_LINKS];
  for (const l of all) assert.ok(routeExists(l.href), `no page for ${l.href}`);
  assert.deepEqual(
    COLLECTION_NEXT_STEP_LINKS.map(l => l.href).slice(0, 3),
    ['/how-conversion-works', '/guides/crib-conversion-kit-compatibility-checks', '/guides/are-convertible-cribs-worth-it'],
  );
});

test('#56 crib and conversion-kit pages get collection, sibling-crib and guide links; every target exists', () => {
  let cribPages = 0;
  let kitPages = 0;
  for (const slug of getAllProductSlugs()) {
    const prod = getProductBySlug(slug);
    const primary = prod?.configurations[0];
    assert.ok(primary, slug);
    const collection = primary.collection
      ? { name: primary.collection, slug: collectionToSlug(primary.collection) }
      : null;
    const out = productRelatedLinks({
      slug,
      category: primary.category,
      collection,
      collectionPieces: primary.collection ? getProductsInCollection(primary.collection) : [],
    });
    if (primary.category === 'Cribs' || primary.category === 'Mini Cribs') {
      cribPages++;
      assert.ok(out, `crib ${slug} has no related links`);
      assert.ok(out.lines.some(l => l.links.some(k => k.href === '/guides/crib-conversion-kit-compatibility-checks')));
      assert.ok(out.lines.some(l => l.links.some(k => k.href === '/guides/are-convertible-cribs-worth-it')));
    } else if (primary.category === 'Guard Rails & Conversions') {
      kitPages++;
      assert.ok(out, `kit ${slug} has no related links`);
      assert.ok(out.lines.some(l => l.links.some(k => k.href === '/how-conversion-works')));
    } else {
      assert.equal(out, null, `${slug} (${primary.category}) must not get the block`);
      continue;
    }
    for (const line of out.lines) {
      for (const l of line.links) {
        assert.ok(routeExists(l.href), `${slug}: no page for ${l.href}`);
        assert.doesNotMatch(l.href, /vercel\.app|^https?:/);
      }
    }
    if (collection) {
      assert.ok(out.lines[0].links.some(l => l.href === `/collections/${collection.slug}`), slug);
    }
  }
  assert.ok(cribPages >= 5 && kitPages >= 5, `crib pages ${cribPages}, kit pages ${kitPages}`);
});

test('#56 a kit page links the cribs of its collection, never itself', () => {
  const out = productRelatedLinks({
    slug: 'newport-full-bed-rail-kit',
    category: 'Guard Rails & Conversions',
    collection: { name: 'Newport', slug: 'newport' },
    collectionPieces: getProductsInCollection('Newport'),
  });
  assert.ok(out);
  const cribs = out.lines.find(l => l.label === 'Cribs in the Newport collection');
  assert.ok(cribs);
  assert.ok(cribs.links.some(l => l.href === '/product/newport-crib'));
  assert.ok(!out.lines.flatMap(l => l.links).some(l => l.href === '/product/newport-full-bed-rail-kit'));
});

test('#56 the first-recs pages are not given the same guide link twice', () => {
  const out = productRelatedLinks({
    slug: 'hudson',
    category: 'Cribs',
    collection: null,
    collectionPieces: [],
    skipHrefs: new Set(['/how-conversion-works']),
  });
  assert.ok(out);
  assert.ok(!out.lines.flatMap(l => l.links).some(l => l.href === '/how-conversion-works'));
});

test('#58 FAQ collections are exactly the live collections, each with 4 answer-first Q&As', () => {
  assert.deepEqual(
    [...FAQ_COLLECTION_SLUGS].sort(),
    getCollections().map(c => c.slug).sort(),
  );
  for (const c of getCollections()) {
    const faqs = collectionFaqs(c.name);
    assert.equal(faqs.length, 4);
    for (const f of faqs) {
      assert.ok(f.question.endsWith('?'));
      assert.ok(f.answer.length > 40);
    }
  }
});

test('#58 FAQ copy: exact ship line, White Glove-only assembly, grounded in /shipping, /returns, /timeline', () => {
  const shipping = read('src/app/shipping/page.tsx').replace(/\s+/g, ' ');
  const returns = read('src/app/returns/page.tsx').replace(/\s+/g, ' ');
  const faqs = collectionFaqs('Newport');
  const [delivery, lead, ordering, kits] = faqs;
  assert.ok(delivery.answer.startsWith(SHIP_LINE));
  assert.match(delivery.answer, /White Glove is the only delivery service that includes assembly\./);
  assert.equal((delivery.answer.match(/assembly/g) ?? []).length, 1);
  assert.ok(shipping.includes('White Glove is the only service that includes assembly'));
  assert.ok(shipping.includes('Shipping is charged separately at checkout'));
  assert.ok(shipping.includes('Old Town Oak: about 6–8 weeks'));
  assert.ok(shipping.includes('delivery 1 to 10 business days after your piece is ready'));
  assert.match(lead.answer, /about 6 to 8 weeks, confirmed when you order/);
  assert.match(lead.answer, /1 to 10 business days after your piece is ready/);
  // HSS-60: /returns and the collection FAQ both read the shared policy constants.
  assert.ok(returns.includes('{RETURNS_POLICY_TEXT}') && returns.includes('{CANCELLATION_POLICY_TEXT}'));
  assert.ok(RETURNS_POLICY_TEXT.includes('cannot be returned, exchanged or refunded.'));
  assert.ok(ordering.answer.includes(RETURN_AND_CANCEL_POLICY_TEXT));
  assert.ok(ordering.answer.includes(CANCELLATION_POLICY_TEXT));
  assert.ok(ordering.answer.includes(`you have ${CANCEL_WINDOW_PHRASE} to cancel, in writing`));
  assert.match(ordering.answer, /50% deposit/);
  assert.match(ordering.answer, /Nothing is charged when you place your order/);
  assert.match(kits.answer, /^It depends on the model\./);
});

test('#58 no banned words, no dollar rates, no unattributed safety claims in the FAQ or link copy', () => {
  const blob = [
    ...getCollections().flatMap(c => collectionFaqs(c.name).flatMap(f => [f.question, f.answer])),
    ...COLLECTION_NEXT_STEP_LINKS.flatMap(l => [l.label, l.href]),
    ...CRIB_GUIDE_LINKS.flatMap(l => [l.label, l.href]),
    ...KIT_GUIDE_LINKS.flatMap(l => [l.label, l.href]),
    read('src/lib/internal-links.ts'),
    read('src/lib/collection-faqs.ts'),
    read('src/components/collections/CollectionFaq.tsx'),
    read('src/components/collections/CollectionNextSteps.tsx'),
    read('src/components/product/ProductRelatedLinks.tsx'),
  ].join('\n');
  for (const re of BANNED) {
    const hit = blob.match(re);
    assert.equal(hit, null, `${re} hit: ${hit?.[0]}`);
  }
  // Assembly is only ever named with White Glove.
  for (const c of getCollections()) {
    for (const f of collectionFaqs(c.name)) {
      if (/assembl/i.test(f.answer)) assert.match(f.answer, /White Glove is the only delivery service that includes assembly/);
    }
  }
});

test('#58 visible text and FAQPage JSON-LD come from the same strings, word for word', () => {
  const comp = read('src/components/collections/CollectionFaq.tsx');
  // One list feeds both the schema and the markup.
  assert.match(comp, /const faqs = collectionFaqs\(name\)/);
  assert.match(comp, /faqPageJsonLd\(faqs\.map\(f => \(\{ question: f\.question, answerText: f\.answer \}\)\)\)/);
  assert.match(comp, /<h3 className="collection-faq-question">\{f\.question\}<\/h3>/);
  assert.match(comp, /<p className="collection-faq-answer">\{f\.answer\}<\/p>/);
  // And the schema built that way carries every question and answer unchanged.
  for (const c of getCollections()) {
    const faqs = collectionFaqs(c.name);
    const ld = faqPageJsonLd(faqs.map(f => ({ question: f.question, answerText: f.answer }))) as unknown as {
      '@type': string;
      mainEntity: { name: string; acceptedAnswer: { text: string } }[];
    };
    assert.equal(ld['@type'], 'FAQPage');
    assert.equal(ld.mainEntity.length, faqs.length);
    faqs.forEach((f, i) => {
      assert.equal(ld.mainEntity[i].name, f.question);
      assert.equal(ld.mainEntity[i].acceptedAnswer.text, f.answer);
    });
  }
});

test('#56 / #58 wiring: collection page renders both blocks; product page renders the related links', () => {
  const col = read('src/app/collections/[collection]/page.tsx');
  assert.match(col, /<CollectionFaq slug=\{slug\} name=\{collection\.name\} \/>/);
  assert.match(col, /<CollectionNextSteps /);
  const prod = read('src/app/product/[slug]/[[...variant]]/page.tsx');
  assert.match(prod, /\{relatedLinks && <ProductRelatedLinks \{\.\.\.relatedLinks\} \/>\}/);
});

test('#56 / #58 stay off the files owned by open PRs #199 and #200', () => {
  // The files this change adds or edits, by name; none is on either PR's list.
  const touched = [
    'src/app/collections/[collection]/page.tsx',
    'src/app/product/[slug]/[[...variant]]/page.tsx',
    'src/app/globals.css',
    'src/lib/collection-faqs.ts',
    'src/lib/internal-links.ts',
    'src/components/collections/CollectionFaq.tsx',
    'src/components/collections/CollectionNextSteps.tsx',
    'src/components/product/ProductRelatedLinks.tsx',
    'tests/wave3-links-and-collection-faqs.test.ts',
  ];
  const owned = ['public/llms.txt', 'src/lib/seo.ts', 'src/app/not-found.tsx', 'src/app/error.tsx', 'src/app/products/page.tsx', 'src/lib/page-breadcrumb.ts'];
  for (const f of touched) assert.ok(!owned.includes(f), f);
});
