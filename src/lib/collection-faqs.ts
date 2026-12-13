import { DELIVERY_AREA_SENTENCE } from '@/lib/published-contact';

/**
 * Pricing App #58 (lever c): answer-first FAQ blocks on the five collection
 * pages (/collections/addison, french-country, mackenzie, newport, west-lake).
 *
 * Every answer is a plain string built from wording that is already live on
 * /shipping, /returns, /timeline and /how-conversion-works, or from the product
 * fact block (src/lib/product-fact-block.ts). Nothing is invented: no price, no
 * warranty, no timeline beyond the ones those pages state.
 *
 * The page renders each answer string as-is and the FAQPage JSON-LD is built
 * from the very same objects, so the markup and the visible text cannot drift
 * (tests/wave3-links-and-collection-faqs.test.ts checks the parity).
 *
 * All five collections are made by Old Town Oak (every SKU is OTO-), so the
 * lead time is Old Town Oak's: about 6 to 8 weeks, confirmed when you order.
 */

export interface CollectionFaq {
  question: string;
  answer: string;
}

/** Collections that carry an FAQ block, by slug. The same five that getCollections() returns. */
export const FAQ_COLLECTION_SLUGS: readonly string[] = [
  'addison',
  'french-country',
  'mackenzie',
  'newport',
  'west-lake',
];

export function collectionFaqs(collectionName: string): CollectionFaq[] {
  return [
    {
      question: `Where do you deliver ${collectionName} furniture?`,
      answer:
        `${DELIVERY_AREA_SENTENCE} Shipping is charged separately at checkout, and you choose Curbside or White Glove. ` +
        'White Glove is the only delivery service that includes assembly.',
    },
    {
      question: `How long does it take to receive ${collectionName} furniture?`,
      answer:
        'Every piece is made to order by Old Town Oak. Lead time is about 6 to 8 weeks, confirmed when you order, ' +
        'and delivery follows 1 to 10 business days after your piece is ready.',
    },
    {
      question: `When am I charged, and can I cancel or return ${collectionName} furniture?`,
      answer:
        'Nothing is charged when you place your order. We call to confirm the details, then send a secure Stripe invoice ' +
        'within 48 hours of your order for a 50% deposit. You can cancel at no cost before your deposit is paid. ' +
        'After the deposit is received, the order cannot be cancelled and the deposit is non-refundable. ' +
        'Made-to-order case goods cannot be returned, exchanged or refunded.',
    },
    {
      question: `Are conversion kits included with ${collectionName} cribs?`,
      answer:
        'It depends on the model. The product page lists the kits for each one, and you can add them to your order. ' +
        'Kits are made for specific models, so use only the kit made for your model and follow its instructions. ' +
        'If you are unsure, ask us and we will confirm exactly what comes with your piece.',
    },
  ];
}
