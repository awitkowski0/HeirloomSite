/*
 * Pricing App #411 (Merchant fix batch): feed titles come from the page name
 * source (S1), the six `wood` Fisher cribs carry the stain their page opens
 * on (S2), and each product's default configuration links to the base
 * product URL on the brand host (S3 / canonical base URL). Run with `npm test`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sitemap from '../src/app/sitemap';
import { getInventory, getProductBySlug } from '../src/lib/content';
import { pickDefaultImage } from '../src/lib/images';
import {
  feedItems,
  feedProductName,
  itemColor,
  itemLink,
  merchantFeedXml,
  browsableInventory,
} from '../src/lib/merchant-feed';
import { PAGE_H1_NAMES } from '../src/lib/first-recs';
import { FEED_TITLE_NAMES, productTitleName } from '../src/lib/product-title';
import type { InventoryItem } from '../src/types';

const BRAND = 'https://heirloomcribsandmore.com';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function tags(xml: string, name: string): string[] {
  return [...xml.matchAll(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`, 'g'))].map(m => m[1]);
}
function items(xml: string): string[] {
  return xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
}
function one(item: string, name: string): string {
  return tags(item, name)[0];
}

const WOOD_SLUGS = ['bloomington', 'darlington', 'hudson', 'mission', 'moyerton', 'princeton'];

test('#411 S1: the feed name comes from the same source as the page title/H1/JSON-LD name', () => {
  assert.equal(PAGE_H1_NAMES.hudson, 'Hudson 4-in-1 Convertible Crib');
  assert.equal(FEED_TITLE_NAMES['mini-newport-with-mattress'], undefined);
  const inventory = getInventory();
  const feed = items(merchantFeedXml(inventory));
  assert.equal(feed.length, 145);
  for (const item of feedItems(inventory)) {
    if (!item.slug) continue;
    const pageName = PAGE_H1_NAMES[item.slug] ?? productTitleName(item.slug, item.productName);
    const feedName = feedProductName(item) ?? item.productName;
    // Everything on the page uses PAGE_H1_NAMES ?? typed ?? catalogue name; the only
    // feed-only names left are the two Fisher case goods, which agree with their pages.
    if (item.slug === 'changing-table-6-drawer' || item.slug === 'nightstand-2-drawer') continue;
    assert.equal(feedName, pageName, String(item.slug));
  }
  const hudson = feed.find(i => i.includes('<g:id>FQP-301</g:id>'));
  assert.equal(one(hudson!, 'g:title'), 'Hudson 4-in-1 Convertible Crib in Brown Maple');
  const mini = feed.filter(i => i.includes('<g:id>OTO-1380-'));
  assert.equal(mini.length, 10);
  for (const m of mini) assert.match(one(m, 'g:title'), /^Mini Newport with Mattress in /);
  assert.equal(
    one(feed.find(i => i.includes('<g:id>FQP 107 Madison'))!, 'g:title'),
    'Changing Table - 6 Drawer'
  );
});

test('#411 S2: the six `wood` Fisher cribs carry the stain the page opens on; its photo is that stain', () => {
  const inventory = getInventory();
  const wood = feedItems(inventory).filter(i => i.variantType === 'wood');
  assert.deepEqual(wood.map(i => i.slug).sort(), [...WOOD_SLUGS].sort());
  const xml = merchantFeedXml(inventory);
  for (const item of wood) {
    const stain = item.stains.find(s => s.inStock !== false) ?? item.stains[0];
    assert.equal(stain.name, 'Antique Slate', String(item.slug));
    // The feed's main image is this stain's own photo (named <slug>_0.jpg, the first chip).
    assert.equal(pickDefaultImage(item.stains), stain.image, String(item.slug));
    assert.match(stain.image!, /_0\.jpg$/, String(item.slug));
    assert.equal(itemColor(item), 'Antique Slate', String(item.slug));
    const entry = items(xml).find(i => i.includes(`<g:id>${item.sku}</g:id>`))!;
    assert.deepEqual(tags(entry, 'g:color'), ['Antique Slate'], String(item.slug));
    // Titles are not changed by the colour.
    assert.doesNotMatch(one(entry, 'g:title'), /Antique Slate/);
  }
});

test('#411 S2: no colour when the main image is not the default stain\'s photo, or the item has no finish', () => {
  const base = getInventory().find(i => i.slug === 'mission')!;
  const mismatch: InventoryItem = {
    ...base,
    stains: base.stains.map((s, i) => ({ ...s, image: `/x/${i}.jpg`, priceAddition: i === 0 ? 5 : 0 })),
  };
  // main image now belongs to the second stain, not the one the page opens on
  assert.equal(pickDefaultImage(mismatch.stains), '/x/1.jpg');
  assert.equal(itemColor(mismatch), null);
  assert.equal(itemColor({ ...base, variantType: 'none' }), null);
  // Case goods with no finish on the page (29 items) stay blank.
  const none = feedItems(getInventory()).filter(i => i.variantType === 'none');
  assert.ok(none.length > 0);
  const xml = merchantFeedXml(getInventory());
  for (const n of none) {
    const entry = items(xml).find(i => i.includes(`<g:id>${n.sku}</g:id>`))!;
    assert.deepEqual(tags(entry, 'g:color'), [], n.sku as string);
  }
});

test('#411: "Mx" is the real supplier stain (103 MX) and is left exactly as the site spells it', () => {
  const xml = merchantFeedXml(getInventory());
  const mx = items(xml).find(i => i.includes('<g:id>FQP-201-BrownMaple_OCS_100_Mx</g:id>'));
  assert.ok(mx);
  assert.equal(one(mx!, 'g:title'), 'Arched Top Crib in Mx');
  assert.deepEqual(tags(mx!, 'g:color'), ['Mx']);
  assert.equal(one(mx!, 'g:link'), `${BRAND}/product/arched-top/mx`);
});

test('#411: ids are unchanged: 145 unique ids (136 + 7 HSS-43 nightstand finishes + 2 Haven Slat Crib), and the space in "Antique Slate" is kept (checkout/Merchant key)', () => {
  const xml = merchantFeedXml(getInventory());
  const ids = tags(xml, 'g:id');
  assert.equal(ids.length, 145);
  assert.equal(new Set(ids).size, 145);
  assert.ok(ids.includes('FQP-201-BrownMaple_OCS_100_Antique Slate'));
  assert.equal(tags(xml, 'g:item_group_id').length, 145);
});

test('#411 S3: each default configuration links to the base URL; all sitemap product URLs are feed links', () => {
  const inventory = getInventory();
  const xml = merchantFeedXml(inventory);
  const links = tags(xml, 'g:link');
  assert.equal(links.length, 145);
  assert.equal(new Set(links).size, 145, 'links stay unique');
  for (const l of links) assert.ok(l.startsWith(`${BRAND}/product/`), l);

  const productUrls = (sitemap() as Array<{ url: string }>)
    .map(e => e.url)
    .filter(u => /\/product\/[^/]+$/.test(u))
    .map(u => `${BRAND}${u.slice(u.indexOf('/product/'))}`);
  assert.ok(productUrls.length >= 45, `sitemap product urls: ${productUrls.length}`);
  for (const u of productUrls) assert.ok(links.includes(u), `sitemap URL not a g:link: ${u}`);

  // The default item is the product's first configuration - the one the base page renders
  // and puts in its JSON-LD offer - so its sku is that page's sku.
  for (const slug of new Set(feedItems(inventory).map(i => i.slug))) {
    const product = getProductBySlug(slug as string)!;
    const def = product.configurations[0];
    const entry = items(xml).find(i => i.includes(`<g:id>${def.sku}</g:id>`));
    assert.ok(entry, `default config of ${slug} is in the feed`);
    assert.equal(one(entry!, 'g:link'), `${BRAND}/product/${slug}`, slug as string);
    // Every other item of that product keeps a finish URL (no second item on the base URL).
    const sameBase = links.filter(l => l === `${BRAND}/product/${slug}`);
    assert.equal(sameBase.length, 1, slug as string);
  }
});

test('#411 S3: the feed link is the brand host with NEXT_PUBLIC_SITE_URL unset, a vercel.app host, or a custom host', () => {
  const script = `
    import { merchantFeedXml } from '@/lib/merchant-feed';
    const xml = merchantFeedXml();
    const links = [...xml.matchAll(/<g:(?:link|image_link|additional_image_link)>([^<]+)</g)].map(m => m[1]);
    const channel = xml.match(/<link>([^<]+)<\\/link>/)[1];
    console.log(JSON.stringify({ n: links.length, bad: links.filter(l => !l.startsWith('https://heirloomcribsandmore.com/')), channel, vercel: /vercel\\.app/.test(xml) }));
  `;
  const envs: Array<Record<string, string>> = [
    {},
    { NEXT_PUBLIC_SITE_URL: 'https://heirloom-site-zeta.vercel.app', VERCEL: '1', VERCEL_ENV: 'preview' },
    { NEXT_PUBLIC_SITE_URL: 'http://localhost:3000' },
    { VERCEL: '1', VERCEL_ENV: 'preview', VERCEL_URL: 'heirloom-site-abc.vercel.app' },
  ];
  for (const extra of envs) {
    const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'production' };
    delete env.NEXT_PUBLIC_SITE_URL;
    delete env.VERCEL;
    delete env.VERCEL_ENV;
    delete env.VERCEL_URL;
    Object.assign(env, extra);
    const out = execFileSync(
      process.execPath,
      ['--conditions=react-server', '--import', './tests/register.mjs', '--input-type=module', '--eval', script],
      { cwd: root, env, encoding: 'utf8' }
    );
    const r = JSON.parse(out.trim().split('\n').pop()!);
    assert.deepEqual(r.bad, [], JSON.stringify(extra));
    assert.equal(r.channel, BRAND, JSON.stringify(extra));
    assert.equal(r.vercel, false, JSON.stringify(extra));
    assert.ok(r.n >= 136);
  }
});

test('#411: itemLink default vs finish, and no banned words or nationwide claims in the feed', () => {
  const addison = getInventory().find(i => i.sku === 'OTO-1201-BrownMaple_OCS_100_Natural')!;
  assert.equal(itemLink(addison, true), `${BRAND}/product/addison-crib`);
  assert.equal(itemLink(addison, false), `${BRAND}/product/addison-crib/natural`);
  const xml = merchantFeedXml(browsableInventory());
  assert.doesNotMatch(xml, /\b(handcrafted|crafted|certified|WBE)\b/i);
  assert.doesNotMatch(xml, /nationwide|free shipping/i);
});
