import Link from 'next/link';
import styles from './DraftMarker.module.css';

/**
 * "Draft - not live", shown above a draft product's page.
 *
 * Only ever rendered on localhost. A draft is left out of every production
 * artifact by scripts/build-data.mjs, so no production page has a `draft`
 * row to render this for - and src/lib/content.ts refuses to build if one
 * somehow did.
 */
export default function DraftMarker({
  slug,
  isPreview = false,
}: {
  slug: string;
  isPreview?: boolean;
}) {
  return (
    <p className={styles.marker} role="note">
      <strong className="label-caps">
        {isPreview ? 'Draft — preview only' : 'Draft — not live'}
      </strong>
      <span>
        {isPreview ? (
          <>
            Shown on Vercel preview only; excluded from grids, sitemap, feed and production. Prices UNAPPROVED.
          </>
        ) : (
          <>
            Built for localhost only. <code>npm run product -- publish {slug}</code> takes it live.{' '}
            <Link href="/dev/products">All products</Link>
          </>
        )}
      </span>
    </p>
  );
}
