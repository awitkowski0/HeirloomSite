/*
 * HSS-43: Phil-approved recolored stain images (recolor-rca passed/, GO 7:42 AM ET Dec 6).
 * Every approved stain variant has a media.json entry whose file exists and is a PNG,
 * live products build into images.json with that URL, and the two products with no
 * pricing-app PA Suggest stay drafts (left out of the built data).
 * Run with `npm test`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const PRODUCTS = join(process.cwd(), 'public/data/products');
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const APPROVED: Record<string, { stains: string[]; price: number; draft: boolean }> = {
  'Nightstand - 2 Drawer': {
    stains: ['Fruitwood', 'Seely', 'Washington', 'Provincial', 'Harvest', 'Antique Slate', 'Smoke', 'Driftwood'],
    price: 662,
    draft: false,
  },
  'Haven Slat Crib': { stains: ['Frost', 'Mx'], price: 2400, draft: false },
  'Willow 7 Drawer Dresser': {
    stains: ['Almond', 'Asbury Brown', 'Carbon', 'Earthtone', 'Ebony', 'Manchester', 'Michaels Cherry', 'Sandstone'],
    price: 0,
    draft: true,
  },
  '60 Inch 7-Drawer Dresser': {
    stains: ['Mx', 'Fruitwood', 'Seely', 'Washington', 'Provincial', 'Harvest', 'Antique Slate', 'Smoke', 'Driftwood', 'Natural'],
    price: 0,
    draft: true,
  },
};

const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'));

for (const [dir, want] of Object.entries(APPROVED)) {
  test(`${dir}: each approved stain has its own existing PNG`, () => {
    const media = read(join(PRODUCTS, dir, 'media.json'));
    const variants = read(join(PRODUCTS, dir, 'variants.json'));
    const product = read(join(PRODUCTS, dir, 'product.json'));
    assert.equal(product.variantType, 'finish');
    assert.equal(product.draft === true, want.draft);
    assert.deepEqual(variants.map((v: { variant: string }) => v.variant), want.stains);
    const files = new Set<string>();
    for (const s of want.stains) {
      const list: string[] = media[`${s}||${s}`];
      assert.equal(list?.length, 1, `${s} has one image`);
      const file = join(PRODUCTS, dir, list[0]);
      assert.ok(existsSync(file), `${list[0]} exists`);
      assert.ok(readFileSync(file).subarray(0, 8).equals(PNG), `${list[0]} is a PNG`);
      files.add(list[0]);
    }
    assert.equal(files.size, want.stains.length, 'no image reused across stains');
    for (const v of variants) assert.equal(v.basePrice, want.price);
  });
}

test('live products resolve in the built images.json; drafts are left out', () => {
  const images: { productName: string; stainName: string; path: string }[] = read(
    join(process.cwd(), 'public/data/images.json')
  );
  for (const [dir, want] of Object.entries(APPROVED)) {
    const name = read(join(PRODUCTS, dir, 'product.json')).productName;
    const rows = images.filter((i) => i.productName === name);
    if (want.draft) {
      assert.equal(rows.length, 0, `${dir} is a draft`);
      continue;
    }
    for (const s of want.stains) {
      const row = rows.find((r) => r.stainName === s);
      assert.ok(row, `${dir} ${s} in images.json`);
      assert.ok(existsSync(join(process.cwd(), 'public', decodeURIComponent(row!.path))), row!.path);
    }
  }
});
