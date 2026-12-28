import type { NextConfig } from 'next';
import { GONE_ROUTE, SHOPIFY_GONE_PATHS, SHOPIFY_REDIRECTS } from './src/lib/shopify-redirects';

/*
 * The origins PostHog is reached on, for the CSP below.
 *
 * Analytics ingestion goes through a reverse proxy on our own domain
 * (info.heirloomcribsandmore.com), which is the whole point: a request to
 * *.posthog.com is dropped outright by most tracker blockers. The CSP has to
 * name whatever NEXT_PUBLIC_POSTHOG_HOST is set to, or the browser blocks the
 * thing the proxy exists to get through - posthog-js sends every event there
 * and lazy-loads exception-autocapture.js from there at runtime.
 *
 * PostHog's own origins stay in the list. A build with the variable unset -
 * `next dev`, a preview deploy without it - falls back to them in
 * posthog-client.ts, and a CSP that silently stopped covering that case would
 * fail as a console error nobody is watching for.
 */
const POSTHOG_DEFAULT_ORIGINS = [
  'https://us.i.posthog.com',
  'https://us-assets.i.posthog.com',
];
const posthogOrigins = [
  ...new Set([process.env.NEXT_PUBLIC_POSTHOG_HOST, ...POSTHOG_DEFAULT_ORIGINS].filter(Boolean)),
].join(' ');

/*
 * The origins the Meta Pixel is reached on.
 *
 * connect.facebook.net serves fbevents.js and the runtime config it fetches
 * once loaded, so it needs BOTH script-src and connect-src - a script-src entry
 * alone loads the pixel and then blocks its own configuration request.
 * www.facebook.com is the ingestion endpoint: the /tr/ beacon is covered by
 * img-src's blanket `https:`, but current fbevents.js prefers fetch and
 * sendBeacon, which are connect-src.
 *
 * Named unconditionally rather than gated on NEXT_PUBLIC_META_PIXEL_ID. The
 * variable is deliberately unset outside production (see .env.example), and a
 * CSP that only permits the pixel in the one environment where it runs is a
 * policy nobody can test before it ships.
 */
/*
 * Crisp live chat (src/lib/live-chat.ts). Only ever loaded after a visitor
 * presses "Chat with us", and only when NEXT_PUBLIC_CRISP_WEBSITE_ID is set,
 * but named unconditionally for the same reason as Meta below: a policy that
 * only permits it where it runs cannot be tested before it ships. l.js pulls
 * its own stylesheet, fonts, images and media from client.crisp.chat, talks
 * to the relay over websockets, and frames game.crisp.chat for its
 * mini-games, so it needs an entry in nearly every directive.
 */
const CRISP_SCRIPT_ORIGINS = 'https://client.crisp.chat https://settings.crisp.chat';
const CRISP_CONNECT_ORIGINS =
  'https://client.crisp.chat https://storage.crisp.chat wss://client.relay.crisp.chat wss://stream.relay.crisp.chat';

const META_SCRIPT_ORIGIN = 'https://connect.facebook.net';
const META_CONNECT_ORIGINS = 'https://www.facebook.com https://connect.facebook.net';

/*
 * The origins Google Analytics 4 (gtag.js) is reached on.
 *
 * www.googletagmanager.com serves gtag.js, so it needs script-src (the Google
 * Analytics hosts are named there too, as the #384 spec asks);
 * www.google-analytics.com is the collect endpoint and region1.google-analytics.com
 * is the regional one Google routes some properties to, so both need
 * connect-src. All three are also named in img-src: gtag falls back to an image
 * beacon when fetch is unavailable. (img-src already allows https:, so that
 * entry documents intent rather than widening anything.)
 *
 * Named unconditionally rather than gated on NEXT_PUBLIC_GA_MEASUREMENT_ID, for
 * the same reason as the Meta origins above: the variable is unset outside
 * production, and a policy that only permits the tag where it runs cannot be
 * tested before it ships.
 */
const GA_SCRIPT_ORIGIN = 'https://www.googletagmanager.com';
const GA_COLLECT_ORIGINS =
  'https://www.google-analytics.com https://region1.google-analytics.com';

