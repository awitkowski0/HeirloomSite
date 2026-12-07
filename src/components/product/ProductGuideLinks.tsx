import Link from 'next/link';
import { GUIDE_LINKS, SAFETY_LINE } from '@/lib/first-recs';

/**
 * In-body links from a money page back to the owner's guides (#387). The
 * guides were linked only from the footer; this puts them in the page body.
 * The safety line is /safety's own wording, so the claim is attributed to
 * CPSC, ASTM and each builder exactly as that page attributes it.
 */
export default function ProductGuideLinks() {
  return (
    <section className="product-fact-block product-guide-links" aria-label="Guides">
      <p className="product-fact-line">{SAFETY_LINE}</p>
      <p className="product-fact-line">
        {GUIDE_LINKS.map((link, index) => (
          <span key={link.href}>
            {index > 0 ? ' · ' : null}
            <Link href={link.href} className="product-inline-link">
              {link.label}
            </Link>
          </span>
        ))}
      </p>
    </section>
  );
}
