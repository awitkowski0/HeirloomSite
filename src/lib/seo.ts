import type { InventoryItem } from '@/types';
import type { ProductIndexItem } from './content';
import { SHIPPABLE_STATE_CODES, deliveryChargeFor, type ShippingMethodId } from './order-terms';
import { toCents } from './format';
import { PUBLISHED_EMAIL, PUBLISHED_PHONE } from './published-contact';
import { JSONLD_RETURN_DESCRIPTION } from './return-policy-text';

/**
 * Canonical origin. Server-only values are fine here: sitemap.ts, robots.ts and
 * every generateMetadata call run on the server.
 *
 * Public SEO must always use the brand host. NEXT_PUBLIC_SITE_URL may override
 * only when it is a real custom domain — never a *.vercel.app deployment host
 * (Vercel project env has historically pointed at heirloom-site-zeta.vercel.app,
 * which leaked into canonical / og:url / robots / sitemap). Local development
 * still uses localhost when no usable override is set.
 */
export const BRAND_SITE_URL = 'https://heirloomcribsandmore.com';

function isLocalDevelopment(): boolean {
  return (
    process.env.NODE_ENV === 'development' ||
    (process.env.NODE_ENV !== 'production' &&
      !process.env.VERCEL &&
      !process.env.VERCEL_ENV &&
      !process.env.VERCEL_PROJECT_PRODUCTION_URL)
  );
}

function usablePublicOrigin(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    if (url.hostname.endsWith('.vercel.app')) return null;
    // Origin only: any path, query or hash in the variable is dropped, because
    // every caller appends its own absolute path to this value.
    return `${url.protocol}//${url.host}`;
  } catch {
    return null;
  }
}

export const SITE_URL =
  usablePublicOrigin(process.env.NEXT_PUBLIC_SITE_URL) ||
  (isLocalDevelopment() ? 'http://localhost:3000' : BRAND_SITE_URL);

export const SITE_NAME = 'Heirloom Cribs & More';

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

/**
 * Site-wide default Open Graph image (1200x630). Crop of a real Mackenzie
 * Crib (Slat Back) catalog photo already published at
 * https://heirloomcribsandmore.com/data/products/Mackenzie%20Crib%20(Slat%20Back)/mackenzie_crib_slat_back_12.jpg
 * (product: https://heirloomcribsandmore.com/product/mackenzie-crib-slat-back).
 * Always the brand host, never a *.vercel.app URL (L-20261123-7).
 */
export const DEFAULT_OG_IMAGE_PATH = '/og-default.jpg';
export const DEFAULT_OG_IMAGE_URL = `${BRAND_SITE_URL}${DEFAULT_OG_IMAGE_PATH}`;
export const DEFAULT_OG_IMAGE = {
  url: DEFAULT_OG_IMAGE_URL,
  width: 1200,
  height: 630,
  alt: 'Mackenzie Crib (Slat Back), Heirloom Cribs & More',
} as const;

/**
 * Google truncates description snippets around 155-160 characters. The
 * metaDescription stored in product.json is the full description paragraph
 * (~900 characters for some products), so this is not optional.
 */
