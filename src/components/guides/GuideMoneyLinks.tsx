import Link from 'next/link';
import { GUIDE_MONEY_LINKS } from '@/lib/guide-schema';

/**
 * One in-body paragraph that links a guide to the three money pages (#394).
 * Relative links; canonical stays the brand host.
 */
export default function GuideMoneyLinks({ lead }: { lead: string }) {
  const [crib, collection, hudson] = GUIDE_MONEY_LINKS;
  return (
    <p className="guide-money-links">
      {lead}{' '}
      <Link href={crib.href} className="doc-link">
        {crib.label}
      </Link>
      ,{' '}
      <Link href={collection.href} className="doc-link">
        {collection.label}
      </Link>
      , and{' '}
      <Link href={hudson.href} className="doc-link">
        {hudson.label}
      </Link>
      .
    </p>
  );
}
