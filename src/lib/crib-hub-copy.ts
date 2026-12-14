/**
 * Pricing App #387, v4 crib hub (Phil approved the v4 design, t2998u). Every
 * string here is the approved v4 copy, word for word
 * (crib-hub-research/v4/copy.json). Linked phrases are split into segments so
 * the joined text is exactly the approved paragraph.
 *
 * No FAQPage JSON-LD: the questions are plain paragraphs, not an FAQ block.
 */

export type Segment = string | { text: string; href: string };

export const segmentsText = (segments: readonly Segment[]): string =>
  segments.map(s => (typeof s === 'string' ? s : s.text)).join('');

export const HUB_INTRO =
  'Our solid hardwood cribs are made to order in brown maple by Amish and craft builders, in the stain you choose. Each 4-in-1 convertible crib grows from a crib into a toddler bed, a day bed and a full-size bed with the conversion kits made for that model.';

export const HUB_BUILDERS_HEADING = 'Our Amish and craft builders';
export const HUB_BUILDERS_SUB = 'Choose a builder to see its cribs.';

export interface HubBuilder {
  name: string;
  href: string;
  linkText: string;
  body: string;
  image: { src: string; width: number; height: number; alt: string };
}

export const HUB_BUILDERS: readonly HubBuilder[] = [
  {
    name: 'Old Town Oak',
    href: '/builders/old-town-oak',
    linkText: 'See Old Town Oak cribs',
    body: 'Old Town Oak is a furniture business in Topeka, Indiana that specializes in baby furniture. Its eight full-size cribs and the Mini Newport are listed here in solid brown maple, with dressers and nightstands from the same collections. Made in the USA.',
    image: { src: '/images/crib-hub/old-town-oak-addison-crib.webp', width: 640, height: 508, alt: 'Addison Crib by Old Town Oak' },
  },
  {
    name: "Fisher's Quality Products",
    href: '/builders/fishers-quality-products/cribs',
    linkText: "See Fisher's Quality Products cribs",
    body: "Fisher's Quality Products is based in Quarryville, Pennsylvania, and has made cribs since 2010. Its seven convertible cribs are made in PA in solid brown maple, with eleven stains to choose from.",
    image: { src: '/images/crib-hub/fishers-arched-top-crib.webp', width: 640, height: 559, alt: "Arched Top crib by Fisher's Quality Products" },
  },
  // Kids Comfort card: coming soon, once Kids Comfort cribs are listed on the site.
];

export const HUB_WHY_HEADING = 'Why solid hardwood';

export const HUB_WHY: readonly (readonly Segment[])[] = [
  [
    'A convertible crib is taken apart and rebuilt as your child grows, so the frame has to hold up to repeated assembly. Solid hardwood starts as sawn lumber rather than bonded wood particles, and that shows over time in rigidity, weight and the ability to refinish or repair. Every crib on this page is listed in solid brown maple.',
  ],
  [
    'Because it is solid wood, a hardwood crib can often be refinished instead of replaced, and it can serve more than one child. Before you order, read ',
    { text: 'why solid hardwood matters', href: '/why-hardwood' },
    ', ',
    { text: 'how 4-in-1 conversion works', href: '/how-conversion-works' },
    ' and the ',
    { text: 'conversion kit compatibility checks', href: '/guides/crib-conversion-kit-compatibility-checks' },
    ', or browse every stain on our ',
    { text: 'woods and finishes', href: '/woods-and-finishes' },
    ' page. Not sure a convertible crib is right for your family? Our guide asks ',
    { text: 'whether convertible cribs are worth it', href: '/guides/are-convertible-cribs-worth-it' },
    '.',
  ],
  ['Each crib is made to order. See the ', { text: 'timeline from order to delivery', href: '/timeline' }, '.'],
];

export const HUB_QUESTIONS_HEADING = 'Common questions';

export const HUB_QUESTIONS: readonly { q: string; a: string }[] = [
  {
    q: 'What is a convertible crib?',
    a: 'A convertible crib starts as a crib and converts to larger beds as your child grows. Most of ours are 4-in-1 designs: a crib, a toddler bed, a day bed and a full-size bed.',
  },
  {
    q: 'Are conversion kits included?',
    a: 'On most cribs the kits are sold separately, and each product page lists the kits made for that crib. The Mini Newport converts to a twin bed with the Twin Bed Conversion Kit, sold separately.',
  },
  {
    q: 'Who builds the cribs?',
    a: "Heirloom Cribs & More is a reseller, not a factory. Old Town Oak and Fisher's Quality Products build the cribs on this page, and each describes its own materials and standards on its builder page.",
  },
  {
    q: 'How long does a made-to-order crib take?',
    a: "Lead times are estimates we confirm when you order: about 6 to 8 weeks for Old Town Oak and 10 to 14 weeks for Fisher's Quality Products.",
  },
  {
    q: 'Where do you deliver?',
    a: 'Delivery is available in PA, NJ and MD, with Curbside or White Glove delivery. Shipping is charged separately, and assembly comes only with White Glove. For other states, contact us.',
  },
];

export const HUB_MORE_QUESTIONS = { text: 'See all questions', href: '/faq' };
