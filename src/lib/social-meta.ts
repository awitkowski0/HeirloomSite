import type { Metadata } from 'next';
import { DEFAULT_OG_IMAGE, DEFAULT_OG_IMAGE_URL, SITE_NAME } from '@/lib/seo';

/*
 * Social-share tags for pages that set their own `openGraph` / `twitter`.
 *
 * Next.js replaces the root layout's whole `openGraph` and `twitter` objects
 * when a page defines its own, so a page that sets only `openGraph: { url }`
 * loses the layout's og:image and twitter:image, and its twitter:card falls
 * back to "summary". This helper restores them from the one default image
 * (/og-default.jpg on the brand host, never a *.vercel.app URL).
 *
 * Pricing App PR #540 (Wave 4 AI and social shopping audit), P1 row
 * "Hub, collection and info pages: no og:image".
 */
export function socialMeta(opts: {
  /** Site-relative path; also the og:url. */
  path: string;
  /** Social title. Omit to let Next reuse the page title. */
  title?: string;
  /** Social description. Omit to let Next reuse the page description. */
  description?: string;
}): Pick<Metadata, 'openGraph' | 'twitter'> {
  const { path, title, description } = opts;
  return {
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      locale: 'en_US',
      url: path,
      ...(title ? { title } : {}),
      ...(description ? { description } : {}),
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      ...(title ? { title } : {}),
      ...(description ? { description } : {}),
      images: [DEFAULT_OG_IMAGE_URL],
    },
  };
}
