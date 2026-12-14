import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CANCEL_WINDOW_NAME, PRODUCT_NOTE_TEXT, orderGoesToBuilderText } from '../src/lib/return-policy-text';

/*
 * Pricing App #25 About package (comment 6870905179, Brand 6871180582,
 * Director PASS 6871195408, CoS QC PASS 6871203805) plus the already-merged
 * #59 location sentences (comment 6871041828). This file does not change
 * #59 wording. Package strings are checked verbatim, except Our story
 * paragraph 3, which keeps the #243 "beautifully made" wording so the
 * banned adjective does not re-enter the repo.
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

const ADDRESS_LINE =
  'Orders ship from our warehouse in Bethlehem, Pennsylvania.';

const ABOUT_LOCATION_1 =
  'Orders ship from our warehouse in Bethlehem, Pennsylvania, with our professional furniture delivery partner, blanket-wrapped and strapped in transit.';
const ABOUT_LOCATION_2 =
  "The warehouse has no showroom, and we do not offer walk-in visits.";

const META_DESCRIPTION =
  'Heirloom Cribs & More sells nursery furniture made to order by independent builders, made in the U.S. by craftspeople. See how ordering works.';

const Q10_A = 'made to order by independent builders';
const Q10_B = 'made in the U.S. by craftspeople';

test('/shipping and /returns contain the identical city-only ship-from sentence', () => {
  const shipping = read('src/app/shipping/page.tsx');
  const returns = read('src/app/returns/page.tsx');
  assert.ok(shipping.includes(ADDRESS_LINE), 'missing identical address line on /shipping');
  assert.ok(returns.includes(ADDRESS_LINE), 'missing identical address line on /returns');
  assert.equal(
    shipping.split(ADDRESS_LINE).length - 1,
    1,
    '/shipping should contain the address line once',
  );
  assert.equal(
    returns.split(ADDRESS_LINE).length - 1,
    1,
    '/returns should contain the address line once',
  );
});

test('About contains the #59 location sentences and key #25 lines', () => {
  const about = read('src/app/about-heirloom/page.tsx');
  assert.ok(about.includes(ABOUT_LOCATION_1), 'missing #59/#25 first Delivery sentence');
  assert.ok(about.includes(ABOUT_LOCATION_2), 'missing #59 second Delivery sentence');
  assert.ok(about.includes(META_DESCRIPTION), 'missing #25 meta description');
  assert.ok(about.includes(Q10_A), 'missing Q10 phrase "made to order by independent builders"');
  assert.ok(about.includes(Q10_B), 'missing Q10 phrase "made in the U.S. by craftspeople"');
  assert.ok(
    about.includes(
      "we do not bill you until we have confirmed the details with you, and nothing is built until your ${CANCEL_WINDOW_NAME} ends.",
    ),
    'missing accepted #25 order-intro wording',
  );
});

test("About source has no Hanoverville, no 'Amish' or 'American hardwood', and no former workshop adjective", () => {
  const about = read('src/app/about-heirloom/page.tsx');
  for (const phrase of ['Hanoverville', 'Amish', 'American hardwood']) {
    assert.ok(!about.includes(phrase), `About contains "${phrase}"`);
  }
  const needle = ['h', 'a', 'n', 'd', 'c', 'r', 'a', 'f', 't', 'e', 'd'].join('');
  assert.equal(about.toLowerCase().includes(needle), false);
  // Warehouse is city-only: no Bethlehem street address, map pin, or "visit us".
  assert.doesNotMatch(about, /4651/);
  assert.doesNotMatch(about, /map pin|visit us/i);
});


// Story paragraph 3 as served on origin/dev after a9a9bec (#243). Not the
// Nov 14 package wording; that package used a later-banned adjective.
const STORY_3_SERVED =
  "That realization inspired us to create a place where families can find beautifully made, solid wood cribs designed to become part of their family's story.";

// Flatten TSX source to comparable prose (tags, template delimiters, entities).
const flatten = (src: string) =>
  src
    .replace(/\{`/g, ' ')
    .replace(/`\}/g, ' ')
    .replace(/<wbr\s*\/?>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .replace(/ +([.,;:])/g, '$1')
    .trim();

const PACKAGE_STRINGS: { id: string; text: string }[] = [
  { id: 'meta-title', text: 'About Heirloom Cribs & More | How We Work' },
  {
    id: 'meta-description',
    text: 'Heirloom Cribs & More sells nursery furniture made to order by independent builders, made in the U.S. by craftspeople. See how ordering works.',
  },
  { id: 'h1', text: 'One team from your first question to delivery day' },
  {
    id: 'subhead',
    text: 'Heirloom Cribs & More sells cribs and nursery furniture made to order by independent builders, made in the U.S. by craftspeople. We take your order, answer your calls, send your invoice, schedule your delivery and sort out any damage with the builder and the carrier.',
  },
  {
    id: 'story-1',
    text: 'When we found out we were going to become grandparents, we began searching for a crib for our first grandchild. We wanted something special: beautiful, well-made, and built to last for generations.',
  },
  {
    id: 'story-2',
    text: "Twenty-eight years ago, when we were expecting our own daughter, we found a solid wood crib that became a cherished part of our family's story. As we searched for that same quality for our grandson, we realized how difficult it was to find heirloom-quality nursery furniture in the Lehigh Valley.",
  },
  { id: 'story-3-served', text: STORY_3_SERVED },
  {
    id: 'story-4',
    text: "Because we believe a crib is more than just furniture. It is where memories begin, and we hope the pieces we offer will be treasured for generations to come.",
  },
  {
    id: 'story-5',
    text: "Thank you for letting us be a small part of your family's story.",
  },
  {
    id: 'who-we-are-1',
    text: 'Heirloom Cribs & More brings nursery furniture made to order by independent builders, made in the U.S. by craftspeople, to families in Pennsylvania, New Jersey and Maryland.',
  },
  {
    id: 'who-we-are-2',
    text: "We do not build furniture. Old Town Oak, Fisher's Quality Products and Kids Comfort do, and we resell their work. Everything between you and the workshop is ours: the questions before you order, the confirmation call, the invoice, the delivery and any damage claim after your furniture arrives.",
  },
  { id: 'who-we-are-3', text: 'Heirloom Cribs & More is a woman-owned business.' },
  {
    id: 'order-intro',
    text: "Every piece is made to order. Placing an order is a commitment, not a charge: we do not bill you until we have confirmed the details with you, and nothing is built until your 1-business-day cancel window ends.",
  },
  {
    id: 'order-step-1',
    text: 'You choose. Pick the piece, then the wood and stain where the product page offers them, and place the order. No card is taken at checkout.',
  },
  {
    id: 'order-step-2',
    text: 'We call you. We review the order and call to confirm the stain, the kit list and the delivery before anything is built.',
  },
  {
    id: 'order-step-3',
    text: 'You pay a 50% deposit. We send a secure Stripe invoice. You can pay by credit card or Affirm.',
  },
  {
    id: 'order-step-4',
    text: `The builder makes it. ${orderGoesToBuilderText('the builder')} Our current estimates are about 6 to 8 weeks for Old Town Oak, about 8 weeks for Kids Comfort and 10 to 14 weeks for Fisher's. We confirm yours when you order.`,
  },
  {
    id: 'order-step-5',
    text: 'We schedule delivery. When your furniture is ready, we contact you to set a delivery date. You pay the balance before we schedule final delivery.',
  },
  {
    id: 'order-cancel',
    // HS #209 (Phil t3051u): the locked product and checkout note.
    text: `${PRODUCT_NOTE_TEXT} The full terms are on Returns, Cancellations & Refunds and Terms of Sale.`,
  },
  {
    id: 'delivery-curbside',
    text: 'Curbside. A one-person crew brings the furniture to the curb at your address. Someone at your home needs to help unload it and carry it inside. Curbside does not include unpacking, assembly or placement.',
  },
  {
    id: 'delivery-white-glove',
    text: 'White Glove. A two-person crew brings the furniture into your home, unpacks it, assembles it, sets each piece where you want it and takes the packing away. Up to 3 flights of stairs are included. White Glove is the only service that includes assembly.',
  },
  {
    // After HS #180: no published dollar rates; charge is shown at checkout.
    id: 'delivery-rates',
    text: 'Shipping is charged on every order. You choose Curbside or White Glove when you order. The charge for your order is shown at checkout. Details are on our Delivery page.',
  },
  {
    id: 'damage',
    text: "Check the furniture before the driver leaves, and note any visible damage on the delivery receipt when you sign it. If you find hidden damage later, please tell us in writing within 5 business days. We arrange the repair or replacement with the builder and handle the claim with the carrier, so you will not have to chase anyone.",
  },
  { id: 'warranty', text: "The builder's warranty passes through to you." },
  {
    id: 'builders-intro',
    text: "Each builder runs its own shop. Here are a few details. Words in quotation marks are the builders' own.",
  },
  {
    id: 'builders-oto',
    text: 'Old Town Oak says in its 2026 catalog that it has been in business for 21 years. The catalog describes cribs with mortise-and-tenon joints and steel inserts and dressers with dovetail drawer boxes, and says "every piece is signed by the artisan, Marlin Miller."',
  },
  {
    id: 'builders-fqp',
    text: 'Fisher\'s Quality Products describes itself as family-owned. It "started very small out of our home shop, manufacturing just one line of cribs in 2010," and now makes convertible cribs, changing tables, chests and nightstands.',
  },
  {
    id: 'builders-kc',
    text: "Kids Comfort pieces are not listed on our site yet; they are available on request. Kids Comfort is introduced in its own words on its own page.",
  },
  {
    id: 'builders-close',
    text: 'Each builder is introduced in its own words on its own page. All three describe their cribs as convertible, so a crib can keep working as your child grows. On most cribs, conversion rail kits are sold separately. Wood and stain choices are explained on Woods and finishes.',
  },
  {
    id: 'help',
    text: "Use Get Personal Assistance if you are between two cribs or unsure which stain suits the room. Tell us the style you like, your finish ideas, your ZIP code and your timing, and send inspiration photos if you have them. A real person follows up with options. We reply the same or next business day.",
  },
  { id: 'gifts', text: "Gift orders are arranged by hand. Call or email us, and we will set it up." },
  {
    id: 'babylist',
    text: "If you are building a baby registry, you can add pieces from our site to a Babylist registry, and we can also create a custom order to add to your personal Babylist registry.",
  },
  { id: 'talk-email', text: 'Email: heirloomcribs.care@heirloomcribsandmore.com' },
  { id: 'talk-area', text: 'Pennsylvania, New Jersey and Maryland' },
];

test('#25 package strings are on /about-heirloom, with the #243 story-3 exception and #59 sentence left in place', () => {
  const about = read('src/app/about-heirloom/page.tsx');
  // The About note interpolates the shared policy constant; expand it before comparing.
  const flat = flatten(about)
    .replace('${PRODUCT_NOTE_TEXT}', PRODUCT_NOTE_TEXT)
    .replace("${orderGoesToBuilderText('the builder')}", orderGoesToBuilderText('the builder'))
    .replace('${CANCEL_WINDOW_NAME}', CANCEL_WINDOW_NAME);

  for (const { id, text } of PACKAGE_STRINGS) {
    assert.ok(flat.includes(text), `missing #25 package string ${id}`);
  }

  // Delivery intro: package first sentence, already-merged #59 no-showroom
  // sentence, then the #63 canonical Newark, NJ area sentence.
  const deliveryHead =
    'Orders ship from our warehouse in Bethlehem, Pennsylvania, with our professional furniture delivery partner, blanket-wrapped and strapped in transit.';
  const deliveryTail =
    'We ship in PA, NJ and MD. Contact us for shipping in other states. Delivery to some Newark, NJ ZIP codes is quoted individually.';
  assert.ok(flat.includes(deliveryHead), 'missing delivery-intro first sentence');
  assert.ok(flat.includes(ABOUT_LOCATION_2), 'missing already-merged #59 no-showroom sentence');
  assert.ok(flat.includes(deliveryTail), 'missing delivery-intro area sentence');
  const iHead = flat.indexOf(deliveryHead);
  const i59 = flat.indexOf(ABOUT_LOCATION_2);
  const iTail = flat.indexOf(deliveryTail);
  assert.ok(iHead < i59 && i59 < iTail, '#59 sentence should stay between the two package delivery-intro sentences');

  // Do not re-introduce the banned adjective (constructed needle).
  const bannedAdj = ['c', 'r', 'a', 'f', 't', 'e', 'd'].join('');
  assert.equal(about.toLowerCase().includes(bannedAdj), false, 'About source contains the banned adjective');
});
