import type { Metadata } from 'next';
import { socialMeta } from '@/lib/social-meta';
import Link from 'next/link';
import GuideMoneyLinks from '@/components/guides/GuideMoneyLinks';
import { GUIDE_MONEY_LEADS } from '@/lib/guide-schema';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';

/*
 * IMPORTANT, for whoever maintains this page:
 *
 * Crib safety claims are regulated. In the US, full-size and non-full-size
 * cribs are covered by 16 CFR 1219 and 1220.
 *
 * Brand rule: Heirloom makes no safety, testing or certification claim of
 * its own. Only a builder's verbatim words, attributed to the builder and
 * sourced (see the builder pages), may say what a piece is tested to.
 * tests/safety-claims-guard.test.ts fails if Heirloom-voice claims return.
 *
 * CERTIFICATIONS is empty on purpose. Add entries only for programmes you
 * can evidence; the section renders nothing while the list is empty rather
 * than showing an unsupported badge.
 */
const CERTIFICATIONS: { name: string; detail: string }[] = [];

export const metadata: Metadata = {
  title: 'Safety',
  description:
    'What our cribs are made of, which standards cover cribs, the finishes we offer, and safe-sleep guidance for setting up your nursery.',
  alternates: { canonical: '/safety' },
  ...socialMeta({ path: '/safety' }),
};

export default function SafetyPage() {
  return (
    <div className="container doc-page">
      <BreadcrumbJsonLd name="Safety" path="/safety" />
      <p className="label-caps text-on-surface-variant">Owner&rsquo;s guide</p>
      <h1 className="headline-xl">Safety</h1>
      <p className="body-lg doc-lede">
        A crib is the one piece of furniture your child is left alone in. Here is what ours are
        made of, which standards cover cribs, and how to set one up for safe sleep as your child
        grows.
      </p>

      <section>
        <h2 className="headline-md">Standards</h2>
        <p>
          Cribs sold in the United States are covered by CPSC and ASTM standards. We resell cribs
          made by independent builders, and each builder speaks for its own cribs. If you have a
          question about a specific piece, ask us and we&rsquo;ll share what its builder says.
        </p>
        {CERTIFICATIONS.length > 0 && (
          <ul className="doc-list">
            {CERTIFICATIONS.map(c => (
              <li key={c.name}>
                <strong>{c.name}</strong> — {c.detail}
              </li>
            ))}
          </ul>
        )}
      </section>

      <hr className="doc-rule" />

      <section>
        <h2 className="headline-md">Materials and construction</h2>
        <p>
          Independent builders make our cribs to order, and each builder describes its own materials. Old Town Oak states: “solid, American-made baby furniture.” Kids Comfort states: “All cribs are completely solid wood including the mattress support.” Old Town Oak lists 5/8-inch dovetail drawers on its case pieces, and Kids Comfort lists solid wood, dovetailed drawer boxes. Solid wood matters here for a specific reason: a crib is repeatedly disassembled and rebuilt as it converts, and joinery that holds up to that is the difference between a piece that lasts one child and one that lasts several.
        </p>
      </section>

      <hr className="doc-rule" />

      <section>
        <h2 className="headline-md">Setting up safely</h2>
        <ul className="doc-list">
          <li>
            <strong>Mattress fit.</strong> Use a firm, flat mattress sized for the crib. If you can
            fit more than two fingers between the mattress and the crib side, the mattress is too
            small.
          </li>
          <li>
            <strong>Keep the sleep surface bare.</strong> Current safe-sleep guidance from the
            American Academy of Pediatrics is a firm mattress with a fitted sheet and nothing else
            — no bumpers, pillows, blankets, or soft toys.
          </li>
          <li>
            <strong>Lower the mattress as your child grows.</strong> Drop to the lowest setting
            before they can pull to standing.
          </li>
          <li>
            <strong>Re-tighten the hardware.</strong> Check the bolts a few weeks after assembly
            and every few months after. Wood moves with the seasons and fasteners loosen; this is
            normal and is the single most useful bit of maintenance you can do.
          </li>
          <li>
            <strong>Placement.</strong> Keep the crib clear of windows, blind or curtain cords,
            heaters and anything hanging on the wall within reach.
          </li>
        </ul>
      </section>

      <hr className="doc-rule" />

      <section>
        <h2 className="headline-md">Converting the crib</h2>
        <p>
          Our convertible cribs are designed to move through three stages, depending on the model
          and kits: crib, toddler bed, and full-size bed. The conversion parts are sold separately, so
          you buy them when you reach that stage.
        </p>
        <p>
          Convert on the child&rsquo;s readiness, not their age: most families move to the toddler
          bed when climbing out of the crib becomes a real possibility. Use the guard rail made for
          your model — the geometry differs between styles.
        </p>
        <p>
          {/* The kits are listed on each crib's own page, not as a category:
              they ship with the crib and are already in its price. */}
          <Link href="/products/cribs" className="doc-link">
            See which rails come with each crib →
          </Link>
        </p>
        <GuideMoneyLinks lead={GUIDE_MONEY_LEADS.safety} />
      </section>

      <hr className="doc-rule" />

      <section>
        <h2 className="headline-md">Questions</h2>
        <p>
          If anything arrives damaged, or a part does not fit as it should, tell us before you
          assemble it.{' '}
          <Link href="/contact" className="doc-link">
            Get in touch
          </Link>{' '}
          and we will sort it out.
        </p>
      </section>
    </div>
  );
}
