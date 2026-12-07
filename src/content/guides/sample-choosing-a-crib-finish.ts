/*
 * PREVIEW-ONLY SAMPLE. Not a published article: src/content/guides/index.ts
 * lists it only when Vercel builds a preview, so a branch preview has a real
 * /guides page and sitemap entry to look at while the store is empty. A
 * production build never lists it. Copy comes from
 * tests/fixtures/soro-to-guide/sample-article.md; photos are real Newport Crib
 * catalogue photos. Delete this file with the first real guide if unwanted.
 */
import type { Guide } from './types';

const guide: Guide = {
  slug: 'sample-choosing-a-crib-finish',
  title: 'How do I choose a finish for a convertible crib?',
  metaTitle: 'Choosing a crib finish',
  metaDescription: 'A short sample guide on choosing a finish for a convertible crib, made from a Soro export to test how Heirloom publishes guides.',
  datePublished: '2026-12-06T21:00:00-05:00',
  dateModified: '2026-12-06T21:00:00-05:00',
  answerFirst: [
    'A convertible crib stays in the room for years, so pick a finish you will still like when it becomes a toddler bed and then a full-size bed. The [Newport Crib](/product/newport-crib) is solid Brown Maple, and each finish is a different color on that wood. Look at the photo for each finish on the product page before you order.',
  ],
  sections: [
    {
      h2: 'Does the finish change the wood?',
      paragraphs: [
        'A finish is the color on the wood. The Newport Crib is made from solid Brown Maple, so the wood stays the same and only the look changes.',
        'The finishes listed for the Newport Crib are:',
      ],
      list: {
        ordered: false,
        items: [
          'Natural',
          'Almond',
          'Asbury Brown',
          'Carbon',
          'Earthtone',
          'Ebony',
          'Harvest',
          'Manchester',
          'Michaels Cherry',
          'Sandstone',
        ],
      },
    },
    {
      h2: 'How will the crib look as it grows with your child?',
      paragraphs: [
        'The Newport Crib converts to a toddler bed and then a full-size (double) bed, so the finish goes with your child through each stage. Choose a color you can picture in a bigger kid\'s room as well as a nursery.',
      ],
      table: {
        caption: 'How will the crib look as it grows with your child',
        head: ['Stage', 'What changes'],
        rows: [
          [
            'Crib',
            'The mattress sits in one of three positions',
          ],
          [
            'Toddler bed',
            'The crib converts to a toddler bed',
          ],
          [
            'Full-size bed',
            'The toddler bed converts to a full-size bed',
          ],
        ],
      },
    },
    {
      h2: 'Where do you deliver?',
      paragraphs: [
        'We ship to PA, NJ and MD. Contact us for shipping in other states.',
        'White Glove delivery includes assembly. Curbside delivery is drop-off only, with no assembly.',
      ],
    },
  ],
  faq: [
    {
      q: 'Can I see a finish before I order?',
      a: 'Each finish has its own photo on the product page. If you want help choosing, use Get Personal Assistance and we reply the same or next business day.',
    },
    {
      q: 'Does a different finish change the wood?',
      a: 'No. The wood is solid Brown Maple, and the finish is only the color on it.',
    },
    {
      q: 'Does the Newport Crib convert to a bed?',
      a: 'Yes. It converts to a toddler bed and then to a full-size (double) bed.',
    },
  ],
  related: [
    {
      label: 'Newport Crib',
      href: '/product/newport-crib',
    },
    {
      label: 'All cribs',
      href: '/products/cribs',
    },
    {
      label: 'Finishes',
      href: '/finishes',
    },
  ],
  images: [
    {
      src: '/images/guides/sample-choosing-a-crib-finish/hero.jpg',
      alt: 'Newport Crib in the Harvest finish',
      width: 1120,
      height: 928,
    },
    {
      src: '/images/guides/sample-choosing-a-crib-finish/figure-1-newport-crib-0-v2.jpg',
      alt: 'Newport Crib in the Natural finish',
      width: 1120,
      height: 928,
      caption: 'The Newport Crib in the Natural finish.',
      afterSection: 1,
    },
  ],
  ogImage: {
    src: '/images/guides/sample-choosing-a-crib-finish/og.jpg',
    alt: 'Social preview: Newport Crib in the Harvest finish',
    width: 1200,
    height: 630,
  },
  sources: [],
};

export default guide;