export function truncate(text: string | null | undefined, max = 155): string {
  if (!text) return '';
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  // Cut at a word boundary so the snippet does not end mid-word.
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

/** Strips a trailing site-name suffix already baked into product.json titles. */
export function stripSiteSuffix(title: string): string {
  return title.replace(/\s*[—–-]\s*Heirloom Cribs( (and|&) More)?\s*$/i, '').trim();
}

export function priceRange(configurations: InventoryItem[]): { low: number; high: number } {
  const prices = configurations.flatMap(c =>
    c.stains.length > 0
      ? c.stains.map(s => c.basePrice + (s.priceAddition || 0))
      : [c.basePrice]
  );
  return { low: Math.min(...prices), high: Math.max(...prices) };
}

/**
 * Serialise JSON-LD for injection into a <script> block.
 *
 * `JSON.stringify` does not escape `<`, so a value containing the literal
 * `</script>` closes the block early and everything after it is parsed as
 * markup. Nothing request-derived reaches these sinks today - the inputs are
 * build-time catalogue files - so this is a trust boundary rather than a live
 * hole, but the catalogue copy is re-imported from a supplier feed and the
 * boundary is one line wide.
 *
 * The three escapes stay valid JSON, so consumers parse them identically.
 */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

interface JsonLd {
  '@context': string;
  [key: string]: unknown;
}

/**
 * Official social profiles for the Organization `sameAs` (#282 AI-search
 * readiness). Instagram is the footer profile (INSTAGRAM_URL). The Facebook
 * URL is the live Page 61597598066099 (Pricing App #520); the footer
 * FACEBOOK_URL stays unset, which is a separate footer decision.
 */
export const ORGANIZATION_SAME_AS = [
  'https://www.instagram.com/heirloomcribs/',
  'https://www.facebook.com/heirloomcribsandmore/',
] as const;

export function organizationJsonLd(): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: absoluteUrl('/logo-wide.png'),
    sameAs: [...ORGANIZATION_SAME_AS],
    description:
      'Online retailer of hardwood nursery furniture. The Bethlehem location is a warehouse and fulfillment site and is not open to the public. No showroom or walk-in shopping. We ship in PA, NJ and MD. Contact us for shipping in other states.',
    telephone: PUBLISHED_PHONE,
    email: PUBLISHED_EMAIL,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Bethlehem',
      addressRegion: 'PA',
      postalCode: '18020',
      addressCountry: 'US',
    },
    areaServed: [
      { '@type': 'State', name: 'Pennsylvania' },
      { '@type': 'State', name: 'New Jersey' },
      { '@type': 'State', name: 'Maryland' },
    ],
  };
}

export function webSiteJsonLd(): JsonLd {
  // SearchAction / potentialAction omitted on purpose (Pricing App #55 a5):
  // the search box is JS-only, /search is noindex and robots-blocked, and
  // Google retired the sitelinks search box. Keep WebSite name and url.
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
  };
}

/**
 * Furniture builders, keyed by the SKU prefix (OTO-1201, FQP-301, KC-10).
 *
 * Handling windows (JSON-LD and the Merchant Center feed) and the feed's
 * `g:brand` both read this table, so a new builder is one row. Kids Comfort
 * is already here for when those pieces land in the catalogue. The store
 * name is never a brand — Google Shopping would treat every builder as one
 * manufacturer.
 */
export const BUILDERS = {
  OTO: { name: 'Old Town Oak', handling: { minValue: 30, maxValue: 40 } },
  FQP: { name: "Fisher's Quality Products", handling: { minValue: 50, maxValue: 70 } },
  KC: { name: 'Kids Comfort', handling: { minValue: 40, maxValue: 40 } },
} as const;

export type BuilderCode = keyof typeof BUILDERS;

/** First token of a SKU (`OTO`, `FQP`, `KC`), or null when it is not a builder. */
export function skuBuilderCode(sku: string | null | undefined): BuilderCode | null {
  const value = (sku ?? '').trim();
  // Kids Comfort also uses JR- SKUs (for example JR-3202).
  if (/^JR-/i.test(value)) return 'KC';
  const prefix = value.split(/[\s-]/, 1)[0]?.toUpperCase() ?? '';
  return Object.prototype.hasOwnProperty.call(BUILDERS, prefix) ? (prefix as BuilderCode) : null;
}

export interface BuilderSource {
  sku: string | null | undefined;
  builder?: string | null;
  vendor?: string | null;
}

function declaredBuilder(value: string | null | undefined): BuilderCode | null {
  if (typeof value !== 'string') return null;
  const v = value.trim().toLowerCase();
  if (!v) return null;
  for (const code of Object.keys(BUILDERS) as BuilderCode[]) {
    if (v === code.toLowerCase() || v === BUILDERS[code].name.toLowerCase()) return code;
  }
  return null;
}

