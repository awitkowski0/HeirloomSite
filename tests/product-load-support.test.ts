import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { isPreviewBuild, getPreviewDraftInventory, getInventory, getProductIndex } from '../src/lib/content';
import { checkPageMedia, unusedPhotos } from '../scripts/lib/product-page.mjs';

const ROOT = process.cwd();
const PRODUCTS = join(ROOT, 'public', 'data', 'products');
const TEST_DIR = join(PRODUCTS, '__test-product-load-support');
const NOPRICE_DIR = join(PRODUCTS, '__test-product-load-support-noprice');
const NOPRICE_SLUG = 'test-load-support-noprice';

test('isPreviewBuild is true only when VERCEL_ENV === "preview"', () => {
  const prev = process.env.VERCEL_ENV;
  try {
    delete process.env.VERCEL_ENV;
    assert.equal(isPreviewBuild(), false);
    process.env.VERCEL_ENV = 'production';
    assert.equal(isPreviewBuild(), false);
    process.env.VERCEL_ENV = 'development';
    assert.equal(isPreviewBuild(), false);
    process.env.VERCEL_ENV = 'preview';
    assert.equal(isPreviewBuild(), true);
  } finally {
    if (prev === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = prev;
  }
});

test('live products do not gain product-load fields when absent', () => {
  const inv = getInventory();
  const newport = inv.find(i => i.slug === 'newport-7-drawer-dresser');
  assert.ok(newport, 'newport-7-drawer-dresser exists');
  assert.equal(newport.swatch, undefined);
  assert.equal(newport.priceFlag, undefined);
  assert.equal(newport.imageSlots, undefined);
  assert.equal(newport.imageCaptions, undefined);
  assert.equal(newport.packageOptions, undefined);
  assert.equal(newport.packageRelated, undefined);
});

test('production excludes drafts and preview puts drafts only in draft-inventory.json', () => {
  try {
    mkdirSync(TEST_DIR, { recursive: true });
    writeFileSync(join(TEST_DIR, 'swatch-natural.webp'), 'stub');
    writeFileSync(join(TEST_DIR, 'hero.webp'), 'stub');
    const meta = {
      productName: 'Test Load Dresser',
      category: 'Dressers',
      draft: true,
      variantType: 'finish',
      description: 'Test dresser for product load support.',
      extendedDescription: null,
      tags: [],
      addons: [],
      defaultVariant: 'Natural',
      slug: 'test-load-dresser',
      title: 'Test Load Dresser',
      metaDescription: 'Test load dresser.',
      related: [],
      collection: 'TestLoad',
      priceFlag: 'UNAPPROVED',
      swatches: { Natural: 'swatch-natural.webp' },
      imageCaptions: { 'hero.webp': 'Pictured with Box Top, sold separately' },
      imageSlots: [
        { slot: 'HERO-01', filename: 'hero.webp', alt: 'Hero', caption: null },
        { slot: 'ANGLE-02', filename: 'angle-missing.webp', alt: 'Angle', caption: null },
      ],
      packageOptions: [
        { id: 'opt-1', name: 'Test Box Top', sku: 'TST-25', kind: 'add-on', price: 300, priceFlag: 'UNAPPROVED', enabled: true },
        { id: 'opt-2', name: 'Test Chest', sku: 'TST-10', kind: 'set-piece', price: 2100, priceFlag: 'UNAPPROVED', enabled: true },
      ],
      packageRelated: [
        { name: 'Test Chest', sku: 'TST-10', category: 'Dressers', price: 2100, priceFlag: 'UNAPPROVED' },
      ],
    };
    const variants = [
      { variant: 'Natural', label: 'Natural', stains: ['Natural'], basePrice: 2200, sku: 'TST-07', dimensions: null, weight: null },
    ];
    const media = { 'Natural||Natural': ['hero.webp'] };

    writeFileSync(join(TEST_DIR, 'product.json'), JSON.stringify(meta, null, 2));
    writeFileSync(join(TEST_DIR, 'variants.json'), JSON.stringify(variants, null, 2));
    writeFileSync(join(TEST_DIR, 'media.json'), JSON.stringify(media, null, 2));

    // A second draft with no price (basePrice 0), like a template load.
    mkdirSync(NOPRICE_DIR, { recursive: true });
    writeFileSync(join(NOPRICE_DIR, 'product.json'), JSON.stringify({
      ...meta, productName: 'Test Load No Price', variantType: 'none', defaultVariant: 'Default Title',
      slug: NOPRICE_SLUG, title: 'Test Load No Price', swatches: undefined, imageCaptions: undefined,
      imageSlots: undefined, packageOptions: undefined, packageRelated: undefined,
    }, null, 2));
    writeFileSync(join(NOPRICE_DIR, 'variants.json'), JSON.stringify([
      { variant: 'Default Title', label: 'Default Title', stains: ['Default'], basePrice: 0, sku: 'TST-00', dimensions: null, weight: null },
    ], null, 2));
    writeFileSync(join(NOPRICE_DIR, 'media.json'), JSON.stringify({}, null, 2));

    // checkPageMedia and unusedPhotos accept swatches and imageCaptions
    const problems = checkPageMedia(TEST_DIR, '__test-product-load-support', meta, media);
    assert.deepEqual(problems, []);
    assert.deepEqual(unusedPhotos(TEST_DIR, meta, media), []);

    // 1) Production build: excludes drafts everywhere
    execFileSync('node', ['scripts/build-data.mjs'], {
      cwd: ROOT,
      env: { ...process.env, VERCEL_ENV: 'production', NODE_ENV: 'production' },
      stdio: 'pipe',
    });
    const prodInv = JSON.parse(readFileSync(join(ROOT, 'public/data/inventory.json'), 'utf8'));
    const prodIdx = JSON.parse(readFileSync(join(ROOT, 'public/data/products.json'), 'utf8'));
    const prodDrafts = JSON.parse(readFileSync(join(ROOT, 'public/data/draft-inventory.json'), 'utf8'));
    assert.equal(prodInv.some((i: { slug?: string }) => i.slug === 'test-load-dresser'), false);
    assert.equal(prodIdx.some((i: { slug?: string }) => i.slug === 'test-load-dresser'), false);
    assert.deepEqual(prodDrafts, []);
    assert.equal(prodInv.some((i: { slug?: string }) => i.slug === NOPRICE_SLUG), false);

    // 2) Preview build: draft goes ONLY into draft-inventory.json, NOT inventory/products/pricing/search
    execFileSync('node', ['scripts/build-data.mjs'], {
      cwd: ROOT,
      env: { ...process.env, VERCEL_ENV: 'preview', VERCEL: '1', NODE_ENV: 'production' },
      stdio: 'pipe',
    });
    const prevInv = JSON.parse(readFileSync(join(ROOT, 'public/data/inventory.json'), 'utf8'));
    const prevIdx = JSON.parse(readFileSync(join(ROOT, 'public/data/products.json'), 'utf8'));
    const prevPricing = JSON.parse(readFileSync(join(ROOT, 'data/pricing.json'), 'utf8'));
    const prevSearch = JSON.parse(readFileSync(join(ROOT, 'src/data/search-docs.json'), 'utf8'));
    const prevDrafts = JSON.parse(readFileSync(join(ROOT, 'public/data/draft-inventory.json'), 'utf8'));

    assert.equal(prevInv.some((i: { slug?: string }) => i.slug === 'test-load-dresser'), false);
    assert.equal(prevIdx.some((i: { slug?: string }) => i.slug === 'test-load-dresser'), false);
    assert.equal(JSON.stringify(prevPricing).includes('Test Load Dresser'), false);
    assert.equal(prevSearch.some((d: { slug?: string }) => d.slug === 'test-load-dresser'), false);

    const row = prevDrafts.find((i: { slug?: string }) => i.slug === 'test-load-dresser');
    assert.ok(row, 'draft present in draft-inventory.json on preview');
    assert.equal(row.draft, true);
    assert.equal(row.priceFlag, 'UNAPPROVED');
    assert.ok(row.swatch.endsWith('/swatch-natural.webp'));
    assert.equal(row.imageSlots.length, 2);
    assert.equal(row.imageSlots[0].pending, false);
    assert.equal(row.imageSlots[1].pending, true);
    assert.equal(Object.values(row.imageCaptions)[0], 'Pictured with Box Top, sold separately');
    assert.equal(row.packageOptions.length, 2);
    assert.equal(row.packageRelated.length, 1);

    // The no-price draft is still a draft on preview: build succeeds, draft only in draft-inventory.json
    const noPriceRow = prevDrafts.find((i: { slug?: string }) => i.slug === NOPRICE_SLUG);
    assert.ok(noPriceRow, 'no-price draft present in draft-inventory.json on preview');
    assert.equal(noPriceRow.draft, true);
    assert.equal(prevInv.some((i: { slug?: string }) => i.slug === NOPRICE_SLUG), false);
    assert.equal(prevIdx.some((i: { slug?: string }) => i.slug === NOPRICE_SLUG), false);

    // Content helper returns [] outside preview
    const prevEnv = process.env.VERCEL_ENV;
    try {
      process.env.VERCEL_ENV = 'production';
      assert.deepEqual(getPreviewDraftInventory(), []);
      assert.equal(getProductIndex().some(p => p.slug === 'test-load-dresser'), false);
    } finally {
      if (prevEnv === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = prevEnv;
    }
  } finally {
    if (existsSync(TEST_DIR)) rmSync(TEST_DIR, { recursive: true, force: true });
    if (existsSync(NOPRICE_DIR)) rmSync(NOPRICE_DIR, { recursive: true, force: true });
    // Restore clean generated data
    execFileSync('node', ['scripts/build-data.mjs'], { cwd: ROOT, stdio: 'pipe' });
  }
});

test('woodTypes from product data reach preview draft rows, with swatch paths resolved', () => {
  const dir = join(PRODUCTS, '__test-product-load-support-woods');
  const slug = 'test-load-support-woods';
  try {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'product.json'), JSON.stringify({
      productName: 'Test Load Woods', category: 'Dressers', draft: true, variantType: 'finish',
      description: 'Test draft with wood types.', extendedDescription: null, tags: [], addons: [],
      defaultVariant: 'Natural', slug, title: 'Test Load Woods', metaDescription: 'Test draft with wood types.',
      related: [], collection: null,
      woodTypes: ['Wormy maple', { name: 'Oak', swatch: null }, { name: 'Cherry' }],
    }, null, 2));
    writeFileSync(join(dir, 'variants.json'), JSON.stringify([
      { variant: 'Natural', label: 'Natural', stains: ['Natural'], basePrice: 1000, sku: 'TST-01', dimensions: null, weight: null },
    ], null, 2));
    writeFileSync(join(dir, 'media.json'), JSON.stringify({}, null, 2));
    execFileSync('node', ['scripts/build-data.mjs'], {
      cwd: ROOT,
      env: { ...process.env, VERCEL_ENV: 'preview', VERCEL: '1', NODE_ENV: 'production' },
      stdio: 'pipe',
    });
    const drafts = JSON.parse(readFileSync(join(ROOT, 'public/data/draft-inventory.json'), 'utf8'));
    const row = drafts.find((i: { slug?: string }) => i.slug === slug);
    assert.ok(row, 'draft present on preview');
    assert.deepEqual(row.woodTypes.map((w: { name: string }) => w.name), ['Wormy maple', 'Oak', 'Cherry']);
    assert.equal(row.woodTypes[1].swatch, null);
    const inv = JSON.parse(readFileSync(join(ROOT, 'public/data/inventory.json'), 'utf8'));
    assert.equal(inv.some((i: { woodTypes?: unknown }) => i.woodTypes !== undefined), false, 'live products gain no woodTypes');
  } finally {
    if (existsSync(dir)) rmSync(dir, { recursive: true, force: true });
    execFileSync('node', ['scripts/build-data.mjs'], { cwd: ROOT, stdio: 'pipe' });
  }
});
