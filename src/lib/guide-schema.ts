import { absoluteUrl } from './seo';

/*
 * Pricing App #394 (brief #387 section 4): guide back-links and HowTo / FAQPage
 * structured data for /care, /finishes, /safety and /how-conversion-works.
 *
 * Schema text comes only from copy that is visible on the page: the FAQ entries
 * below are the ones the pages render (each page maps over its list, so the
 * markup and the page cannot drift), and the HowTo steps are the page's own
 * "Step 1-3" sections, checked against the page source by
 * tests/issue-394-guide-schema.test.ts. Nothing here is new copy, a measurement,
 * a standard id or a builder claim.
 *
 * /safety and /care render no question-and-answer pairs, so they get no FAQ
 * markup (no invented Q&A). /care and /safety get the back-links only.
 */

export interface GuideFaq {
  question: string;
  answer: string;
}

/** /finishes "Practical questions": the two existing questions and answers. */
export const FINISHES_FAQ: readonly GuideFaq[] = [
  {
    question: 'Are the finishes safe for a nursery?',
    answer:
      'Finishes vary by builder, so we don\u2019t make one blanket claim for all of them. Tell us the model and finish you\u2019re considering and we\u2019ll point you to that builder\u2019s own documentation \u2014 especially if your child has a sensitivity.',
  },
  {
    question: 'Can I choose wood species and stain?',
    answer:
      'Yes. Most cribs offer hardwood and stain options on the product page. Pick the silhouette first; the wood and the stain follow. Stain samples on product pages are photographs of the actual finish on the actual wood. Already have a piece in the room? Ask us before ordering.',
  },
];

/** /how-conversion-works: the three question headings the page renders, with their answers. */
export const CONVERSION_FAQ: readonly GuideFaq[] = [
  {
    question: 'Which mattress does each stage use?',
    answer:
      'Mattress sizes depend on the stage and the model. Follow your model\u2019s instructions for each stage, or ask us and we\u2019ll confirm before you order.',
  },
  {
    question: 'Are the conversion kits included?',
    answer:
      'It depends on the model. The product page lists the kits for each one, and you can add them to your order. If you\u2019re unsure, ask us and we\u2019ll confirm exactly what comes with your piece.',
  },
  {
    question: 'Do I need to buy a new crib as my child grows?',
    answer:
      'That is the idea behind a 4-in-1: with the right kits, one crib can take you from the nursery to a toddler bed and a full-size bed. Kits are made for specific models, so use only the kit made for your model and follow its instructions.',
  },
];

/** /how-conversion-works: the page's own "Step 1" to "Step 3" sections, word for word. */
export const CONVERSION_HOWTO = {
  name: 'How Our 4-in-1 Conversion Works',
  description:
    'A 4-in-1 convertible crib is a crib that converts to a toddler bed, a day bed, and a full-size bed.',
  steps: [
    {
      name: 'Step 1: The crib',
      text: 'Every convertible crib starts as a crib. Old Town Oak says to \u201cuse as a crib for newborn to toddler stage.\u201d Follow the manufacturer\u2019s instructions for your model, and see our Safety page for how we handle safety information.',
    },
    {
      name: 'Step 2: The toddler bed',
      text: 'When your child is ready to move out of the crib, you add the toddler bed conversion kit for your model. Old Town Oak describes this stage as a toddler bed that can also be used as a day bed. With Fisher\u2019s, one conversion kit makes a toddler bed or a day bed.',
    },
    {
      name: 'Step 3: The full-size bed',
      text: 'For the full-size bed, you add the full-size bed conversion kit for your model. Old Town Oak lists this stage as the double bed, which is a full-size bed. Use the mattress size that your model\u2019s instructions call for.',
    },
  ],
} as const;

export function howToJsonLd(opts: {
  name: string;
  description: string;
  path: string;
  steps: readonly { name: string; text: string }[];
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: opts.name,
    description: opts.description,
    url: absoluteUrl(opts.path),
    step: opts.steps.map((s, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: s.name,
      text: s.text,
    })),
  };
}

/**
 * The three money pages the guides link to in the body (brief #394). Labels are
 * the titles those pages already use: the product's own title, the collection's
 * H1 and the Hudson H1.
 */
export const GUIDE_MONEY_LINKS: ReadonlyArray<{ label: string; href: string }> = [
  { label: 'French Country Crib (Slat Style Front)', href: '/product/french-country-crib-slat-style-front' },
  { label: 'French Country Cribs and Dressers', href: '/collections/french-country' },
  { label: 'Hudson 4-in-1 Convertible Crib', href: '/product/hudson' },
];

/** In-body lead-in per guide: it only points at pages; it makes no claim.
 * Brand #394 comment 7450007905 (round 2): /care, /finishes and
 * /how-conversion-works used leads that overclaimed finishes or kits on the
 * French Country collection page. All four now use the /safety lead, verbatim.
 */
export const GUIDE_MONEY_LEADS = {
  care: 'See these pieces:',
  finishes: 'See these pieces:',
  safety: 'See these pieces:',
  conversion: 'See these pieces:',
} as const;