/** Shared by Product JSON-LD and the merchant feed: product.json builder, then vendor, then SKU prefix. */
export function resolveBuilderCode(source: BuilderSource): BuilderCode | null {
  return declaredBuilder(source.builder) ?? declaredBuilder(source.vendor) ?? skuBuilderCode(source.sku);
}

export function resolveBuilderBrand(source: BuilderSource): string | null {
  const code = resolveBuilderCode(source);
  return code ? BUILDERS[code].name : null;
}

/** Builder display name for a SKU, or null. Never the store name. */
export function builderBrand(sku: string | null | undefined): string | null {
  return resolveBuilderBrand({ sku });
}

/**
 * Handling time in business days, from the builder prefix on the SKU.
 *
 * A SKU with no furniture-builder prefix (rugs, lamps) keeps the previous
 * six-to-eight week window. Google reads unitCode DAY as business days.
 */
export function handlingBusinessDays(
  sku: string | null | undefined,
  resolvedCode?: BuilderCode | null
): { minValue: number; maxValue: number } {
  const code = resolvedCode !== undefined ? resolvedCode : skuBuilderCode(sku);
  return code ? BUILDERS[code].handling : { minValue: 42, maxValue: 56 };
}

/**
 * Delivery charge for a product's price, in cents. Defaults to Curbside.
 * Falls back to that method's opening-band floor when the price is missing.
 */
export function productShippingCents(
  priceDollars: number,
  method: ShippingMethodId = 'threshold',
): number {
  if (!Number.isFinite(priceDollars) || priceDollars < 0) return deliveryChargeFor(0, method);
  return deliveryChargeFor(toCents(priceDollars), method);
}

function offerShippingDetails(
  handling: { minValue: number; maxValue: number },
  name: string,
) {
  // shippingRate (dollar amounts) is deliberately omitted. Phil does not
  // publish shipping rates (fuel charges change); account-level Merchant
  // Center shipping now carries the rates. Google Search Central's merchant
  // listing docs require shippingRate, shippingDestination, and deliveryTime
  // for the shipping details enhancement, so these offer-level details will
  // not be eligible for that enhancement. We still emit destination and
  // deliveryTime (handling + 1–10 business day transit) so the markup names
  // the area and the time window without hardcoded dollars.
  // https://developers.google.com/search/docs/appearance/structured-data/merchant-listing
  return {
    '@type': 'OfferShippingDetails',
    name,
    shippingDestination: {
      '@type': 'DefinedRegion',
      addressCountry: 'US',
      addressRegion: [...SHIPPABLE_STATE_CODES],
    },
    deliveryTime: {
      '@type': 'ShippingDeliveryTime',
      handlingTime: {
        '@type': 'QuantitativeValue',
        minValue: handling.minValue,
        maxValue: handling.maxValue,
        unitCode: 'DAY',
        unitText: 'business days',
      },
      transitTime: {
        '@type': 'QuantitativeValue',
        minValue: 1,
        maxValue: 10,
        unitCode: 'DAY',
        unitText: 'business days',
      },
    },
  };
}

/** The returns page `hasMerchantReturnPolicy` points at. */
export const RETURNS_PATH = '/returns';

/**
 * The MerchantReturnPolicy description, quoted verbatim from the locked
 * wording in ./return-policy-text (one place for every edit) and re-exported
 * here so existing imports keep working.
 */
export { JSONLD_RETURN_DESCRIPTION } from './return-policy-text';

/** The deposit sentence, quoted verbatim from /terms ("Deposit."). */
export const DEPOSIT_POLICY_TEXT = 'Custom orders require a 50% deposit of the order total.';

/**
 * schema.org MerchantReturnPolicy for the made-to-order furniture.
 *
 * MerchantReturnNotPermitted (CoS decision on HS #209): delivered made-to-order
 * goods cannot be returned, which is what Merchant Center's returns setting
 * "Never" states. The cancel window runs from the deposit and ends before the
 * build; it is a cancellation of an order not yet placed with the builder, not
 * a return of delivered goods. So no merchantReturnDays, refundType or
 * returnFees is set: they are not valid next to NotPermitted and would claim a
 * return window or refund on delivered goods. The cancel window rides only in
 * `description`, quoted exactly from ./return-policy-text, and
 * merchantReturnLink points at /returns, where the same text lives. Delivery
 * is US only, hence applicableCountry US.
 */
