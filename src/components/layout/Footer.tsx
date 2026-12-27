import Link from 'next/link';
import CookieSettingsLink from '@/components/consent/CookieSettingsLink';
import { hasGuides } from '@/content/guides';
import {
  DELIVERY_AREA_CONTACT_HREF,
  DELIVERY_AREA_CONTACT_TEXT,
  FACEBOOK_URL,
  FOOTER_FAMILY_OWNED_LINE,
  INSTAGRAM_URL,
  PUBLISHED_EMAIL,
  PUBLISHED_PHONE,
  PUBLISHED_PHONE_TEL,
  WAREHOUSE_FOOTER_LINE,
} from '@/lib/published-contact';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            {/* v4 (Phil t2998u): the full logo at every width (the header keeps BrandLogo). */}
            <Link href="/" className="footer-brand" aria-label="Heirloom Cribs & More, home">
              {/* eslint-disable-next-line @next/next/no-img-element -- static brand PNG, sized by CSS. */}
              <img src="/brand/logo-wide.png" alt="" width={562} height={128} />
            </Link>
            <p className="body-md text-on-surface-variant footer-tagline">
              Solid hardwood nursery furniture, made to order and made to be handed down.
            </p>
            <p className="body-md text-on-surface-variant footer-tagline">{FOOTER_FAMILY_OWNED_LINE}</p>
            <p className="body-md text-on-surface-variant footer-contact">
              <a href={`tel:${PUBLISHED_PHONE_TEL}`}>{PUBLISHED_PHONE}</a>
              {' · '}
              <a href={`mailto:${PUBLISHED_EMAIL}`}>{PUBLISHED_EMAIL}</a>
            </p>
            <p className="text-on-surface-variant footer-contact footer-warehouse">
              {WAREHOUSE_FOOTER_LINE.split(DELIVERY_AREA_CONTACT_TEXT)[0]}
              <Link href={DELIVERY_AREA_CONTACT_HREF}>{DELIVERY_AREA_CONTACT_TEXT}</Link>
              {WAREHOUSE_FOOTER_LINE.split(DELIVERY_AREA_CONTACT_TEXT)[1]}
            </p>
            {INSTAGRAM_URL || FACEBOOK_URL ? (
              <>
              <p className="label-caps text-primary footer-heading footer-social-label" id="footer-follow-label">Follow us</p>
              <p
                className="body-md text-on-surface-variant footer-social"
                role="list"
                aria-labelledby="footer-follow-label"
                style={{ display: 'flex', alignItems: 'center', gap: '16px', margin: '-6px 0 0 -6px' }}
              >
                {INSTAGRAM_URL ? (
                  <a
                    href={INSTAGRAM_URL}
                    rel="me noopener noreferrer"
                    target="_blank"
                    role="listitem"
                    aria-label="Instagram"
                    style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px' }}
                  >
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <rect x="3" y="3" width="18" height="18" rx="5" />
                      <circle cx="12" cy="12" r="4" />
                      <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
                    </svg>
                  </a>
                ) : null}
                {FACEBOOK_URL ? (
                  <a
                    href={FACEBOOK_URL}
                    rel="me noopener noreferrer"
                    target="_blank"
                    role="listitem"
                    aria-label="Facebook"
                    style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px' }}
                  >
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3z" />
                    </svg>
                  </a>
                ) : null}
              </p>
              </>
            ) : null}
          </div>
          <div>
            <h2 className="label-caps text-primary footer-heading">Shop</h2>
            <ul className="footer-links">
              <li>
                <Link href="/products">All Products</Link>
              </li>
              <li>
                <Link href="/products/cribs">Cribs</Link>
              </li>
              <li>
                <Link href="/products/dressers-changing-tables">Changing tables</Link>
              </li>
              <li>
                <Link href="/products/nightstands-storage">Night stands</Link>
              </li>
            </ul>
          </div>
          {/*
            The owner's guides. These pages are in the sitemap, so without a
            link from the shared chrome they would be submitted to Google with
            no internal link pointing at them from anywhere on the site - which
            is how a page gets crawled once and then treated as an orphan.
          */}
          <div>
            <h2 className="label-caps text-primary footer-heading">Guides</h2>
            <ul className="footer-links">
              <li>
                <Link href="/faq">FAQ</Link>
              </li>
              <li>
                <Link href="/how-conversion-works">How 4-in-1 Conversion Works</Link>
              </li>
              <li>
                <Link href="/why-hardwood">Why Solid Hardwood</Link>
              </li>
              <li>
                <Link href="/finishes">Finishes &amp; Air Quality</Link>
              </li>
              <li>
                <Link href="/safe-sleep">Safe Sleep</Link>
              </li>
              <li>
                <Link href="/timeline">Timeline</Link>
              </li>
              <li>
                <Link href="/guides/how-to-clean-a-wooden-crib">How to Clean a Wooden Crib</Link>
              </li>
              <li>
                <Link href="/guides/are-convertible-cribs-worth-it">Are Convertible Cribs Worth It for Your Family?</Link>
              </li>
              <li>
                <Link href="/guides/crib-conversion-kit-compatibility-checks">Crib Conversion Kit Compatibility Checks</Link>
              </li>
              <li>
                <Link href="/guides/made-in-usa-cribs">Made in USA Cribs Built for the Years Ahead</Link>
              </li>
              <li>
                <Link href="/guides/when-to-lower-a-crib-mattress">When to Lower a Crib Mattress, and How to Do It</Link>
              </li>
              <li>
                {/* A plain <a>: see src/app/blog/page.tsx for why not <Link>. */}
                <a href="/blog">Blog</a>
              </li>
              {/* "All guides" once the /guides index has anything to list: a
                  standalone repo page, a registry entry, or the preview sample. */}
              {hasGuides() ? (
                <li>
                  <Link href="/guides">All guides</Link>
                </li>
              ) : null}
            </ul>
          </div>
          {/*
            About + builder pages are in the sitemap, so they get a footer link
            for the same reason as the guides above: a sitemap page with no
            internal link is crawled once and then treated as an orphan.
          */}
          <div>
            <h2 className="label-caps text-primary footer-heading">
              <Link href="/about-heirloom">About Us</Link>
            </h2>
            <p className="label-caps text-primary footer-subheading">About our builder</p>
            <ul className="footer-links">
              <li>
                <Link href="/builders/old-town-oak">Old Town Oak</Link>
              </li>
              <li>
                <Link href="/builders/fishers-quality-products">Fisher&rsquo;s Quality Products</Link>
              </li>
              <li>
                <Link href="/builders/kids-comfort">Kids Comfort</Link>
              </li>
            </ul>
          </div>
          <div className="footer-support">
            <h2 className="label-caps text-primary footer-heading">Support</h2>
            <ul className="footer-links">
              <li>
                <Link href="/safety">Safety</Link>
              </li>
              <li>
                <Link href="/care">Care &amp; Finishes</Link>
              </li>
              <li>
                <Link href="/shipping">Delivery</Link>
              </li>
              <li>
                <Link href="/returns">Returns &amp; Cancellations</Link>
              </li>
              <li>
                <Link href="/terms">Terms</Link>
              </li>
              <li>
                <Link href="/contact">Contact Us</Link>
              </li>
              <li>
                <Link href="/privacy">Privacy</Link>
              </li>
              <li>
                <CookieSettingsLink />
              </li>
            </ul>
            <p className="body-md text-on-surface-variant footer-copyright">
              © {new Date().getFullYear()} Heirloom Cribs &amp; More. All Rights Reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
