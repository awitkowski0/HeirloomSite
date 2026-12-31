#!/usr/bin/env node
/**
 * Build parity: every prerendered product page's Product JSON-LD against
 * the built feed.xml (SKU / g:id, price, availability, brand, color, material).
 *
 * Reads .next/server/app after `npm run build`. Does not start a server.
 * Exit 1 on any mismatch.
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const appDir = join(root, '.next/server/app');
const productDir = join(appDir, 'product');
const feedPath = join(appDir, 'feed.xml.body');

const EXACT_BRANDS = new Set(["Fisher's Quality Products", 'Old Town Oak', 'Kids Comfort', 'Heirloom Cribs & More']);

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

function decode(s) {
  return s
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function tag(item, name) {
  const m = item.match(new RegExp('<' + name + '>([\\s\\S]*?)</' + name + '>'));
  return m ? decode(m[1].trim()) : null;
}

function productsFromHtml(html) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  const found = [];
  for (const b of blocks) {
    let data;
    try { data = JSON.parse(b[1]); } catch { continue; }
    const list = Array.isArray(data) ? data : [data];
    for (const d of list) if (d && d['@type'] === 'Product') found.push(d);
  }
  return found;
}

function pagePath(file) {
  const rel = relative(productDir, file).replace(/\\/g, '/').replace(/\.html$/, '');
  return '/product/' + rel;
}

function availFromLd(product) {
  const a = product.offers && product.offers.availability;
  if (!a) return null;
  return String(a).split('/').pop();
}

function availFromFeed(v) {
  if (!v) return null;
  if (v === 'in_stock') return 'InStock';
  if (v === 'out_of_stock') return 'OutOfStock';
  return v;
}

const errors = [];
function fail(msg) { errors.push(msg); }

if (!existsSync(productDir) || !existsSync(feedPath)) {
  console.error('check-product-jsonld: run npm run build first (.next product pages and feed.xml.body).');
  process.exit(1);
}

const pages = new Map();
for (const file of walk(productDir)) {
  const html = readFileSync(file, 'utf8');
  const products = productsFromHtml(html);
  const path = pagePath(file);
  if (products.length !== 1) {
    fail(path + ': expected 1 Product JSON-LD, found ' + products.length);
    continue;
  }
  const p = products[0];
  if (p['@type'] === 'ProductGroup') fail(path + ': ProductGroup is not allowed');
  pages.set(path, p);

  const brand = p.brand && p.brand.name;
  if (!brand || !EXACT_BRANDS.has(brand)) fail(path + ': brand is not an exact builder name: ' + brand);
  if (brand === 'Fisher') fail(path + ': brand is the short name Fisher');
  if (p.sku && p.productID !== p.sku) fail(path + ': productID ' + p.productID + ' != sku ' + p.sku);
  if (p.offers) {
    if (Array.isArray(p.offers)) fail(path + ': offers must be a single Offer');
    const price = Number(p.offers.price);
    if (!Number.isFinite(price) || price <= 0) fail(path + ': Offer price is missing or zero');
    if (JSON.stringify(p.offers).includes('shippingRate')) fail(path + ': shippingRate must stay omitted');
  }
  if (p.material && !String(p.material).startsWith('Solid hardwood, ')) {
    fail(path + ': material is not "Solid hardwood, <species>": ' + p.material);
  }
}

const xml = readFileSync(feedPath, 'utf8');
const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m => m[1]);
const feedByPath = new Map();
const feedById = new Map();
for (const item of items) {
  const id = tag(item, 'g:id');
  const link = tag(item, 'g:link');
  const brand = tag(item, 'g:brand');
  const price = tag(item, 'g:price');
  if (brand === 'Fisher' || (brand && !EXACT_BRANDS.has(brand))) fail('feed ' + id + ': brand ' + brand);
  const priceNum = price ? Number(String(price).replace(/[^0-9.]/g, '')) : NaN;
  if (!Number.isFinite(priceNum) || priceNum <= 0) fail('feed ' + id + ': price missing or zero (' + price + ')');
  if (!link) { fail('feed ' + id + ': no g:link'); continue; }
  const path = new URL(link).pathname.replace(/\/$/, '');
  feedByPath.set(path, item);
  if (id) feedById.set(id, item);
}

let compared = 0;
for (const [path, item] of feedByPath) {
  const p = pages.get(path);
  if (!p) { fail(path + ': feed link has no built product page'); continue; }
  compared++;
  const id = tag(item, 'g:id');
  if (p.sku !== id) fail(path + ': sku ' + p.sku + ' != feed g:id ' + id);
  if (p.productID !== id) fail(path + ': productID ' + p.productID + ' != feed g:id ' + id);
  const group = tag(item, 'g:item_group_id');
  if (group && p.inProductGroupWithID !== group) {
    fail(path + ': inProductGroupWithID ' + p.inProductGroupWithID + ' != feed item_group_id ' + group);
  }
  const brand = tag(item, 'g:brand');
  const ldBrand = p.brand && p.brand.name;
  if (ldBrand !== brand) fail(path + ': brand ' + ldBrand + ' != feed ' + brand);
  const feedPrice = Number(String(tag(item, 'g:price') || '').replace(/[^0-9.]/g, ''));
  if (!p.offers) fail(path + ': JSON-LD omitted Offer but feed has price ' + feedPrice);
  else if (Number(p.offers.price) !== feedPrice) fail(path + ': price ' + p.offers.price + ' != feed ' + feedPrice);
  const feedAvail = availFromFeed(tag(item, 'g:availability'));
  const ldAvail = availFromLd(p);
  if (ldAvail !== feedAvail) fail(path + ': availability ' + ldAvail + ' != feed ' + feedAvail);
  const feedColor = tag(item, 'g:color');
  const ldColor = p.color || null;
  if ((feedColor || null) !== ldColor) fail(path + ': color ' + ldColor + ' != feed ' + feedColor);
  const feedMat = tag(item, 'g:material');
  const ldMat = p.material || null;
  if ((feedMat || null) !== ldMat) fail(path + ': material ' + ldMat + ' != feed ' + feedMat);
}

// Other product pages (finish pages, rails, accessories): SKU identity and,
// when the SKU is a feed item, price, availability, brand and material.
let others = 0;
for (const [path, p] of pages) {
  if (feedByPath.has(path)) continue;
  others++;
  const item = p.sku ? feedById.get(p.sku) : null;
  if (!item) continue;
  const brand = tag(item, 'g:brand');
  if ((p.brand && p.brand.name) !== brand) fail(path + ': brand != feed brand for sku ' + p.sku);
  const feedPrice = Number(String(tag(item, 'g:price') || '').replace(/[^0-9.]/g, ''));
  if (p.offers && Number(p.offers.price) !== feedPrice) fail(path + ': price ' + p.offers.price + ' != feed ' + feedPrice);
  const feedAvail = availFromFeed(tag(item, 'g:availability'));
  if (availFromLd(p) !== feedAvail) fail(path + ': availability != feed for sku ' + p.sku);
  const feedMat = tag(item, 'g:material');
  if ((p.material || null) !== (feedMat || null)) fail(path + ': material != feed for sku ' + p.sku);
  const group = tag(item, 'g:item_group_id');
  if (group && p.inProductGroupWithID !== group) fail(path + ': item_group_id != feed for sku ' + p.sku);
}

if (errors.length) {
  console.error('check-product-jsonld: FAIL (' + errors.length + ')');
  for (const e of errors) console.error(' - ' + e);
  process.exit(1);
}
console.log('check-product-jsonld: PASS pages=' + pages.size + ' feedLinks=' + compared + ' otherPages=' + others);
