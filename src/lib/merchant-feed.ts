import type { InventoryItem } from '@/types';
import { getBrowsableProducts, getInventory } from './content';
import { pickDefaultImage } from './images';
import { stainLabel, variantLabel } from './labels';
import { toCents } from './format';
import {
  BRAND_SITE_URL,
  SITE_NAME,
  resolveBuilderBrand,
  resolveBuilderCode,
  type BuilderCode,
  handlingBusinessDays,
  stripSiteSuffix,
} from './seo';
import { variantHref } from './variants';
import { FEED_TITLE_NAMES } from './product-title';
import { PAGE_H1_NAMES } from './first-recs';

export { FEED_TITLE_NAMES } from './product-title';

/**
 * Google Merchant Center product feed.
 *
 * One <item> per sellable crib and case-good variant. Kits, rails, the
 * mattress, rugs and lamps stay out: they are not the furniture Google
 * Shopping is being asked to advertise. Hidden products never reach
 * inventory (scripts/build-data.mjs), and unlisted accessories are not in
 * getBrowsableProducts — the same cut sitemap.ts uses.
 */

const FEED_CATEGORIES = new Set([
  'Cribs',
  'Mini Cribs',
  'Dressers',
  'Chests',
  'Nightstands',
  'Changing Tables',
]);

/**
 * `g:google_product_category`, by site category. Exact strings from Google's
 * taxonomy (taxonomy-with-ids.en-US.txt, version 2021-09-21):
 *   6394 Furniture > Baby & Toddler Furniture > Cribs & Toddler Beds
 *    558 Furniture > Baby & Toddler Furniture > Changing Tables
 *   4195 Furniture > Cabinets & Storage > Dressers
 *    462 Furniture > Tables > Nightstands
 * The site's "Chests" are chests of DRAWERS (Mackenzie Chest, West Lake
 * Chest...), which Google files under Dressers. Its "Storage Chests" (4205)
 * are lidded trunks - hope chests, toy chests - and would be wrong here.
 */
export const GOOGLE_PRODUCT_CATEGORY: Readonly<Record<string, string>> = {
  Cribs: 'Furniture > Baby & Toddler Furniture > Cribs & Toddler Beds',
  'Mini Cribs': 'Furniture > Baby & Toddler Furniture > Cribs & Toddler Beds',
  'Changing Tables': 'Furniture > Baby & Toddler Furniture > Changing Tables',
  Dressers: 'Furniture > Cabinets & Storage > Dressers',
  Chests: 'Furniture > Cabinets & Storage > Dressers',
  Nightstands: 'Furniture > Tables > Nightstands',
};

/**
 * Feed-only third level for `g:product_type` (Pricing App #59 S10 / S9).
 * Fisher crib styles have no `collection` in product.json (so the live feed
 * was `Nursery Furniture > Cribs`). Do not set collection on the product
 * records: that would change on-site collection pages. The two Fisher case
 * goods stay at two levels (no Madison third level).
 */
export const FEED_PRODUCT_TYPE_COLLECTION: Readonly<Record<string, string>> = {
  'arched-top': 'Arched Top',
  bloomington: 'Bloomington',
  darlington: 'Darlington',
  hudson: 'Hudson',
  mission: 'Mission',
  moyerton: 'Moyerton',
  princeton: 'Princeton',
};

/** Shared `g:product_highlight` bullets (S10). Used on every feed item. */
export const SHARED_PRODUCT_HIGHLIGHTS: readonly string[] = [
  'We ship in PA, NJ and MD. Contact us for shipping in other states.',
  'Shipping is charged; the charge depends on the order total. Delivery is Curbside or White Glove in Pennsylvania, New Jersey and Maryland.',
  'Assembly comes only with White Glove.',
  'Made to order. Built after you order; we confirm your lead time when you order.',
];

/** Extra sourced highlights, only for the two Fisher case goods (S10). */
export const EXTRA_PRODUCT_HIGHLIGHTS: Readonly<Record<string, readonly string[]>> = {
  'changing-table-6-drawer': [
    'Six drawers.',
    'It measures 50¼ inches wide, 21¼ inches deep and 33½ inches high.',
  ],
  'nightstand-2-drawer': [
    'Two drawers with dovetail construction.',
    'Solid Brown Maple hardwood.',
  ],
};

