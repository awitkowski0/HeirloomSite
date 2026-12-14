import Link from 'next/link';

/**
 * The complete company logo (/brand/logo-wide.png, 562x128), the same asset
 * file the footer uses, at every width (CoS on Phil's request, t3005u). The
 * file is used as-is. CSS (.wordmark img) keeps the old rendered heights, so
 * the header box and layout stay the same.
 */
export default function BrandLogo({ className }: { className?: string }) {
  return (
    <Link href="/" className={className} aria-label="Heirloom Cribs & More, home">
      {/* eslint-disable-next-line @next/next/no-img-element -- static brand PNG, sized by CSS. */}
      <img src="/brand/logo-wide.png" alt="" width={562} height={128} />
    </Link>
  );
}
