import { collectionFaqs, FAQ_COLLECTION_SLUGS } from '@/lib/collection-faqs';
import { faqPageJsonLd, jsonLdScript } from '@/lib/seo';

/**
 * Answer-first FAQ block for a collection page (#58), with FAQPage JSON-LD
 * built from the same strings the visitor reads.
 */
export default function CollectionFaq({ slug, name }: { slug: string; name: string }) {
  if (!FAQ_COLLECTION_SLUGS.includes(slug)) return null;
  const faqs = collectionFaqs(name);
  return (
    <section className="collection-faq" aria-labelledby="collection-faq-heading">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            faqPageJsonLd(faqs.map(f => ({ question: f.question, answerText: f.answer })))
          ),
        }}
      />
      <h2 id="collection-faq-heading" className="headline-md">
        {name} questions, answered
      </h2>
      {faqs.map(f => (
        <div key={f.question} className="collection-faq-item">
          <h3 className="collection-faq-question">{f.question}</h3>
          <p className="collection-faq-answer">{f.answer}</p>
        </div>
      ))}
    </section>
  );
}
