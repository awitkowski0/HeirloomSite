import { STANDALONE_GUIDES } from '@/content/guides/standalone';
import { articleJsonLd } from '@/lib/seo';

/**
 * Pricing App #387 (P0 SEO): Article JSON-LD for the hand-built guide pages
 * under src/app/guides/<slug>. Registry guides already get Article from
 * guideJsonLd() in src/lib/guides.ts; these standalone pages had none.
 *
 * Dates come from STANDALONE_GUIDES (the same dateModified the /guides index
 * and the sitemap use), so the markup, the index and the sitemap agree. URLs
 * are built by absoluteUrl(), i.e. the brand host, never *.vercel.app.
 */
export function standaloneGuideArticleJsonLd(opts: {
  slug: string;
  headline: string;
  description: string;
  image: string;
}): Record<string, unknown> {
  const entry = STANDALONE_GUIDES.find(g => g.slug === opts.slug);
  if (!entry) throw new Error(`No STANDALONE_GUIDES entry for ${opts.slug}`);
  return articleJsonLd({
    headline: opts.headline,
    description: opts.description,
    path: `/guides/${opts.slug}`,
    images: [opts.image],
    datePublished: entry.datePublished ?? entry.dateModified,
    dateModified: entry.dateModified,
  });
}
