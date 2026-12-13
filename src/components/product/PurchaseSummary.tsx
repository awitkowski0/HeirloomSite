import Link from 'next/link';
import { purchaseSummaryLines } from '@/lib/purchase-summary';
import styles from './PurchaseSummary.module.css';

/**
 * Delivery area, lead time and the deposit / returns summary, directly under
 * Add to Cart. Server-renderable (no hooks), so the sentence is in the HTML a
 * crawler and an ad-landing visitor see. Text comes from purchase-summary.ts.
 */
export default function PurchaseSummary({ sku }: { sku: string | null | undefined }) {
  const lines = purchaseSummaryLines(sku);
  return (
    <section className={styles.summary} aria-label="Delivery, lead time and returns" data-purchase-summary>
      {lines.map(line => {
        const at = line.link ? line.text.indexOf(line.link.text) : -1;
        return (
          <p key={line.label} className={styles.line}>
            <span className={styles.label}>{line.label}:</span>{' '}
            {line.link && at >= 0 ? (
              <>
                {line.text.slice(0, at)}
                <Link href={line.link.href} className="doc-link">
                  {line.link.text}
                </Link>
                {line.text.slice(at + line.link.text.length)}
              </>
            ) : (
              line.text
            )}
          </p>
        );
      })}
    </section>
  );
}
