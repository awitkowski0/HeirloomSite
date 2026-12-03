/**
 * Pricing App #387 first-recs brief (CoS comment 7378862196): the in-body
 * internal links, the Hudson summary and the page-only title/H1 for the French
 * Country slat crib, the French Country collection and Hudson.
 *
 * Every string here is either wording the brief gives, or a sentence copied
 * verbatim from a page that is already live and Brand-approved (/safety, the
 * Hudson product description, the footer's guide link labels). tests/
 * issue-387-first-recs.test.ts reads those pages and fails if a copy drifts.
 * Nothing here is a measurement: no dimensions are on file for either product
 * (variants.json has `dimensions: null`), so no Dimensions block exists.
 */

/** The two product pages the brief names, by slug. */
export const FIRST_RECS_PRODUCT_SLUGS: ReadonlySet<string> = new Set([
  'french-country-crib-slat-style-front',
  'hudson',
]);

export function hasFirstRecsLinks(slug: string | undefined): boolean {
  return slug !== undefined && FIRST_RECS_PRODUCT_SLUGS.has(slug);
}

/**
 * Hudson: the page-only <title> and H1. The feed keeps "Hudson Crib"
 * (TYPED_TITLE_NAMES), because feed titles change with Merchant, after Phil's
 * GO. Wording is the brief's, built from words already in the Hudson
 * description: "Hudson Convertible Crib", "Made in Pennsylvania", "4-in-1".
 */
export const PAGE_H1_NAMES: Readonly<Record<string, string>> = {
  hudson: 'Hudson 4-in-1 Convertible Crib',
};

/** Base-page <title> (before " | Heirloom Cribs & More"). Variant pages use "<H1> in <finish>". */
export const PAGE_BASE_TITLES: Readonly<Record<string, string>> = {
  hudson: 'Hudson 4-in-1 Convertible Crib, Made in Pennsylvania',
};

/** Hudson summary: the existing sentence from its description, verbatim. */
export const HUDSON_SUMMARY =
  'Made in Pennsylvania from solid hardwoods, this 4-in-1 design converts from a crib to a toddler bed or day bed with one conversion kit, and then to a full-size bed.';

export const SUMMARY_BY_SLUG: Readonly<Record<string, string>> = {
  hudson: HUDSON_SUMMARY,
};

/**
 * The attributed safety line: the first two sentences of /safety's Standards
 * section, verbatim. Nothing is added to them, and no rule id or "certified".
 */
export const SAFETY_LINE =
  'Cribs sold in the United States are covered by CPSC and ASTM standards. We resell cribs made by independent builders, and each builder speaks for its own cribs.';

/** Guide links, labelled exactly as the footer labels them. */
export const GUIDE_LINKS: ReadonlyArray<{ label: string; href: string }> = [
  { label: 'How 4-in-1 Conversion Works', href: '/how-conversion-works' },
  { label: 'Finishes & Air Quality', href: '/finishes' },
  { label: 'Care & Finishes', href: '/care' },
  { label: 'Safety', href: '/safety' },
];

/**
 * Per-product auto-links inside the existing description, same mechanism as
 * "Get Personal Assistance": the wording is not changed, only linked.
 * Conversion sentence -> /how-conversion-works; "choosing a finish" -> /finishes.
 */
export const DESCRIPTION_LINKS: Readonly<Record<string, ReadonlyArray<{ re: RegExp; href: string }>>> = {
  'french-country-crib-slat-style-front': [
    {
      re: /The 4-in-1 design converts from a crib to a toddler bed and a full-size \(double\) bed\./g,
      href: '/how-conversion-works',
    },
    { re: /choosing a finish/g, href: '/finishes' },
  ],
  hudson: [
    {
      re: /this 4-in-1 design converts from a crib to a toddler bed or day bed with one conversion kit, and then to a full-size bed/g,
      href: '/how-conversion-works',
    },
    { re: /choosing a finish/g, href: '/finishes' },
  ],
};

export const FEATURED_FRENCH_COUNTRY_CRIB = {
  slug: 'french-country-crib-slat-style-front',
  /** The product's own title, unchanged. */
  label: 'French Country Crib (Slat Style Front)',
  /**
   * Brand edit (HS #187 comment 7379466218): renders as "The slat-style crib is
   * the French Country Crib (Slat Style Front)." - "slat-style" is already in
   * the approved intro; the period follows the link in the collection page.
   */
  lead: 'The slat-style crib is the',
} as const;