// HeyCatch sends events to this host and loads a helper script from it, so it
// needs both script-src and connect-src.
const HEYCATCH_ORIGIN = 'https://in.heycatch.ai';

// Soro's embedded blog on /blog: the widget script is served from this host,
// and it fetches the articles and posts a page sighting back to it, so it needs
// both script-src and connect-src. Article images are covered by img-src https:.
const SORO_ORIGIN = 'https://app.trysoro.com';

const nextConfig: NextConfig = {
  reactStrictMode: true,

  // Belt-and-braces: lib/content.ts reads these at build time, but if a route
  // ever becomes dynamic, the JSON must be traced into the lambda bundle.
  outputFileTracingIncludes: {
    '/api/**/*': ['./public/data/*.json'],
    '/feed.xml': ['./public/data/*.json'],
  },

  images: {
    formats: ['image/avif', 'image/webp'],
    // Trimmed from 8 defaults to 4 to hold down Vercel transformation count
    // (531 source images x sizes x formats).
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [96, 256],
    qualities: [70, 75],
  },

  async redirects() {
    return [
      /*
       * On the PRODUCTION deployment only, everything served on a *.vercel.app
       * host goes to the brand domain.
       *
       * src/lib/seo.ts already refuses to put a deployment host in a canonical
       * tag, og:url, robots.txt or the sitemap - but that only stops us from
       * ADVERTISING the wrong origin. heirloom-site-zeta.vercel.app still
       * answers 200 on every URL, so a crawler that reached it from anywhere
       * else keeps fetching it and Search Console can still treat it as a
       * separate site. This is the half that makes the host stop serving
       * indexable content.
       *
       * Gated on VERCEL_ENV, and that gate is the whole point: the rule matches
       * by host pattern, so on a preview it would match the preview's OWN host
       * and bounce every preview URL to production - making the deployments
       * that most need testing unreachable. redirects() runs at build time, so
       * the preview build simply never emits the rule.
       *
       * A `has` host rule rather than middleware: middleware would opt every
       * route out of static prerendering, which is the one thing this site
       * cannot trade away.
       *
       * PERMANENT (308): Phil approved making this permanent so Google treats
       * the deployment hosts as moved to the brand domain and consolidates
       * indexing there, rather than re-crawling the *.vercel.app host as a live
       * alternate. The redirect still only exists on the production build, so a
       * preview host never bounces itself (see the VERCEL_ENV gate above).
       *
       * Known risk we accept: a 308 is cached by the browser that sees it, so if
       * the brand domain were ever detached from this project, clients that had
       * already hit a *.vercel.app URL would keep being sent to a domain this
       * project no longer serves, and that cache cannot be forced to clear. That
       * is the reason this was a 307 before; it is acceptable now because the
       * brand domain is the permanent home of this project.
       */
      ...(process.env.VERCEL_ENV === 'production'
        ? [
            {
              source: '/:path*',
              has: [{ type: 'host' as const, value: '.*\\.vercel\\.app' }],
              destination: 'https://heirloomcribsandmore.com/:path*',
              permanent: true,
            },
            /*
             * www -> apex. The canonical tags already name the apex, but
             * www.heirloomcribsandmore.com answered 200 on every URL (checked
             * Oct 28), so it was a second indexable copy of the site. Same
             * production-only gate as above. Exact host match (dots escaped),
             * so it can never match the apex itself (no loop), a preview
             * host, or localhost. If the www -> apex redirect is later set in
             * the Vercel domain settings instead, Vercel answers before this
             * rule runs and it simply stops being reached.
             */
            {
              source: '/:path*',
              has: [{ type: 'host' as const, value: 'www\\.heirloomcribsandmore\\.com' }],
              destination: 'https://heirloomcribsandmore.com/:path*',
              permanent: true,
            },
          ]
        : []),
      /*
       * CoS ask-gdcjbk (Phil t3254u): the standalone Mini Newport Twin Bed
       * Conversion page is removed. Its old URL answers 301 to the Mini
       * Newport crib page, where the kit stays an option row.
       */
      {
        source: '/product/mini-newport-twin-bed-conversion',
        destination: '/product/mini-newport-with-mattress',
        statusCode: 301,
      },
      {
        source: '/product/mini-newport-twin-bed-conversion/:variant*',
        destination: '/product/mini-newport-with-mattress',
        statusCode: 301,
      },
      // HeyCatch short links: /a-/z and /0-/9 are reserved for campaign URLs.
      {
        source: '/:l([a-z0-9])',
        destination: '/?utm_source=heycatch&utm_campaign=:l',
        statusCode: 302,
      },
      {
        /*
         * /gallery is retired: it showed six of the sixteen cribs - the ones
         * the supplier feed encoded as wood variants - under a nav label that
         * also named /products. Its finish browser now lives on the cribs
         * category page, showing all of them. Permanent, because the URL was
         * in the sitemap.
         */
        source: '/gallery',
        destination: '/products/cribs',
        permanent: true,
      },
      {
        /*
         * Pricing App #387 (P0 SEO): /products/all-cribs duplicated the crib
         * hub. One canonical hub, /products/cribs; permanent 308 so Google
         * consolidates. Not gated on VERCEL_ENV, so the preview proves it.
         */
        source: '/products/all-cribs',
        destination: '/products/cribs',
        permanent: true,
      },
      {
        /*
         * Pricing App #38 Q1: /about 404s on live; the about page lives at
         * /about-heirloom. Permanent 308 so Google consolidates to the
         * destination. Not gated on VERCEL_ENV: the preview must serve this
         * redirect for proof. /about is omitted from the sitemap.
         */
        source: '/about',
        destination: '/about-heirloom',
        permanent: true,
      },
      /*
       * The flat category list became a two-level taxonomy, so eight category
       * slugs no longer resolve. Permanent, because they were in the sitemap.
       *
       * Accessories and Guard Rails & Conversions have no destination: they are
       * unlisted now (see src/lib/taxonomy.ts) and land on the full grid rather
       * than a category that no longer exists. The products themselves keep
       * their own URLs.
       */
      ...[
        ['dressers', 'dressers-changing-tables'],
        ['changing-tables', 'dressers-changing-tables'],
        ['nightstands', 'nightstands-storage'],
        ['chests', 'nightstands-storage'],
      ].map(([from, to]) => ({
        source: `/products/${from}`,
        destination: `/products/${to}`,
        permanent: true,
      })),
      ...['accessories', 'guard-rails-and-conversions'].map(from => ({
        source: `/products/${from}`,
        destination: '/products',
        permanent: true,
      })),
      /*
       * The rugs and the lamp are withdrawn (`hidden` in their product.json),
       * which empties Decor, and Bedding was never stocked - so getTaxonomy()
       * prunes those nodes and Nursery with them, and four slugs that resolved
       * yesterday now 404. /products/area-rugs and /products/lamps redirected
       * here too, so without this they redirect into a dead page.
       *
       * TEMPORARY, unlike every redirect above: these categories return by
       * themselves the moment a product declares one of them, with no change to
       * taxonomy.ts. A 308 would be cached by every browser that saw it and
       * would keep sending people to /products long after the stock is back.
       */
      ...['nursery', 'decor', 'bedding', 'area-rugs', 'lamps'].map(from => ({
        source: `/products/${from}`,
        destination: '/products',
        permanent: false,
      })),
      // The old SPA used /products?search=q; search now has its own route.
      {
        source: '/products',
        has: [{ type: 'query', key: 'search', value: '(?<q>.*)' }],
        destination: '/search?q=:q',
        permanent: false,
      },
      /*
       * Redirects for URLs left behind by the retired Shopify storefront
       * (old /products/<handle>, /pages/*, /policies/*, /collections/all etc.).
       * Kept in src/lib/shopify-redirects.ts as plain data so the table can be
       * unit-tested; see that file for the status rationale (every one is a 308) and the
       * URLs deliberately left as 404.
       */
      ...SHOPIFY_REDIRECTS,
    ];
  },

  async rewrites() {
    return {
      /*
       * Old-store URLs for withdrawn products answer 410 Gone (redirects()
       * cannot), via the static route handler at src/app/gone/route.ts.
       * beforeFiles so the /products/[category] dynamic route never sees them.
       */
      beforeFiles: SHOPIFY_GONE_PATHS.map(source => ({ source, destination: GONE_ROUTE })),
      afterFiles: [],
      fallback: [],
    };
  },

  async headers() {
    /*
     * The site had no security headers of any kind: no CSP, no HSTS, no
     * nosniff, no Referrer-Policy, no framing rule. That matters most on
     * /checkout, which loads PostHog, Google Fonts, babylist.com's add.js and
     * Turnstile together - and the shipping form (name, street address, email)
     * is ordinary DOM that any of those scripts can read. No card is collected
     * anywhere on this site: payment happens later, on Stripe's hosted invoice
     * page, on Stripe's own domain.
     *
     * The CSP ships REPORT-ONLY first. Enforcing a wrong policy breaks
     * checkout for everyone, and the only honest way to know it is right is to
     * watch a real browser load every page with it on. Flip the header name to
     * 'Content-Security-Policy' once the console is clean - the value does not
     * change.
     */
    const csp = [
      "default-src 'self'",
      // 'unsafe-inline' is required by the JSON-LD blocks and Next's inline
      // bootstrap. A nonce would need middleware, which would opt every route
      // out of static prerendering - the one thing this site cannot trade away.
      `script-src 'self' 'unsafe-inline' https://babylist.com ${posthogOrigins} https://challenges.cloudflare.com ${META_SCRIPT_ORIGIN} ${GA_SCRIPT_ORIGIN} ${GA_COLLECT_ORIGINS} ${HEYCATCH_ORIGIN} ${CRISP_SCRIPT_ORIGINS} ${SORO_ORIGIN}`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://client.crisp.chat",
      "font-src 'self' https://fonts.gstatic.com https://client.crisp.chat data:",
      `img-src 'self' data: blob: https: ${GA_SCRIPT_ORIGIN} ${GA_COLLECT_ORIGINS}`,
      // No api.stripe.com: the browser never talks to Stripe. The server does,
      // from /api/quotes, which a page CSP has no say over.
      // api.radar.io is the checkout address lookup - a plain fetch with a
      // publishable key, so it needs connect-src and no script-src entry.
      //
      // Session recording needs nothing beyond the PostHog origins already
      // here: the recorder is a script fetched from the assets host and the
      // snapshots POST to /s/ on the same host, so script-src and connect-src
      // above cover it. ONE exception, which matters when this policy is
      // finally enforced: canvas recording spins up a Web Worker from a
      // blob: URL, and `worker-src` falls back to `default-src 'self'`, so it
      // would be blocked. It is off in the PostHog project settings and the
      // SDK never reaches that path - but turning it on there is a dashboard
      // click with no diff, and the replays would break silently. Add
      // `worker-src blob:` at the same time, not afterwards.
      `connect-src 'self' ${posthogOrigins} https://api.radar.io ${META_CONNECT_ORIGINS} ${GA_SCRIPT_ORIGIN} ${GA_COLLECT_ORIGINS} ${HEYCATCH_ORIGIN} ${CRISP_CONNECT_ORIGINS} ${SORO_ORIGIN}`,
      // Stripe.js is gone with the card form: nothing embeds a Stripe iframe
      // any more, and payment happens on Stripe's own hosted invoice page.
      "frame-src https://challenges.cloudflare.com https://game.crisp.chat",
      "media-src 'self' https://client.crisp.chat",
      "form-action 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      // Nothing here should ever be framed by anyone.
      "frame-ancestors 'none'",
      'upgrade-insecure-requests',
    ].join('; ');

    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy-Report-Only', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'Permissions-Policy',
            // Nothing on this site requests any of these. The payment feature
            // went with Stripe.js - no page here opens a payment sheet.
            value: 'camera=(), microphone=(), geolocation=(), payment=()',
          },
        ],
      },
      {
        // Product images are content-addressed by directory and never mutate
        // in place; build-data.mjs rewrites paths when they change.
        source: '/data/products/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
};

export default nextConfig;
