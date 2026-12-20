/**
 * Pricing App #387 (P0 SEO rollout, Phil GO t2987u): base-page <title> and
 * meta description for every browsable crib (16 today: 9 Old Town Oak, 7
 * Fisher's Quality Products; Kids Comfort has no crib listed).
 *
 * PAGE-ONLY. These strings never reach feed.xml: g:title is built from
 * PAGE_H1_NAMES / FEED_TITLE_NAMES / the stored catalogue title in
 * src/lib/merchant-feed.ts, none of which change here, so Merchant Center and
 * Meta Commerce titles are untouched (SYNC-1). H1s are unchanged too.
 *
 * Origins (#25 Q10 / HOLD-1): Old Town Oak = made in USA, Fisher's Quality
 * Products = made in PA, with the exact builder names.
 */

export type CribBuilder = 'OTO' | 'FQP';

export interface CribSeo {
  builder: CribBuilder;
  /** Before " | Heirloom Cribs & More". */
  title: string;
  description: string;
}

export const CRIB_SEO: Readonly<Record<string, CribSeo>> = {
  'addison-crib': {
    builder: 'OTO',
    title: "Addison Convertible Crib, Solid Hardwood",
    description:
      "Addison 4-in-1 convertible crib in solid brown maple with classic lines, made to order in 10 stains. From Old Town Oak, made in USA. Ships in PA, NJ and MD.",
  },
  'addison-crib-with-raised-panel-headboard': {
    builder: 'OTO',
    title: "Addison Raised Panel Convertible Crib",
    description:
      "Addison crib with a raised panel headboard: a 4-in-1 convertible crib in solid brown maple, made to order. Old Town Oak, made in USA. Ships in PA, NJ, MD.",
  },
  'french-country-crib-panel-style-front': {
    builder: 'OTO',
    title: "French Country Panel Front Convertible Crib",
    description:
      "French Country panel front 4-in-1 convertible crib in solid brown maple, made to order in your stain. Old Town Oak, made in USA. Ships in PA, NJ, MD.",
  },
  'french-country-crib-slat-style-front': {
    builder: 'OTO',
    title: "French Country Slat Front Convertible Crib",
    description:
      "French Country slat front crib with turned spindles, a 4-in-1 convertible in solid brown maple, made to order. Old Town Oak, made in USA. PA, NJ, MD.",
  },
  'mackenzie-crib-panel-back': {
    builder: 'OTO',
    title: "Mackenzie Panel Back Convertible Crib",
    description:
      "Mackenzie panel back 4-in-1 convertible crib in solid brown maple, made to order in 10 stains. From Old Town Oak, made in USA. Ships in PA, NJ and MD.",
  },
  'mackenzie-crib-slat-back': {
    builder: 'OTO',
    title: "Mackenzie Slat Back Convertible Crib",
    description:
      "Mackenzie slat back 4-in-1 convertible crib in solid brown maple, clean lines, made to order in 10 stains. Old Town Oak, made in USA. Ships in PA, NJ, MD.",
  },
  'newport-crib': {
    builder: 'OTO',
    title: "Newport Convertible Crib, Solid Hardwood",
    description:
      "Newport 4-in-1 convertible crib in solid brown maple with clean, classic lines, made to order in 10 stains. Old Town Oak, made in USA. Ships in PA, NJ, MD.",
  },
  'west-lake-crib': {
    builder: 'OTO',
    title: "West Lake Convertible Crib, Solid Wood",
    description:
      "West Lake 4-in-1 convertible crib with raised panels and shaped legs, solid hardwood, made to order. From Old Town Oak, made in USA. Ships in PA, NJ, MD.",
  },
  'mini-newport-with-mattress': {
    builder: 'OTO',
    title: "Mini Newport Crib with Mattress, Solid Maple",
    description:
      "Mini Newport compact crib in solid brown maple with a 24x40-inch mattress, made to order in 10 stains. From Old Town Oak, made in USA. Ships in PA, NJ, MD.",
  },
  'arched-top': {
    builder: 'FQP',
    title: "Arched Top Convertible Crib, Made in PA",
    description:
      "Arched Top 4-in-1 convertible crib in solid brown maple with a gentle arched headboard, made to order in 11 stains by Fisher's Quality Products in PA.",
  },
  'bloomington': {
    builder: 'FQP',
    title: "Bloomington Convertible Crib, Made in PA",
    description:
      "Bloomington convertible crib in solid brown maple, made to order in PA by Fisher's Quality Products. Converts to toddler, day and full bed. Ships in PA, NJ, MD.",
  },
  'darlington': {
    builder: 'FQP',
    title: "Darlington Convertible Crib, Made in PA",
    description:
      "Darlington 4-in-1 convertible crib in solid brown maple with graceful detailing, made to order in PA by Fisher's Quality Products. Ships in PA, NJ and MD.",
  },
  'hudson': {
    builder: 'FQP',
    title: "Hudson 4-in-1 Convertible Crib, Made in PA",
    description:
      "Hudson 4-in-1 convertible crib in solid brown maple with clean, modern lines, made to order in PA by Fisher's Quality Products. Ships in PA, NJ and MD.",
  },
  'mission': {
    builder: 'FQP',
    title: "Mission Style Convertible Crib, Made in PA",
    description:
      "Mission style convertible crib in solid brown maple with square posts and vertical slats, made to order in PA by Fisher's Quality Products. PA, NJ, MD.",
  },
  'moyerton': {
    builder: 'FQP',
    title: "Moyerton Convertible Crib, Made in PA",
    description:
      "Moyerton convertible crib in solid brown maple with rustic panel details, made to order in PA by Fisher's Quality Products. Ships in PA, NJ and MD.",
  },
  'princeton': {
    builder: 'FQP',
    title: "Princeton Convertible Crib, Made in PA",
    description:
      "Princeton convertible crib in solid brown maple with raised-panel style, made to order in PA by Fisher's Quality Products. Ships in PA, NJ and MD.",
  },
  'cheyenne-crib-arch-back': {
    builder: 'OTO',
    title: "Cheyenne Arch Back Convertible Crib, Solid Hardwood",
    description:
      "Cheyenne Crib with arched back, a solid hardwood convertible crib from the Designer Series. Converts to a toddler bed and bed. Shown in Brown Maple.",
  },
};

/** slug -> base <title> (before " | Heirloom Cribs & More"). */
export const CRIB_SEO_TITLES: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(CRIB_SEO).map(([slug, seo]) => [slug, seo.title])
);
