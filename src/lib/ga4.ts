'use client';

import { consentStatus, subscribeConsent } from './consent';

/**
 * Google Analytics 4 (gtag.js), loaded lazily and only with consent.
 *
 * Same rule as the Meta Pixel in src/lib/meta-pixel.ts, for the same reason:
 * this is NOT a <Script> in layout.tsx. The layout renders before consent is
 * known, so an `afterInteractive` script would fetch gtag.js and set _ga
 * cookies for a visitor who is still looking at the banner. Before the visitor
 * accepts, and after they decline, nothing in this file makes a request to
 * googletagmanager.com or google-analytics.com - the script tag does not exist
 * until loadGa4() runs, and loadGa4() only runs from the consent subscription
 * at the bottom of this file once status is `granted`.
 *
 * The gate is src/lib/consent.ts and nothing else. That means GA4 follows the
 * same geo-gated opt-in as PostHog and the pixel: asked first in the EU/EEA,
 * UK, Switzerland, Canada and California, on by default elsewhere with the
 * "Cookie settings" footer link to turn it off.
 *
 * Everything here is a no-op when NEXT_PUBLIC_GA_MEASUREMENT_ID is unset
 * (local development and preview by default, see .env.example), so no tag is
 * ever created without an ID.
 */

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    [key: `ga-disable-${string}`]: boolean | undefined;
  }
}

const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || undefined;
const SCRIPT_SRC = 'https://www.googletagmanager.com/gtag/js';

// Analytics only. Google signals and ad personalisation stay off: the consent
// banner and /privacy describe advertising for the Meta Pixel alone, and
// turning either of these on would widen what Google does with the data.
const CONSENT_GRANTED = {
  analytics_storage: 'granted',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
} as const;

const CONSENT_DENIED = {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
} as const;

/** True once the tag has been injected in this page view. */
let injected = false;

function currentPage(): { page_location: string; page_path: string; page_title: string } {
  return {
    page_location: window.location.href,
    page_path: window.location.pathname + window.location.search,
    page_title: document.title,
  };
}

/**
 * Load GA4. Idempotent, and called from exactly one place: the consent
 * subscription at the bottom of this file.
 */
export function loadGa4(): void {
  if (typeof window === 'undefined' || !GA_ID) return;
  if (consentStatus() !== 'granted') return;

  if (!injected) {
    injected = true;
    window.dataLayer = window.dataLayer ?? [];
    // gtag.js reads `arguments` objects off dataLayer, not arrays, so this has
    // to be a real function that pushes `arguments`.
    window.gtag =
      window.gtag ??
      function gtag() {
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer!.push(arguments);
      };

    window[`ga-disable-${GA_ID}`] = false;
    window.gtag('consent', 'default', CONSENT_GRANTED);
    window.gtag('js', new Date());
    // send_page_view is off: App Router navigates client-side, so every page
    // view, the first included, is sent by hand through ga4PageView().
    window.gtag('config', GA_ID, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });

    const script = document.createElement('script');
    script.async = true;
    script.src = `${SCRIPT_SRC}?id=${encodeURIComponent(GA_ID)}`;
    document.head.appendChild(script);

    window.gtag('event', 'page_view', currentPage());
    return;
  }

  // Already injected: this is a re-grant after a withdrawal, so the library is
  // present but was told to stop. Turn it back on rather than re-injecting.
  window[`ga-disable-${GA_ID}`] = false;
  window.gtag?.('consent', 'update', CONSENT_GRANTED);
  window.gtag?.('event', 'page_view', currentPage());
}

/**
 * Report a client-side route change. A no-op without an ID, without consent,
 * or before the tag has loaded. The FIRST page view belongs to loadGa4(), so
 * the caller skips its own first run (see PostHogPageView in providers.tsx).
 */
export function ga4PageView(): void {
  if (typeof window === 'undefined' || !GA_ID) return;
  if (consentStatus() !== 'granted') return;
  if (!window.gtag) return;
  window.gtag('event', 'page_view', currentPage());
}

/**
 * Withdrawal. Called from the consent banner alongside withdrawPostHog() and
 * withdrawMetaPixel(), BEFORE denyConsent() flips the status.
 *
 * `ga-disable-<ID>` is Google's documented opt-out switch and stops any further
 * hit being sent; the consent update tells the library it has no storage
 * permission; and the cookies already on the device are expired by hand, since
 * neither of those removes them. _ga is the browser id and _ga_<ID> the session
 * state; _gid is legacy but cheap to clear.
 */
export function withdrawGa4(): void {
  if (typeof window === 'undefined' || !GA_ID) return;
  try {
    window[`ga-disable-${GA_ID}`] = true;
    window.gtag?.('consent', 'update', CONSENT_DENIED);

    const { hostname } = window.location;
    const domains = [hostname, `.${hostname}`, `.${hostname.split('.').slice(-2).join('.')}`];
    const suffix = GA_ID.replace(/^G-/, '');
    for (const name of ['_ga', '_gid', `_ga_${suffix}`]) {
      for (const domain of new Set(domains)) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${domain}`;
      }
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    }
  } catch {
    // Never let this break the banner's click handler - the UI would be left
    // claiming tracking is still on when the decision has already been stored.
  }
}

/*
 * Subscribed at module scope, mirroring src/lib/meta-pixel.ts. src/app/
 * providers.tsx imports this module, so the subscription is always registered.
 */
if (typeof window !== 'undefined') subscribeConsent(loadGa4);
