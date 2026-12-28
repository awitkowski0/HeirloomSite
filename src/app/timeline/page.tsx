import type { Metadata } from 'next';
import { socialMeta } from '@/lib/social-meta';
import Link from 'next/link';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';
import { CANCEL_AFTER_DEPOSIT_TEXT, CANCEL_BEFORE_DEPOSIT_TEXT, CANCEL_WINDOW_NAME } from '@/lib/return-policy-text';

export const metadata: Metadata = {
  title: 'Custom Order Timeline',
  description:
    'How a made-to-order hardwood crib moves from Choose to Confirm Order, deposit, hand finishing, and regional delivery—with a planning estimate for your order.',
  alternates: { canonical: '/timeline' },
  ...socialMeta({ path: '/timeline' }),
};

export default function TimelinePage() {
  return (
    <div className="container doc-page">
      <BreadcrumbJsonLd name="Custom Order Timeline" path="/timeline" />
      <p className="label-caps text-on-surface-variant">Owner&rsquo;s guide</p>
      <h1 className="headline-xl">Custom Order Timeline</h1>
      <p className="body-lg doc-lede">
        If a crib is made to order rather than sitting in a warehouse, the important questions are
        how the process works and when it will arrive. This guide follows the same path as our
        homepage.
      </p>

      <section>
        <h2 className="headline-md">Made to order vs. in stock</h2>
        <p>
          Each crib we offer is made to order by independent builders. Heirloom Cribs &amp; More is the reseller, not the factory. Nothing is pulled from a finished-goods warehouse for your configuration.
        </p>
        <p>
          Because each piece is built after Confirm Order, your deposit and your {CANCEL_WINDOW_NAME}, timing depends on the
          builder and your finish choices. Lead times are estimates we confirm at order time, per
          builder: Old Town Oak about <strong>6–8 weeks</strong>, Kids Comfort about{' '}
          <strong>8 weeks</strong>, Fisher&rsquo;s <strong>10–14 weeks</strong>. See{' '}
          <Link href="/shipping" className="doc-link">Delivery</Link> for areas, options and
          charges.
        </p>
      </section>

      <hr className="doc-rule" />
      <section>
        <h2 className="headline-md">The order journey</h2>
        <ol className="doc-list">
          <li>
            <strong>01 Choose and Customize.</strong> Pick the silhouette first; hardwood and
            finish follow. Conversion kits for the toddler bed and full-size bed are listed on each
            product page. Most styles offer wood and stain options on the product page. If you&rsquo;re unsure
            which finish to choose for your nursery, ask us before you place an order — share inspiration
            photos through <Link href="/contact" className="doc-link">Get Personal Assistance</Link>.
          </li>
          <li>
            <strong>02 Confirm Order (this is the quality check).</strong> Nothing is charged when
            you place an order. We read it, check the details with you, and only then ask for
            anything. No card is taken at checkout — the order is a commitment, not a charge. We
            call to confirm the stain, the kit list, and the delivery before anything is built. A
            secure Stripe invoice follows within 48 hours of your order. Custom orders require a{' '}
            <strong>50% deposit</strong>. You can pay by credit card or Affirm.
          </li>
          <li>
            <strong>03 Made to Order.</strong> Every piece is made to order. Lead times are
            estimates that we confirm when you order: Old Town Oak about 6–8 weeks, Kids Comfort
            about 8 weeks, and Fisher&rsquo;s 10–14 weeks. We&rsquo;ll collect the remaining balance{' '}
            <strong>before we schedule final delivery</strong>.
          </li>
          <li>
            <strong>04 Delivered to Your Nursery.</strong> You choose Curbside (to the curb) or
            White Glove (into your home, with unpacking, assembly and placement). White Glove
            includes up to 3 flights of stairs. We ship in PA, NJ and MD.{' '}
            <Link href="/contact" className="doc-link">Contact us</Link> for shipping in other
            states. Delivery to some Newark, NJ ZIP codes is quoted individually. See{' '}
            <Link href="/shipping" className="doc-link">Delivery</Link>.
          </li>
        </ol>
      </section>

      <section>
        <h2 className="headline-md">How long does a custom crib take?</h2>
        <p>
          Lead times are estimates we confirm at order time, per builder: Old Town Oak about{' '}
          <strong>6–8 weeks</strong>, Kids Comfort about <strong>8 weeks</strong>, Fisher&rsquo;s{' '}
          <strong>10–14 weeks</strong>. Share your target month when you reach out if you have a
          nursery deadline.
        </p>
      </section>

      <hr className="doc-rule" />
      <section>
        <h2 className="headline-md">Deposits, cancellation, and balance</h2>
        <ul className="doc-list">
          <li><strong>Before deposit:</strong> Nothing is charged at checkout.{' '}
            {CANCEL_BEFORE_DEPOSIT_TEXT}</li>
          <li><strong>Deposit:</strong> Custom orders require a 50% deposit.{' '}
            {CANCEL_AFTER_DEPOSIT_TEXT} See{' '}
            <Link href="/terms" className="doc-link">Terms of Sale</Link>
            {' '}and{' '}
            <Link href="/returns" className="doc-link">Returns, Cancellations &amp; Refunds</Link>.</li>
          <li><strong>Balance:</strong> The remaining balance must be paid{' '}
            <strong>before we schedule final delivery</strong>.</li>
        </ul>
      </section>

      <section>
        <h2 className="headline-md">What to prepare before ordering</h2>
        <ol className="doc-list">
          <li>Preferred crib style (or a few you&rsquo;re comparing).</li>
          <li>Wood / stain ideas if you have them.</li>
          <li>Delivery ZIP code: We ship in PA, NJ and MD.{' '}
            <Link href="/contact" className="doc-link">Contact us</Link> for shipping in other
            states. Some Newark, NJ ZIP codes are quoted individually.</li>
          <li>Ideal delivery window; a month is fine.</li>
          <li>What&rsquo;s included for your SKU (rails / conversion parts — check the product page;
            we&rsquo;ll confirm the kit list on the Confirm Order call).</li>
        </ol>
        <p>
          For finish and long-term ownership guidance, see our <Link href="/care" className="doc-link">Care
          guide</Link>. For standards and setup details, see our <Link href="/safety" className="doc-link">Safety page</Link>.
        </p>
      </section>

      <section>
        <h2 className="headline-md">Common questions</h2>
        <h3>Is the crib really made after I order?</h3>
        <p>Yes. The builder makes it to order after you confirm your order, pay your deposit and your {CANCEL_WINDOW_NAME} ends. It is not pulled from stock.</p>
        <h3>Can I hit a specific month?</h3>
        <p>Tell us the target month before you order. We&rsquo;ll tell you if it&rsquo;s realistic for the
          style and finish you want.</p>
        <h3>Are conversion kits included?</h3>
        <p>Conversion kits are listed on each product page, and some are sold separately so you can
          buy them when you reach that stage. Check your product page, and we&rsquo;ll confirm the kit
          list on your Confirm Order call.</p>
      </section>
    </div>
  );
}