/** Wood species the catalogue uses as a `wood` variant, as the site names them. */
const WOOD_SPECIES: Readonly<Record<string, string>> = {
  BrownMaple: 'Brown Maple',
  CherryWood: 'Cherry',
  RedOak: 'Red Oak',
};

/** Google allows up to 10 additional images per item. */
const MAX_ADDITIONAL_IMAGES = 10;

export const FEED_HEADERS = {
  'Content-Type': 'application/xml; charset=utf-8',
  'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
} as const;

/** Wood/finish suffix on a variant SKU (`OTO-1201-BrownMaple_OCS_100_Natural`). */
const VARIANT_SKU_SUFFIX = /-(?:BrownMaple|CherryWood|RedOak)_.+$/i;

export function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Google's `g:price` / `g:shipping` amount: `"123.00 USD"`. */
export function merchantPrice(cents: number): string {
  const n = Math.max(0, Math.round(cents));
  const dollars = Math.floor(n / 100);
  const frac = String(n % 100).padStart(2, '0');
  return `${dollars}.${frac} USD`;
}

/** `g:item_group_id`: the product SKU, with a wood/finish suffix stripped. */
export function itemGroupId(sku: string): string {
  return sku.replace(VARIANT_SKU_SUFFIX, '');
}

function brandUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${BRAND_SITE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

function el(name: string, value: string): string {
  return `      <${name}>${xmlEscape(value)}</${name}>`;
}

export function itemPriceDollars(item: InventoryItem): number {
  const stain = item.stains.find(s => s.inStock !== false) ?? item.stains[0];
  return item.basePrice + (stain?.priceAddition || 0);
}

/**
 * The product name the feed shows. It comes from the same source the page's
 * <title>, H1 and JSON-LD name use (PAGE_H1_NAMES, then the typed names), so
 * the feed says what the page says (#411 S1). Feed-only names remain for the
 * Fisher changing table and nightstand, which agree with their pages.
 */
export function feedProductName(item: InventoryItem): string | undefined {
  if (!item.slug) return undefined;
  return PAGE_H1_NAMES[item.slug] ?? FEED_TITLE_NAMES[item.slug];
}

function itemTitle(item: InventoryItem): string {
  const typed = feedProductName(item);
  const name = typed ?? item.productName;
  const base = typed ?? stripSiteSuffix(item.title || item.productName);
  if (item.variantType === 'none') return base;
  const label = variantLabel(item.wood, '').replace(' • ', ', ');
  return label ? `${name} in ${label}` : base;
}

/** `g:product_type`: the site's own hierarchy - category, then collection. */
export function itemProductType(item: InventoryItem): string | null {
  if (!item.category) return null;
  const collection =
    item.collection || (item.slug ? FEED_PRODUCT_TYPE_COLLECTION[item.slug] : undefined);
  return ['Nursery Furniture', item.category, collection].filter(Boolean).join(' > ');
}

export function itemProductHighlights(item: InventoryItem): string[] {
  const extra = item.slug ? EXTRA_PRODUCT_HIGHLIGHTS[item.slug] : undefined;
  return [...SHARED_PRODUCT_HIGHLIGHTS, ...(extra ?? [])];
}

/**
 * `g:color`: the finish the page shows for this item.
 *
 * - A `finish` item IS one finish ("Newport Crib in Carbon").
 * - A `wood` item (the six Fisher cribs) is sold in a stain the customer
 *   picks on the page. The page opens on the first in-stock stain ("Selected:
 *   Brown Maple • Antique Slate"), and the feed's main image is that stain's
 *   photo (pickDefaultImage), so the colour is that stain (#411 S2). It is
 *   only emitted when the main image IS that stain's own photo; otherwise the
 *   item stays blank rather than name a colour the photo does not show.
 * - A `none` item has no colour choice on the site, so no colour.
 */
export function itemColor(item: InventoryItem): string | null {
  if (item.variantType === 'wood') return defaultStainName(item);
  if (item.variantType !== 'finish') return null;
  const label = variantLabel(item.wood, '');
  return label || null;
}

/** The stain a `wood` page opens on: the first in-stock one, as `load()` picks it. */
export function defaultStain(item: InventoryItem) {
  return item.stains.find(s => s.inStock !== false) ?? item.stains[0];
}

function defaultStainName(item: InventoryItem): string | null {
  const stain = defaultStain(item);
  if (!stain?.name || !stain.image) return null;
  // The main feed image must be this stain's own photo.
  if (pickDefaultImage(item.stains) !== stain.image) return null;
  return stainLabel(stain.name) || null;
}

/**
 * `g:material` for a piece sold in the builder's BASE wood: what each builder's
 * price book calls its base (lowest-cost) maple column. Heirloom prices every
 * feed item from that column, so this is the wood the advertised price buys.
 *   OTO  OTO_2026_Pricelist_0226.xlsx, Wholesale sheet, column header
 *        "Brown Maple (unfinished)".
 *   FQP  FQP_2026_Pricelist_0326.xlsx, "Price List - 3-15-26" sheet, header
 *        row "CRIBS | Maple/Oak | Cherry": Maple/Oak is the base column,
 *        sold as Brown Maple (Cherry is the upgrade column).
 *   KC   KC_2026_Pricelist_0426-1.xlsx, "Kids Comfort" sheet, base column
 *        "Oak, B.Maple, Sap Cherry, Unfinished": B.Maple = Brown Maple.
 */
export const BUILDER_BASE_MATERIAL: Readonly<Record<BuilderCode, string>> = {
  OTO: 'Brown Maple',
  FQP: 'Brown Maple',
  KC: 'Brown Maple',
};

/** Wood segment of a variant SKU (`OTO-1201-BrownMaple_OCS_100_Natural` -> BrownMaple). */
const SKU_WOOD = /-(BrownMaple|CherryWood|RedOak)_/i;

/**
 * `g:material`, from the builder's price book rather than the product copy.
 *
 * A `wood` variant names its column outright ("BrownMaple"); a variant SKU
 * carries the same wood segment; otherwise the item is the builder's base
 * column (BUILDER_BASE_MATERIAL). A SKU with no known builder gets nothing.
 */
export function itemMaterial(item: InventoryItem): string | null {
  if (item.variantType === 'wood' && WOOD_SPECIES[item.wood]) return WOOD_SPECIES[item.wood];
  const skuWood = item.sku?.match(SKU_WOOD)?.[1];
  if (skuWood) {
    const key = Object.keys(WOOD_SPECIES).find(k => k.toLowerCase() === skuWood.toLowerCase());
    if (key) return WOOD_SPECIES[key];
  }
  const code = resolveBuilderCode(item);
  return code ? BUILDER_BASE_MATERIAL[code] : null;
}

/**
 * `g:product_width` / `g:product_height` / `g:product_length` (inches).
 *
 * Only the 15 case goods whose own product page states the size in its text
 * (Pricing App #535 `feed-enrichment-136.csv`, sourced rows from #78). The
 * keys are feed SKUs; width, height and length (depth) are the page's "wide",
 * "high" and "deep". Every other item stays blank: no size is on file for any
 * crib, and nothing here is read from a photo. The wave 4 test checks each row
 * against the product's own description.
 */
export const FEED_DIMENSIONS_IN: Readonly<Record<string, readonly [number, number, number]>> = {
  'OTO-1206': [56, 35, 21],
  'OTO-1207': [60, 35, 21],
  'OTO-1210': [41, 50, 21],
  'FQP 107 Madison Changing Table 6 Drawer': [50.25, 33.5, 21.25],
  'OTO-405': [54, 33, 22],
  'OTO-403': [24, 28, 19],
  'OTO-404': [41, 37, 22],
  'OTO-406': [55, 33, 22],
  'OTO-410': [40, 50, 21.5],
  'OTO-1406': [56, 34, 21.5],
  'OTO-1407': [60, 34, 21.5],
  'OTO-1304': [38, 42, 18.75],
  'OTO-1307': [56, 33, 18.75],
  'OTO-706': [56, 34, 21.5],
  'OTO-707': [60, 34, 21.5],
};

/** The three size elements for a feed SKU, or none when no sourced size exists. */
export function itemDimensionElements(sku: string): string[] {
  const dims = FEED_DIMENSIONS_IN[sku];
  if (!dims) return [];
  const [width, height, length] = dims;
  return [
    el('g:product_width', `${width} in`),
    el('g:product_height', `${height} in`),
    el('g:product_length', `${length} in`),
  ];
}

/**
 * `g:additional_image_link`: the site's other real photos of THIS item.
 *
 * A `wood` item (one SKU, finish chosen at order time) shows a photo per
 * finish on its page, and every one is a photo of the item being sold. A
 * `finish` item is a single colour, so the other colours' photos would show a
 * different product than the one advertised; `none` items have one photo.
 */
export function additionalImages(item: InventoryItem): string[] {
  if (item.variantType !== 'wood') return [];
  const main = pickDefaultImage(item.stains);
  const out: string[] = [];
  for (const stain of item.stains) {
    for (const url of [stain.image, ...(stain.gallery ?? []).map(g => g.url)]) {
      if (url && url !== main && !out.includes(url)) out.push(url);
    }
  }
  return out.slice(0, MAX_ADDITIONAL_IMAGES).map(brandUrl);
}

function itemDescription(item: InventoryItem): string {
  const raw = item.description || item.metaDescription || item.productName;
  return raw.replace(/\s+/g, ' ').trim().slice(0, 5000);
}

/**
 * `g:link`. The default configuration (the one the base page renders) links
 * to the base product URL, which is the URL the sitemap and `rel=canonical`
 * use (#411 S3); other finishes keep their finish URL. Always on the brand
 * host (brandUrl), whatever NEXT_PUBLIC_SITE_URL / the deployment host is.
 */
export function itemLink(item: InventoryItem, isDefault = false): string {
  if (isDefault) return brandUrl(variantHref(item.slug ?? '', null));
  const wood = item.variantType === 'none' ? null : item.wood;
  return brandUrl(variantHref(item.slug ?? '', wood));
}

/** First configuration of each product, in inventory order: what the base page renders. */
export function defaultConfigurations(inventory: InventoryItem[]): Set<InventoryItem> {
  const seen = new Set<string>();
  const out = new Set<InventoryItem>();
  for (const item of inventory) {
    if (!item.slug || seen.has(item.slug)) continue;
    seen.add(item.slug);
    out.add(item);
  }
  return out;
}

function isInStock(item: InventoryItem): boolean {
  return item.stains.some(s => s.inStock !== false);
}

export function browsableInventory(): InventoryItem[] {
  const browsable = new Set(getBrowsableProducts().map(p => p.slug));
  return getInventory().filter(item => item.slug && browsable.has(item.slug));
}

export function feedItems(inventory: InventoryItem[]): InventoryItem[] {
  return inventory.filter(item => {
    if (!item.slug || !item.sku) return false;
    if (!item.category || !FEED_CATEGORIES.has(item.category)) return false;
    // Held items stay out, including drafts shown only in local preview data.
    if (item.draft === true) return false;
    if (!resolveBuilderBrand(item)) return false;
    if (!pickDefaultImage(item.stains)) return false;
    // A missing or zero price must not be advertised as 0.00 USD.
    const price = itemPriceDollars(item);
    if (!Number.isFinite(price) || price <= 0) return false;
    return true;
  });
}

/** Categories whose pieces are wood furniture (rails included; mattresses, rugs and lamps are not). */
const WOOD_FURNITURE_CATEGORIES = new Set([
  ...FEED_CATEGORIES,
  'Guard Rails & Conversions',
]);

export function isWoodFurniture(item: InventoryItem): boolean {
  const category = item.category || '';
  if (WOOD_FURNITURE_CATEGORIES.has(category)) return true;
  if (category !== 'Accessories') return false;
  const name = item.productName || '';
  return /rail|kit|conversion/i.test(name) && !/mattress|rug|lamp/i.test(name);
}

/**
 * Structured-data and feed material: "Solid hardwood, <species>" for wood
 * furniture. The species comes from itemMaterial (the price-book wood).
 * Omitted when the piece is not wood furniture or the species is unknown.
 * The visible fact-block Wood line keeps itemMaterial unchanged.
 */
export function structuredMaterial(item: InventoryItem): string | null {
  if (!isWoodFurniture(item)) return null;
  const species = itemMaterial(item);
  return species ? 'Solid hardwood, ' + species : null;
}

/** Meta Commerce Manager return_policy_info: final sale, 0 return days (matches Merchant Center returns "Never"). */
export const RETURN_POLICY_INFO = '{"is_final_sale":"true","return_policy_days":"0"}';

function renderItem(item: InventoryItem, isDefault: boolean): string {
  const sku = item.sku;
  const brand = sku ? resolveBuilderBrand(item) : null;
  const image = pickDefaultImage(item.stains);
  if (!sku || !brand || !image) return '';
  const priceDollars = itemPriceDollars(item);
  const priceCents = toCents(priceDollars);
  const price = merchantPrice(priceCents);
  const handling = handlingBusinessDays(sku, resolveBuilderCode(item));
  // Option B step 2: do not emit <g:shipping> rows. Account-level Merchant
  // Center shipping (Curbside + White Glove, PA/NJ/MD, transit 1–10) now
  // carries the rates. Item-level handling stays on the feed so builder
  // windows (OTO 30–40, KC 40–40, Fisher 50–70) still override the account
  // fallback. See https://support.google.com/merchants/answer/12578516

  const category = item.category ? GOOGLE_PRODUCT_CATEGORY[item.category] : undefined;
  const productType = itemProductType(item);
  const color = itemColor(item);
  const material = structuredMaterial(item);

  return [
    '    <item>',
    el('g:id', sku),
    el('g:item_group_id', itemGroupId(sku)),
    el('g:title', itemTitle(item)),
    el('g:description', itemDescription(item)),
    el('g:link', itemLink(item, isDefault)),
    el('g:image_link', brandUrl(image)),
    ...additionalImages(item).map(url => el('g:additional_image_link', url)),
    el('g:price', price),
    el('g:availability', isInStock(item) ? 'in_stock' : 'out_of_stock'),
    el('g:condition', 'new'),
    el('g:brand', brand),
    // No g:mpn or g:gtin: the builders publish no GTINs, and the SKU is the
    // store's code rather than a confirmed manufacturer part number.
    el('g:identifier_exists', 'no'),
    ...(category ? [el('g:google_product_category', category)] : []),
    ...(productType ? [el('g:product_type', productType)] : []),
    ...(color ? [el('g:color', color)] : []),
    ...(material ? [el('g:material', material)] : []),
    ...itemDimensionElements(sku),
    ...itemProductHighlights(item).map(h => el('g:product_highlight', h)),
    el('g:min_handling_time', String(handling.minValue)),
    el('g:max_handling_time', String(handling.maxValue)),
    // Meta return_policy_info: made-to-order case goods are final sale, 0 days.
    // Mirrors Merchant Center returns "Never" and MerchantReturnNotPermitted.
    el('g:return_policy_info', RETURN_POLICY_INFO),
    '    </item>',
  ].join('\n');
}

export function merchantFeedXml(inventory: InventoryItem[] = browsableInventory()): string {
  const items = feedItems(inventory);
  const defaults = defaultConfigurations(inventory);
  const body = items.map(item => renderItem(item, defaults.has(item))).join('\n');
  return (
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n` +
    `  <channel>\n` +
    `    <title>${xmlEscape(SITE_NAME)}</title>\n` +
    `    <link>${xmlEscape(BRAND_SITE_URL)}</link>\n` +
    `    <description>${xmlEscape('Solid hardwood cribs and nursery furniture.')}</description>\n` +
    `${body}\n` +
    `  </channel>\n` +
    `</rss>\n`
  );
}
