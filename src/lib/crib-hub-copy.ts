/**
 * Pricing App #387 (P0 SEO rollout, Phil GO t2987u): the long-form copy on the
 * one canonical crib hub, /products/cribs. /products/all-cribs now answers a
 * permanent redirect here (next.config.ts), so this page is the only crib hub.
 *
 * Facts only from this repo: builder names and origins (#25 Q10 / HOLD-1:
 * "Amish and craft builder" wording is approved, but never that every builder
 * is Amish), lead times (src/lib/builders.ts), finishes (product data), the
 * order steps (/about-heirloom) and the exact SHIPTO-1 sentence. No safety
 * standard is claimed here; /safety carries the attributed wording.
 * The FAQ strings feed the visible FAQ and the FAQPage JSON-LD alike.
 */

export const SHIPTO_1 = 'We ship to PA, NJ and MD. Contact us for shipping in other states.';

export interface HubSection {
  id: string;
  heading: string;
  paragraphs: readonly string[];
}

export const CRIB_HUB_SECTIONS: readonly HubSection[] = [
  {
    id: 'why-solid-hardwood',
    heading: 'Why a solid hardwood convertible crib',
    paragraphs: [
      'A convertible crib is the first piece of nursery furniture most families buy, and it is the one that stays in the house the longest. It starts as a crib for a newborn, then changes shape as your child grows: a toddler bed, a day bed on most models, and finally a full-size bed. Because the same frame is taken apart and rebuilt at each stage, the wood and the joinery matter more than they would on a piece that never moves.',
      'Every crib on this page is built in solid hardwood. The cribs we list are made in brown maple, a dense hardwood that takes stain evenly and holds screws well through repeated conversions. There is no particleboard or veneer-over-fiberboard frame to wear out at the joints. That is the reason families choose a hardwood crib: one frame that can serve several children, or move with one child from the nursery to a first big bed.',
    ],
  },
  {
    id: 'builders',
    heading: 'Our Amish and craft builders',
    paragraphs: [
      'Heirloom Cribs & More is a reseller, not a factory. We work with a small group of Amish and craft builders, and each one builds your piece to order after you choose it. We introduce each builder in its own words on its builder page, so you can read where your crib comes from before you order.',
      'Old Town Oak makes most of the cribs on this page, including the Addison, Newport, Mackenzie, French Country and West Lake collections and the Mini Newport. Old Town Oak furniture is made in the USA, and its cribs are sold here with dressers, chests and nightstands from the same collections, so a whole nursery can share one wood and one stain.',
      "Fisher's Quality Products makes seven of our cribs: the Arched Top, Bloomington, Darlington, Hudson, Mission, Moyerton and Princeton. Fisher's pieces are made in PA, in Quarryville, Pennsylvania, where the shop began with one line of cribs in 2010.",
      'Kids Comfort is the third builder we resell. Kids Comfort furniture is made in the USA, and its builder page explains its solid wood construction in its own words. If you are interested in a Kids Comfort crib that is not listed here, contact us and we will tell you what can be ordered.',
    ],
  },
  {
    id: 'woods-and-finishes',
    heading: 'Woods and finishes',
    paragraphs: [
      'Every crib here is listed in brown maple, and the finish is yours to choose. Old Town Oak cribs come in ten stains: Natural, Almond, Asbury Brown, Carbon, Earthtone, Ebony, Harvest, Manchester, Michaels Cherry and Sandstone. Fisher\u2019s cribs come in eleven: Antique Slate, Driftwood, Frost, Fruitwood, Harvest, MX, Natural, Provincial, Seely, Smoke and Washington.',
      'Use the light and dark wood filter above to see each crib in a finish of that tone, then open a product page to see every stain photographed on that model. Stain on maple varies a little from board to board, which is part of the character of real wood. If you are planning dressers or nightstands to sit with the crib, order them in the same stain from the same builder so the pieces read as one set.',
    ],
  },
  {
    id: 'conversion',
    heading: 'How the conversion stages work',
    paragraphs: [
      'Most of our cribs are 4-in-1 designs. Old Town Oak cribs convert from a crib to a toddler bed, which Old Town Oak says can also be used as a day bed, and then to a full-size bed. With Fisher\u2019s, one conversion kit makes a toddler bed or a day bed, and a full-size bed conversion kit adds bed rails, slats and hardware for the last stage.',
      'On most cribs the conversion kits are sold separately, and each product page lists the kits made for that model. Kits are built for a specific crib, so order them for the model you own rather than as a generic part. Many families add the kits to the same order so the rails are cut and stained with the crib; others add them later when their child is ready. Our guide to conversion kit compatibility covers what to confirm before you order a kit on its own.',
      'The Mini Newport is the compact option: a smaller crib in solid brown maple that comes with a 24-by-40-inch mattress, 3 inches thick, with a twin bed conversion sold separately. It suits a smaller room or a second sleep space at a grandparent\u2019s house.',
    ],
  },
  {
    id: 'ordering-and-delivery',
    heading: 'Made to order, delivered in PA, NJ and MD',
    paragraphs: [
      'Every piece is made to order. Lead times are estimates that we confirm when you order: Old Town Oak about 6 to 8 weeks, Kids Comfort about 8 weeks, and Fisher\u2019s 10 to 14 weeks. If you are working toward a due date, tell us your target month before you order and we will help you plan.',
      'After you place an order, we call to confirm the stain, the conversion kits and the delivery. Nothing is charged until you pay the deposit invoice for 50% of the order; once it is paid, we place the order with the builder and the build begins. When your furniture is ready, we contact you to schedule delivery.',
      SHIPTO_1 +
        ' Shipping is charged separately and depends on the delivery method. Curbside delivery brings your order to the curb. White Glove delivery brings it inside and assembles it; assembly is included only with White Glove.',
    ],
  },
];

export interface HubFaq {
  question: string;
  answer: string;
}

export const CRIB_HUB_FAQ: readonly HubFaq[] = [
  {
    question: 'What is a convertible crib?',
    answer:
      'A convertible crib starts as a crib and converts to larger beds as your child grows. Most of our cribs are 4-in-1 designs that become a toddler bed, a day bed and a full-size bed with the conversion kits made for that model.',
  },
  {
    question: 'Are these cribs solid hardwood?',
    answer:
      'Yes. Every crib on this page is listed in brown maple, a solid hardwood, with the stain you choose. Each product page names the wood and finishes for that model.',
  },
  {
    question: 'Who builds the cribs?',
    answer:
      "We resell cribs from Amish and craft builders. The cribs listed here come from Old Town Oak, made in the USA, and Fisher's Quality Products, made in PA. Kids Comfort, also made in the USA, is the third builder we resell.",
  },
  {
    question: 'Are conversion kits included?',
    answer:
      'On most cribs the conversion kits are sold separately. Each product page lists the kits made for that crib, and you can add them to the same order or buy them later.',
  },
  {
    question: 'How long does a made-to-order crib take?',
    answer:
      "Lead times are estimates we confirm when you order: Old Town Oak about 6 to 8 weeks, Kids Comfort about 8 weeks, and Fisher's 10 to 14 weeks.",
  },
  {
    question: 'Where do you deliver?',
    answer:
      SHIPTO_1 + ' Shipping is charged separately, and assembly is included only with White Glove delivery.',
  },
];
