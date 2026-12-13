import Link from 'next/link';
import { faqPageJsonLd, jsonLdScript } from '@/lib/seo';
import { CRIB_HUB_FAQ, CRIB_HUB_SECTIONS } from '@/lib/crib-hub-copy';

/**
 * Pricing App #387: the long-form guide and FAQ on the canonical crib hub
 * (/products/cribs). The FAQPage JSON-LD is built from the same strings the
 * visitor reads, so the markup and the page cannot drift apart.
 */
export default function CribHub() {
  return (
    <div className="crib-hub doc-page">
      {CRIB_HUB_SECTIONS.map(s => (
        <section key={s.id} id={s.id} aria-labelledby={s.id + '-heading'}>
          <h2 id={s.id + '-heading'} className="headline-md">
            {s.heading}
          </h2>
          {s.paragraphs.map(p => (
            <p key={p.slice(0, 40)}>{p}</p>
          ))}
        </section>
      ))}

      <section aria-labelledby="crib-hub-links-heading">
        <h2 id="crib-hub-links-heading" className="headline-md">
          Keep reading
        </h2>
        <ul>
          <li><Link href="/builders/old-town-oak" className="doc-link">Old Town Oak builder page</Link></li>
          <li><Link href="/builders/fishers-quality-products" className="doc-link">Fisher&rsquo;s Quality Products builder page</Link></li>
          <li><Link href="/builders/kids-comfort" className="doc-link">Kids Comfort builder page</Link></li>
          <li><Link href="/how-conversion-works" className="doc-link">How conversion works</Link></li>
          <li><Link href="/guides/crib-conversion-kit-compatibility-checks" className="doc-link">Crib conversion kit compatibility checks</Link></li>
          <li><Link href="/woods-and-finishes" className="doc-link">Woods and finishes</Link></li>
          <li><Link href="/shipping" className="doc-link">Delivery</Link></li>
        </ul>
      </section>

      <section className="collection-faq" aria-labelledby="crib-hub-faq-heading">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLdScript(
              faqPageJsonLd(CRIB_HUB_FAQ.map(f => ({ question: f.question, answerText: f.answer })))
            ),
          }}
        />
        <h2 id="crib-hub-faq-heading" className="headline-md">
          Convertible crib questions, answered
        </h2>
        {CRIB_HUB_FAQ.map(f => (
          <div key={f.question} className="collection-faq-item">
            <h3 className="collection-faq-question">{f.question}</h3>
            <p className="collection-faq-answer">{f.answer}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
