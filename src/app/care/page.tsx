import type { Metadata } from 'next';
import { socialMeta } from '@/lib/social-meta';
import Link from 'next/link';
import GuideMoneyLinks from '@/components/guides/GuideMoneyLinks';
import { GUIDE_MONEY_LEADS } from '@/lib/guide-schema';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';


export const metadata: Metadata = {
  title: 'Care & Finishes',
  description:
    'How to clean and care for solid hardwood nursery furniture, what to expect from the finishes, delivery and lead times, and what to do if something arrives damaged.',
  alternates: { canonical: '/care' },
  ...socialMeta({ path: '/care' }),
};

export default function CarePage() {
  return (
    <div className="container doc-page">
      <BreadcrumbJsonLd name="Care & Finishes" path="/care" />
      <p className="label-caps text-on-surface-variant">Owner&rsquo;s guide</p>
      <h1 className="headline-xl">Care &amp; Finishes</h1>
      <p className="body-lg doc-lede">
        Solid wood behaves differently from the furniture most of us grew up replacing. It moves,
        it marks, and it can be repaired. Treated reasonably, it outlasts the child it was bought
        for.
      </p>

      <section>
        <h2 className="headline-md">Everyday cleaning</h2>
        <ul className="doc-list">
          <li>Dust with a dry or barely damp soft cloth, following the grain.</li>
          <li>
            Wipe spills as they happen. Standing liquid is the one thing that will genuinely damage
            a finish.
          </li>
          <li>
            Skip all-purpose sprays, ammonia, bleach and silicone-based polishes. They dull the
            finish over time and make later refinishing harder.
          </li>
          <li>
            No abrasive pads. A tooth-mark on a top rail is easier to live with than a scrubbed
            patch of bare wood.
          </li>
        </ul>
      </section>

      <hr className="doc-rule" />

      <section>
        <h2 className="headline-md">What the wood will do</h2>
        <p>
          Hardwood expands and contracts with humidity, and this is expected rather than a defect.
          A panel may show a hairline seam in a dry winter and close it again by summer. Keeping
          the room roughly between 35% and 55% relative humidity keeps that movement small.
        </p>
        <p>
          Colour also shifts a little over time, more in direct daylight. If a piece is partly
          covered by something for months, expect a visible line when you move it — rotating what
          sits on top evens this out.
        </p>
      </section>

      <hr className="doc-rule" />

      <section>
        <h2 className="headline-md">Hardware</h2>
        <p>
          Re-tighten the bolts a few weeks after assembly, then every few months. Wood movement
          loosens fasteners, and a crib gets shaken more than any other piece of furniture in the
          house. Hand-tighten only — over-torquing strips the insert.
        </p>
      </section>

      <hr className="doc-rule" />

      <section>
        <h2 className="headline-md">Delivery and lead time</h2>
        <p>
          Pieces are built after you order rather than pulled from a warehouse. Lead times depend
          on the builder and are estimates we confirm when you order: about 6–8 weeks for Old Town
          Oak, about 8 weeks for Kids Comfort, and 10–14 weeks for Fisher&rsquo;s. Delivery is
          charged separately at checkout (Curbside or White Glove, based on your cart total). White
          Glove includes up to 3 flights of stairs. See{' '}
          <Link href="/shipping" className="doc-link">
            Delivery
          </Link>{' '}
          for areas and prices.
        </p>
        <p>
          Inspect your furniture before the driver leaves, and note any visible damage on the
          delivery receipt when you sign it. If you find concealed damage or a defect later,
          photograph it and{' '}
          <Link href="/contact" className="doc-link">
            contact us
          </Link>{' '}
          in writing within 5 business days, before assembly if you can. We coordinate the repair
          or replacement with the builder and handle the claim with the carrier. See{' '}
          <Link href="/returns" className="doc-link">
            Returns, Cancellations &amp; Refunds
          </Link>
          .
        </p>
      </section>

      <hr className="doc-rule" />

      <section>
        <h2 className="headline-md">Finishes</h2>
        <p>
          Because our finishes are applied to solid wood rather than printed on a laminate, the
          grain shows through and no two pieces are identical — the same stain reads differently
          from one piece of brown maple to the next.
        </p>
        <p>
          Stain samples on the product pages are photographs of the actual finish on the actual
          wood, so a finish shown on one species will look different on another. Already have
          a piece in the room? Ask us before ordering.
        </p>
        <p>
          <Link href="/products" className="doc-link">
            Browse the collection →
          </Link>
        </p>
        <GuideMoneyLinks lead={GUIDE_MONEY_LEADS.care} />
      </section>
    </div>
  );
}
