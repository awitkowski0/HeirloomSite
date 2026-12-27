/**
 * Pricing App #387 (P0 SEO): a real, deterministic <lastmod> for every URL in
 * sitemap.xml. GENERATED from git history, not stamped at build time (see the
 * comment in src/app/sitemap.ts): each date is the last commit that touched
 * the page's own source (the route file, its builder or collection copy, or
 * the product's public/data/products/<name>/ folder). Pages this PR rewrites
 * carry 2026-12-13. Standalone guides use their STANDALONE_GUIDES dateModified.
 *
 * A URL missing here (a product added later) falls back to
 * SITEMAP_LASTMOD_FALLBACK, a fixed date, so a deploy never restamps the site.
 * Regenerate when a page's content changes.
 */

export const SITEMAP_LASTMOD_FALLBACK = '2026-12-13T13:30:00-05:00';

export const SITEMAP_LASTMOD: Readonly<Record<string, string>> = {
  '/': '2026-12-13T10:10:20-05:00',
  '/products': '2026-12-13T10:10:20-05:00',
  '/collections': '2026-12-13T10:10:20-05:00',
  '/safety': '2026-12-13T00:25:42-05:00',
  '/care': '2026-12-13T00:25:42-05:00',
  '/shipping': '2026-12-13T00:25:42-05:00',
  '/returns': '2026-12-13T00:25:42-05:00',
  '/terms': '2026-12-13T00:25:42-05:00',
  '/faq': '2026-12-13T00:25:42-05:00',
  '/how-conversion-works': '2026-12-13T00:25:42-05:00',
  '/why-hardwood': '2026-12-13T00:25:42-05:00',
  '/finishes': '2026-12-13T00:25:42-05:00',
  '/timeline': '2026-12-13T00:25:42-05:00',
  '/safe-sleep': '2026-12-13T00:25:42-05:00',
  '/guides/how-to-clean-a-wooden-crib': '2026-11-23T07:55:41-05:00',
  '/guides/are-convertible-cribs-worth-it': '2026-12-07T07:32:00-05:00',
  '/guides/crib-conversion-kit-compatibility-checks': '2026-12-10T07:00:00-05:00',
  '/guides/made-in-usa-cribs': '2026-12-21T12:00:00-05:00',
  '/guides/when-to-lower-a-crib-mattress': '2026-12-27T08:39:00-05:00',
  '/contact': '2026-12-13T00:25:42-05:00',
  '/about-heirloom': '2026-12-13T00:25:42-05:00',
  '/builders': '2026-12-13T04:48:13-05:00',
  '/pick': '2026-12-13T04:48:13-05:00',
  '/builders/old-town-oak': '2026-12-13T04:48:13-05:00',
  '/builders/old-town-oak/addison': '2026-12-13T04:48:13-05:00',
  '/builders/old-town-oak/french-country': '2026-12-13T04:48:13-05:00',
  '/builders/old-town-oak/mackenzie': '2026-12-13T04:48:13-05:00',
  '/builders/old-town-oak/newport': '2026-12-13T04:48:13-05:00',
  '/builders/old-town-oak/west-lake': '2026-12-13T04:48:13-05:00',
  '/builders/fishers-quality-products': '2026-12-13T13:30:00-05:00',
  '/builders/fishers-quality-products/cribs': '2026-12-13T04:48:13-05:00',
  '/builders/fishers-quality-products/changing-tables': '2026-12-13T04:48:13-05:00',
  '/builders/fishers-quality-products/nightstands': '2026-12-13T04:48:13-05:00',
  '/builders/kids-comfort': '2026-12-13T04:48:13-05:00',
  '/woods-and-finishes': '2026-12-13T00:25:42-05:00',
  '/privacy': '2026-12-13T00:25:42-05:00',
  '/products/cribs': '2026-12-13T13:30:00-05:00',
  '/products/mini-cribs': '2026-12-13T04:48:13-05:00',
  '/products/dressers-changing-tables': '2026-12-13T04:48:13-05:00',
  '/products/nightstands-storage': '2026-12-13T04:48:13-05:00',
  '/collections/french-country': '2026-12-13T02:16:58-05:00',
  '/collections/addison': '2026-12-13T02:16:58-05:00',
  '/collections/mackenzie': '2026-12-13T02:16:58-05:00',
  '/collections/west-lake': '2026-12-13T02:16:58-05:00',
  '/collections/newport': '2026-12-13T02:16:58-05:00',
  '/product/addison-3-drawer-nightstand': '2026-11-23T08:51:57-05:00',
  '/product/addison-6-drawer-dresser': '2026-11-14T19:51:25-05:00',
  '/product/addison-7-drawer-dresser': '2026-11-14T19:51:25-05:00',
  '/product/addison-chest-dresser': '2026-11-14T19:51:25-05:00',
  '/product/addison-crib': '2026-12-13T13:30:00-05:00',
  '/product/addison-crib-with-raised-panel-headboard': '2026-12-13T13:30:00-05:00',
  '/product/arched-top': '2026-12-13T13:30:00-05:00',
  '/product/bloomington': '2026-12-13T13:30:00-05:00',
  '/product/changing-table-6-drawer': '2026-11-14T19:51:25-05:00',
  '/product/darlington': '2026-12-13T13:30:00-05:00',
  '/product/french-country-3-drawer-dresser-with-door': '2026-11-02T07:49:30-05:00',
  '/product/french-country-3-drawer-dresser-with-door-and-changing-table': '2026-11-02T07:49:30-05:00',
  '/product/french-country-3-drawer-nightstand': '2026-11-23T19:45:23-05:00',
  '/product/french-country-4-drawer-dresser': '2026-11-23T19:45:23-05:00',
  '/product/french-country-4-drawer-dresser-with-changing-table': '2026-11-23T19:45:23-05:00',
  '/product/french-country-6-drawer-dresser': '2026-11-23T19:45:23-05:00',
  '/product/french-country-6-drawer-dresser-with-changing-table': '2026-11-23T08:51:57-05:00',
  '/product/french-country-6-drawer-dresser-with-hutch-top': '2026-10-20T22:33:32-04:00',
  '/product/french-country-7-drawer-dresser-with-changing-table': '2026-11-23T08:51:57-05:00',
  '/product/french-country-7-drawer-dresser-with-top-mirror': '2026-11-23T19:45:23-05:00',
  '/product/french-country-chest': '2026-11-23T19:45:23-05:00',
  '/product/french-country-crib-panel-style-front': '2026-12-13T13:30:00-05:00',
  '/product/french-country-crib-slat-style-front': '2026-12-13T13:30:00-05:00',
  '/product/hudson': '2026-12-13T13:30:00-05:00',
  '/product/mackenzie-6-drawer-dresser': '2026-11-14T19:51:25-05:00',
  '/product/mackenzie-7-drawer-dresser': '2026-11-14T19:51:25-05:00',
  '/product/mackenzie-chest': '2026-11-14T10:39:13-05:00',
  '/product/mackenzie-crib-panel-back': '2026-12-13T13:30:00-05:00',
  '/product/mackenzie-crib-slat-back': '2026-12-13T13:30:00-05:00',
  '/product/mackenzie-nightstand': '2026-11-14T10:39:13-05:00',
  '/product/mini-newport-with-mattress': '2026-12-13T13:30:00-05:00',
  '/product/mission': '2026-12-13T13:30:00-05:00',
  '/product/moyerton': '2026-12-13T13:30:00-05:00',
  '/product/newport-4-drawer-chest': '2026-11-14T19:51:25-05:00',
  '/product/newport-7-drawer-dresser': '2026-11-14T19:51:25-05:00',
  '/product/newport-crib': '2026-12-13T13:30:00-05:00',
  '/product/newport-nightstand': '2026-11-23T08:51:57-05:00',
  '/product/nightstand-2-drawer': '2026-11-23T08:51:57-05:00',
  '/product/princeton': '2026-12-13T13:30:00-05:00',
  '/product/west-lake-3-drawer-nightstand': '2026-11-14T10:39:13-05:00',
  '/product/west-lake-4-drawer-dresser': '2026-11-02T06:34:53-05:00',
  '/product/west-lake-6-drawer-dresser': '2026-11-14T19:51:25-05:00',
  '/product/west-lake-7-drawer-dresser': '2026-11-14T19:51:25-05:00',
  '/product/west-lake-chest': '2026-11-14T10:39:13-05:00',
  '/product/west-lake-crib': '2026-12-13T13:30:00-05:00',
};

/** lastmod for a site path (no host). */
export function sitemapLastModified(path: string): string {
  return SITEMAP_LASTMOD[path] ?? SITEMAP_LASTMOD_FALLBACK;
}