export function merchantReturnPolicyJsonLd(): Record<string, unknown> {
  return {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: 'US',
    returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted',
    merchantReturnLink: absoluteUrl(RETURNS_PATH),
    description: JSONLD_RETURN_DESCRIPTION,
  };
}

/**
 * Policy markup for /returns and /shipping: the store as an Organization that
 * carries the same hasMerchantReturnPolicy the product Offers carry (Google
 * reads return policy at Organization level as well as Offer level). Name and
 * url match organizationJsonLd(); nothing else is added, so no address,
 * rating, shipping dollars or delivery claims ride in this block.
 */
export function returnPolicyPageJsonLd(): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    hasMerchantReturnPolicy: merchantReturnPolicyJsonLd(),
  };
}

/**
 * Product JSON-LD for one product page: the base page or one wood/finish page.
 *
 * Exactly one Offer, for the configuration the page renders and at the price
 * the page shows (`price-current`), so the markup describes what this URL
 * sells rather than the whole product family. A colour page is its own
 * product: its name carries the colour, `sku` is that colour's SKU (the same
 * value the Merchant Center feed sends as `g:id`) and `url` / `offers.url`
 * are this landing-page URL (the pre-selected variant), which may differ
 * from the HTML rel=canonical Search-index URL.
 *
 * `brand` is the furniture builder, from the same BUILDERS table the feed's
 * `g:brand` reads; Heirloom is the seller, not the manufacturer. A SKU with no
 * builder prefix (rugs, lamps) keeps the store name, as before.
 *
 * Deliberately absent: aggregateRating / review (there are none), gtin (the
 * builders publish none), mpn (the SKU is the store's code, not a confirmed
 * manufacturer part number), priceValidUntil (prices have no end date) and
 * shippingRate dollars (fuel charges change; Merchant Center carries rates).
 * transitTime is set under offers.shippingDetails.deliveryTime (1–10
 * business days after the piece is ready), not as a product-level field.
 */
export function productJsonLd(opts: {
  /** Display name for this page: "Newport Crib", or "Newport Crib in Carbon" on a colour page. */
  name: string;
  /** Canonical path of THIS page (`/product/newport-crib/carbon`). */
  path: string;
  description: string;
  images: string[];
  /** SKU of the configuration this page renders. */
  sku: string | null;
  /** Builder declared in product.json; takes priority over vendor and SKU. */
  builder?: string | null;
  /** Vendor declared in product.json. */
  vendor?: string | null;
  /** The price this page displays, in dollars. Missing or zero omits the Offer. */
  priceDollars: number;
  inStock: boolean;
  /** Finish shown on this page, the same value the feed sends as g:color. */
  color?: string | null;
  /** "Solid hardwood, <species>" for wood furniture; omitted when unknown. */
  material?: string | null;
  /** Feed g:item_group_id for this SKU. */
  itemGroupId?: string | null;
  /** Finishes a customer can choose on this product. */
  availableFinishes?: string[];
}): JsonLd {
  const sku = opts.sku || null;
  const builderCode = resolveBuilderCode(opts);
  const handling = handlingBusinessDays(sku, builderCode);
  const url = absoluteUrl(opts.path);
  const brand = (builderCode ? BUILDERS[builderCode].name : null) ?? SITE_NAME;
  const price = opts.priceDollars;
  const hasPrice = typeof price === 'number' && Number.isFinite(price) && price > 0;
  const groupId = opts.itemGroupId || sku;
  const finishes = (opts.availableFinishes ?? []).filter(Boolean);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: opts.name,
    description: opts.description,
    image: opts.images.map(absoluteUrl),
    ...(sku ? { sku, productID: sku } : {}),
    ...(groupId ? { inProductGroupWithID: groupId } : {}),
    ...(opts.color ? { color: opts.color } : {}),
    ...(opts.material ? { material: opts.material } : {}),
    ...(groupId || finishes.length
      ? {
          additionalProperty: [
            ...(groupId
              ? [{ '@type': 'PropertyValue', propertyID: 'item_group_id', name: 'item_group_id', value: groupId }]
              : []),
            ...(finishes.length
              ? [{ '@type': 'PropertyValue', name: 'Available finishes', value: finishes }]
              : []),
          ],
        }
      : {}),
    brand: { '@type': 'Brand', name: brand },
    url,
    ...(hasPrice ? { offers: {
      '@type': 'Offer',
      url,
      price: opts.priceDollars,
      priceCurrency: 'USD',
      /*
       * The furniture is made to order. Handling time is the builder's window
       * in business days, so the markup does not imply the piece is on a shelf.
       *
       * schema.org/MadeToOrder would be the literal term, but Google does not
       * support it in the `availability` enum (BackOrder, Discontinued,
       * InStock, InStoreOnly, LimitedAvailability, OnlineOnly, OutOfStock,
       * PreOrder, PreSale, SoldOut). InStock remains correct - the item IS
       * orderable - so the lead time is expressed where Google actually reads
       * it, as handling time.
       */
      availability: opts.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
      /*
       * shippingDetails names both checkout services and the PA/NJ/MD area,
       * with builder handling and 1–10 business day transit. Dollar
       * shippingRate values are omitted (see offerShippingDetails).
       */
      shippingDetails: [
        offerShippingDetails(handling, 'Curbside'),
        offerShippingDetails(handling, 'White Glove'),
      ],
      hasMerchantReturnPolicy: merchantReturnPolicyJsonLd(),
    } } : {}),
  };
}

