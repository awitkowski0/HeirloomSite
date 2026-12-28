import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

/*
 * Checkout (/checkout and the /checkout/{id}:{qty} deep links) may be fetched by
 * every crawler and AI shopping agent, not only Google's (Phil t3304u, Instinct
 * S2, HPA #666). The checkout pages stay noindex,nofollow. /search and /api stay
 * disallowed for every agent.
 */
export default function robots(): MetadataRoute.Robots {
  // /checkout is open to every crawler and AI shopping agent (Phil t3304u, Instinct S2).
  // /search and /api/ stay disallowed for everyone.
  const shared = { disallow: ['/search', '/api/'] };
  return {
    rules: [
      // Google's product/checkout crawlers, listed explicitly; same rules as everyone.
      { userAgent: 'Googlebot', allow: ['/', '/checkout/'], ...shared },
      { userAgent: 'Storebot-Google', allow: ['/', '/checkout/'], ...shared },
      // Every other crawler and AI shopping agent.
      { userAgent: '*', allow: ['/', '/checkout', '/checkout/'], ...shared },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
