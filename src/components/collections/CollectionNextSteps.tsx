import Link from 'next/link';
import { COLLECTION_NEXT_STEP_LINKS } from '@/lib/internal-links';

/**
 * "Helpful guides and next steps" on a collection page (#56): the live guides
 * and policy pages, then the other collections. Relative links only.
 */
export default function CollectionNextSteps({
  otherCollections,
}: {
  otherCollections: readonly { name: string; slug: string }[];
}) {
  return (
    <section className="collection-next-steps" aria-labelledby="collection-next-steps-heading">
      <h2 id="collection-next-steps-heading" className="headline-md">
        Helpful guides and next steps
      </h2>
      <ul className="collection-next-steps-list">
        {COLLECTION_NEXT_STEP_LINKS.map(link => (
          <li key={link.href}>
            <Link href={link.href} className="doc-link">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
      {otherCollections.length > 0 && (
        <p className="body-md text-on-surface-variant collection-next-steps-others">
          Other collections:{' '}
          {otherCollections.map((c, index) => (
            <span key={c.slug}>
              {index > 0 ? ' · ' : null}
              <Link href={`/collections/${c.slug}`} className="doc-link">
                {c.name}
              </Link>
            </span>
          ))}
        </p>
      )}
    </section>
  );
}
