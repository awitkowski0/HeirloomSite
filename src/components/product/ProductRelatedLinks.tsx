import Link from 'next/link';
import type { SiteLink } from '@/lib/internal-links';

/**
 * Contextual links on a crib or conversion-kit product page (#56): its
 * collection, the other cribs in that range, and the conversion guides. The
 * lines are built by productRelatedLinks() in src/lib/internal-links.ts.
 */
export default function ProductRelatedLinks({
  heading,
  lines,
}: {
  heading: string;
  lines: { label: string; links: SiteLink[] }[];
}) {
  return (
    <section className="product-fact-block product-related-links" aria-label={heading}>
      {lines.map(line => (
        <p key={line.label} className="product-fact-line">
          {line.label}:{' '}
          {line.links.map((link, index) => (
            <span key={link.href}>
              {index > 0 ? ' · ' : null}
              <Link href={link.href} className="product-inline-link">
                {link.label}
              </Link>
            </span>
          ))}
        </p>
      ))}
    </section>
  );
}
