import type { Metadata } from 'next';
import { socialMeta } from '@/lib/social-meta';
import Link from 'next/link';
import GuideMoneyLinks from '@/components/guides/GuideMoneyLinks';
import { faqPageJsonLd, jsonLdScript } from '@/lib/seo';
import { FINISHES_FAQ, GUIDE_MONEY_LEADS } from '@/lib/guide-schema';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';

export const metadata: Metadata = {
  title: 'Finishes & Nursery Air Quality',
  description:
    'How we describe the finishes on the cribs we carry, why emissions matter in a nursery, and how to make sense of finish claims without reading too much into them.',
  alternates: { canonical: '/finishes' },
  ...socialMeta({ path: '/finishes' }),
};

export default function FinishesPage() {
  return (
    <div className="container doc-page">
      <BreadcrumbJsonLd name="Finishes & Nursery Air Quality" path="/finishes" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            faqPageJsonLd(FINISHES_FAQ.map(e => ({ question: e.question, answerText: e.answer })))
          ),
        }}
      />
      <p className="label-caps text-on-surface-variant">Owner&rsquo;s guide</p>
      <h1 className="headline-xl">Finishes &amp; Nursery Air Quality</h1>
      <p className="body-lg doc-lede">
        The finish and emissions profile of a crib matter alongside the wood itself. This guide
        explains how we describe the finishes on the cribs we carry and how to make sense of finish
        claims without reading too much into them.
      </p>
      <p>
        Heirloom Cribs &amp; More is the <strong>reseller</strong>; independent builders make the
        hardwood case goods to order. We do not claim Heirloom applies the finish in our own factory.
      </p>
      <GuideMoneyLinks lead={GUIDE_MONEY_LEADS.finishes} />

      <section>
        <h2 className="headline-md">Why emissions matter in a nursery</h2>
        <p>
          A crib is one of the few pieces of furniture a baby will be near for long periods while
          sleeping and resting. Lower chemical emissions from the finished piece can support cleaner
          indoor air in that small space. That is why many parents look for low-emission documentation
          when evaluating solid-wood nursery furniture.
        </p>
        <p>
          Solid hardwood construction already avoids the higher resin content typical of particle board
          or MDF. The finish system still contributes to the overall emissions profile.
        </p>
      </section>
      <section>
        <h2 className="headline-md">How Heirloom describes finishes today</h2>
        <p>On our live site:</p>
        <ul className="doc-list">
          <li>
            <Link href="/care" className="doc-link">
              Care &amp; Finishes
            </Link>
            : the grain shows through the stain, so no two pieces look exactly alike, and the same
            stain can read differently from one piece to the next.
          </li>
        </ul>
        <p>
          Each builder supplies its own finish details. Please confirm the finish on the{' '}
          <strong>product page</strong> before you order, and ask us if you&rsquo;d like that
          builder&rsquo;s own documentation.
        </p>
      </section>
      <hr className="doc-rule" />
      <section>
        <h2 className="headline-md">Hardwood and finish: the complete system</h2>
        <p>
          Material and finish work together. Hardwood plus a finish is the system parents are
          evaluating, not the wood alone.
          See{' '}
          <Link href="/why-hardwood" className="doc-link">
            Why Solid Hardwood Matters
          </Link>
          .
        </p>
      </section>
      <section>
        <h2 className="headline-md">Practical questions</h2>
        {FINISHES_FAQ.map(entry => (
          <div key={entry.question}>
            <h3>{entry.question}</h3>
            <p>{entry.answer}</p>
          </div>
        ))}
      </section>
      <section>
        <h2 className="headline-md">How to evaluate finish and emissions claims</h2>
        <ol className="doc-list">
          <li>
            Look for specific finish details from the builder rather than a vague
            &ldquo;eco-friendly&rdquo; label.
          </li>
          <li>Read the Safety and Care pages alongside the product page.</li>
          <li>Ask us before deposit if a sensitivity or a piece already in the room needs a precise answer.</li>
          <li>
            Remember: structural safety (CPSC/ASTM) and finish/emissions language answer different
            questions.
          </li>
        </ol>
      </section>
    </div>
  );
}
