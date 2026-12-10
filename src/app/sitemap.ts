import type { MetadataRoute } from 'next';
import { getBrowsableProducts, getTaxonomyNodes } from '@/lib/content';
import { getCollections } from '@/lib/collections';
import { SITE_URL } from '@/lib/seo';
import { BUILDERS } from '@/lib/builders';
import { storeSections } from '@/lib/builder-stores';
import { getAllGuides } from '@/lib/soro/guides';
import { guideSitemapEntries } from '@/lib/guides';

/**
 * Every indexable URL. Deliberately excludes /checkout and /search, which are
 * noindex, and the unlisted conversion kits, which are not browsable - see
 * src/lib/taxonomy.ts.
 *
 * No `lastModified` anywhere, deliberately. Nothing in this repo records when a
 * page's content actually changed: the entries used `new Date()`, so every
 * deploy restamped every URL as modified that instant. Google discounts a
 * lastmod it can see is unreliable, for the whole site - which is worse than
 * omitting it, since the field is optional in the sitemap protocol. To get the
 * signal back, stamp a real per-item date in scripts/build-data.mjs (source
 * file mtime) and read it here; do not reintroduce a build timestamp.
 */
export const revalidate = 600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/products`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${SITE_URL}/collections`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/safety`, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/care`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/shipping`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/returns`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/terms`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/faq`, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/how-conversion-works`, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/why-hardwood`, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/finishes`, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/timeline`, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/safe-sleep`, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/guides/how-to-clean-a-wooden-crib`, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/guides/are-convertible-cribs-worth-it`, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/guides/crib-conversion-kit-compatibility-checks`, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/contact`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITE_URL}/about-heirloom`, changeFrequency: 'yearly', priority: 0.5 },
    { url: `${SITE_URL}/builders`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${SITE_URL}/pick`, changeFrequency: 'monthly', priority: 0.4 },
    ...BUILDERS.flatMap(b => [
      { url: `${SITE_URL}${b.href}`, changeFrequency: 'yearly' as const, priority: 0.4 },
      // Each store shelf (a collection or piece type), from the catalogue.
      ...storeSections(b).map(s => ({
        url: `${SITE_URL}${b.href}/${s.slug}`,
        changeFrequency: 'monthly' as const,
        priority: 0.5,
      })),
    ]),
    { url: `${SITE_URL}/woods-and-finishes`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITE_URL}/privacy`, changeFrequency: 'yearly', priority: 0.3 },
  ];

  /*
   * Every live taxonomy node, parents and sub-menus alike. Nodes the shop has
   * not stocked are pruned before they get here, so an unstocked category is
   * never submitted as a thin or empty page.
   */
  const categoryRoutes: MetadataRoute.Sitemap = getTaxonomyNodes().map(n => ({
    url: `${SITE_URL}/products/${n.slug}`,
    // A sub-menu sits one step below its parent, as it does in the nav.
    priority: n.children ? 0.7 : 0.6,
    changeFrequency: 'weekly',
  }));

  /*
   * Base product URLs only. Variant finish pages stay HTTP 200 and crawlable
   * (Merchant Center <g:link> landing pages) but they set rel=canonical at
   * the base product, so the sitemap lists the preferred Search URL (Pricing
   * App #55, Merchant Conditional GO 7118897871).
   */
  const productRoutes: MetadataRoute.Sitemap = getBrowsableProducts().map(p => ({
    url: `${SITE_URL}/product/${p.slug}`,
    changeFrequency: 'monthly' as const,
    priority: 0.8,
  }));

  const collectionRoutes: MetadataRoute.Sitemap = getCollections().map(c => ({
    url: `${SITE_URL}/collections/${c.slug}`,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  /*
   * Guides: nothing while the registry is empty, otherwise /guides plus one
   * entry per article, each with its own dateModified as lastModified.
   */
  // Standalone repo guides (e.g. /guides/how-to-clean-a-wooden-crib) already
  // sit in staticRoutes. Keep the first entry and drop the duplicate.
  const seen = new Set(staticRoutes.map(e => e.url));
  const guideRoutes = guideSitemapEntries(await getAllGuides()).filter(e => {
    if (seen.has(e.url)) return false;
    seen.add(e.url);
    return true;
  });

  return [...staticRoutes, ...categoryRoutes, ...collectionRoutes, ...productRoutes, ...guideRoutes];
}