export function breadcrumbJsonLd(
  trail: Array<{ name: string; path: string }>
): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function itemListJsonLd(products: ProductIndexItem[], basePath: string): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: products.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: p.productName,
      url: absoluteUrl(`/product/${p.slug}`),
    })),
    url: absoluteUrl(basePath),
  };
}

/**
 * FAQPage structured data.
 *
 * Answers arrive as already-rendered React nodes rather than as a second copy
 * of the prose: schema.org wants plain text and the page wants markup, and a
 * hand-maintained plain-text twin of twenty answers drifts from the visible
 * copy the first time someone edits one and not the other. Google penalises
 * FAQ markup that disagrees with the page, so the two must come from one
 * source - see nodeTextCompact in src/lib/node-text.ts.
 */
export function faqPageJsonLd(entries: { question: string; answerText: string }[]): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: entries.map(e => ({
      '@type': 'Question',
      name: e.question,
      acceptedAnswer: { '@type': 'Answer', text: e.answerText },
    })),
  };
}

/**
 * Article structured data for one guide page (/guides/<slug>).
 *
 * Author and publisher are always the business, never a person: the site
 * publishes as SITE_NAME and invents no bylines. Every URL goes through
 * absoluteUrl, so it is on the brand host (SITE_URL refuses *.vercel.app).
 */
export function articleJsonLd(opts: {
  headline: string;
  description: string;
  /** Canonical path of the article page. */
  path: string;
  images: string[];
  datePublished: string;
  dateModified: string;
}): JsonLd {
  const organization = { '@type': 'Organization', name: SITE_NAME, url: SITE_URL };
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: opts.headline,
    description: opts.description,
    image: opts.images.map(absoluteUrl),
    datePublished: opts.datePublished,
    dateModified: opts.dateModified,
    author: organization,
    publisher: {
      ...organization,
      logo: { '@type': 'ImageObject', url: absoluteUrl('/logo-wide.png') },
    },
    mainEntityOfPage: { '@type': 'WebPage', '@id': absoluteUrl(opts.path) },
    url: absoluteUrl(opts.path),
  };
}

/** CollectionPage for a category hub (#387 v4: /products/cribs). Brand host via absoluteUrl(). */
export function collectionPageJsonLd(opts: { name: string; description: string; path: string }): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: opts.name,
    description: opts.description,
    url: absoluteUrl(opts.path),
    isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: SITE_URL },
  };
}
