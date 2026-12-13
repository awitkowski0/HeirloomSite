/**
 * Pricing App #56 (lever b): internal links between collection pages, crib and
 * conversion-kit product pages, and the live guides.
 *
 * Every href below is a route that exists on dev and answers 200 on the live
 * site; tests/wave3-links-and-collection-faqs.test.ts checks each one against
 * the app directory. Labels are the target page's own H1 or the footer's label.
 * Links are relative, so they stay on the brand host.
 */

export interface SiteLink {
  label: string;
  href: string;
}

export const LINK_HOW_CONVERSION_WORKS: SiteLink = {
  label: 'How 4-in-1 Conversion Works',
  href: '/how-conversion-works',
};
export const LINK_KIT_COMPATIBILITY: SiteLink = {
  label: 'Crib Conversion Kit Compatibility Checks',
  href: '/guides/crib-conversion-kit-compatibility-checks',
};
export const LINK_WORTH_IT: SiteLink = {
  label: 'Are Convertible Cribs Worth It for Your Family?',
  href: '/guides/are-convertible-cribs-worth-it',
};

/** Collection page: the guides and next steps block. */
export const COLLECTION_NEXT_STEP_LINKS: readonly SiteLink[] = [
  LINK_HOW_CONVERSION_WORKS,
  LINK_KIT_COMPATIBILITY,
  LINK_WORTH_IT,
  { label: 'Finishes & Air Quality', href: '/finishes' },
  { label: 'Care & Finishes', href: '/care' },
  { label: 'Safety', href: '/safety' },
  { label: 'Delivery', href: '/shipping' },
  { label: 'Returns, Cancellations & Refunds', href: '/returns' },
  { label: 'All guides', href: '/guides' },
];

/** Crib product page: the guides that answer "will it convert, is it worth it". */
export const CRIB_GUIDE_LINKS: readonly SiteLink[] = [
  LINK_HOW_CONVERSION_WORKS,
  LINK_KIT_COMPATIBILITY,
  LINK_WORTH_IT,
];

/** Conversion-kit product page: the pages that explain kits and compatibility. */
export const KIT_GUIDE_LINKS: readonly SiteLink[] = [
  LINK_HOW_CONVERSION_WORKS,
  LINK_KIT_COMPATIBILITY,
];

export const CRIB_CATEGORIES: ReadonlySet<string> = new Set(['Cribs', 'Mini Cribs']);
export const KIT_CATEGORY = 'Guard Rails & Conversions';

export interface PieceLinkInput {
  slug: string;
  productName: string;
  category: string | null;
}

/**
 * The links for one product page, or [] when the product is neither a crib nor
 * a conversion kit. `collectionPieces` is the browsable range for the product's
 * collection (empty when it has none, as Hudson has none).
 */
export function productRelatedLinks(opts: {
  slug: string;
  category: string | null | undefined;
  collection: { name: string; slug: string } | null;
  collectionPieces: readonly PieceLinkInput[];
  /** Hrefs already linked by another block on the page; left out here. */
  skipHrefs?: ReadonlySet<string>;
}): { heading: string; lines: { label: string; links: SiteLink[] }[] } | null {
  const { slug, category, collection, collectionPieces, skipHrefs } = opts;
  const isCrib = category != null && CRIB_CATEGORIES.has(category);
  const isKit = category === KIT_CATEGORY;
  if (!isCrib && !isKit) return null;

  const keep = (l: SiteLink) => !skipHrefs?.has(l.href);
  const lines: { label: string; links: SiteLink[] }[] = [];

  if (collection) {
    lines.push({
      label: 'Collection',
      links: [{ label: `${collection.name} collection`, href: `/collections/${collection.slug}` }],
    });
    const cribs = collectionPieces
      .filter(p => p.slug !== slug && p.category != null && CRIB_CATEGORIES.has(p.category))
      .map(p => ({ label: p.productName, href: `/product/${p.slug}` }));
    if (cribs.length > 0) {
      lines.push({
        label: isKit ? `Cribs in the ${collection.name} collection` : `More ${collection.name} cribs`,
        links: cribs,
      });
    }
  }

  const guides = (isCrib ? CRIB_GUIDE_LINKS : KIT_GUIDE_LINKS).filter(keep);
  if (guides.length > 0) {
    lines.push({ label: isCrib ? 'Conversion guides' : 'Before you add a kit', links: guides });
  }

  return lines.length > 0 ? { heading: 'Related guides and pages', lines } : null;
}
