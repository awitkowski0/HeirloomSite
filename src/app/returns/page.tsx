import type { Metadata } from 'next';
import { socialMeta } from '@/lib/social-meta';
import Link from 'next/link';
import { jsonLdScript, returnPolicyPageJsonLd } from '@/lib/seo';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';
import {
  NO_RETURNS_BODY,
  NO_RETURNS_HEADING,
  ORDER_STEP_1,
  ORDER_STEP_2_AFTER_LINK,
  ORDER_STEP_2_BEFORE_LINK,
  ORDER_STEP_2_LINK_TEXT,
  ORDER_STEP_3,
  ORDER_STEP_4,
  ORDER_STEP_5,
  ORDER_STEP_6,
  REFUND_LINE_TEXT,
  RETURNS_PAGE_INTRO,
} from '@/lib/return-policy-text';

export const metadata: Metadata = {
  title: 'Returns, Cancellations & Refunds',
  description:
    'When you can cancel a custom order, how deposits and balances work, and what we do if furniture arrives damaged.',
  alternates: { canonical: '/returns' },
  ...socialMeta({ path: '/returns' }),
};

export default function ReturnsPage() {
  return (
    <div className="container doc-page">
      <BreadcrumbJsonLd name="Returns, Cancellations & Refunds" path="/returns" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(returnPolicyPageJsonLd()) }}
      />
      <p className="label-caps text-on-surface-variant">Legal</p>
      <h1 className="headline-xl">Returns, Cancellations &amp; Refunds</h1>
      <p className="body-md text-on-surface-variant">Last updated: December 2026</p>

      <p className="body-lg doc-lede">{RETURNS_PAGE_INTRO}</p>

      <section>
        <h2 className="headline-md">{NO_RETURNS_HEADING}</h2>
        <p>{NO_RETURNS_BODY}</p>
      </section>

      <hr className="doc-rule" />

      <section>
        <h2 className="headline-md">How your order works</h2>
        <ol className="doc-list">
          <li>{ORDER_STEP_1}</li>
          <li>
            {ORDER_STEP_2_BEFORE_LINK}{' '}
            <Link href="/terms" className="doc-link">
              {ORDER_STEP_2_LINK_TEXT}
            </Link>{' '}
            {ORDER_STEP_2_AFTER_LINK}
          </li>
          <li>{ORDER_STEP_3}</li>
          <li>{ORDER_STEP_4}</li>
          <li>{ORDER_STEP_5}</li>
          <li>{ORDER_STEP_6}</li>
        </ol>
      </section>

      <hr className="doc-rule" />

      <section>
        <h2 className="headline-md">Refunds</h2>
        <p>{REFUND_LINE_TEXT}</p>
      </section>

      <hr className="doc-rule" />

      <section>
        <h2 className="headline-md">Paying with Affirm</h2>
        <p>Affirm financing is subject to Affirm&rsquo;s terms.</p>
      </section>

      <hr className="doc-rule" />

      <section>
        <h2 className="headline-md">Balance</h2>
        <p>The remaining balance must be paid before we schedule final delivery.</p>
      </section>

      <hr className="doc-rule" />

      <section>
        <h2 className="headline-md">Damage in transit and defects</h2>
        <ul className="doc-list">
          <li>
            At delivery: inspect your furniture before the driver leaves. Note any visible damage
            on the delivery receipt when you sign it.
          </li>
          <li>
            Concealed defects: report them to us in writing within 5 business days of delivery.
            Include photos if you can, and please don&rsquo;t assemble a damaged piece.
          </li>
          <li>
            What we do: we coordinate the repair or replacement with the builder, and handle the
            claim with the delivery carrier.
          </li>
          <li>Warranty: the manufacturer&rsquo;s warranty passes through to you.</li>
        </ul>
      </section>

      <hr className="doc-rule" />

      <section>
        <h2 className="headline-md">Contact</h2>
        <p>
          Heirloom Cribs &amp; More ·{' '}
          <a href="tel:+14842931840" className="doc-link">
            (484) 293-1840
          </a>{' '}
          ·{' '}
          <a href="mailto:heirloomcribs.care@heirloomcribsandmore.com" className="doc-link">
            HeirloomCribs.Care@HeirloomCribsandMore.com
          </a>
        </p>
        <p>Orders ship from our warehouse in Bethlehem, Pennsylvania.</p>
      </section>
    </div>
  );
}
