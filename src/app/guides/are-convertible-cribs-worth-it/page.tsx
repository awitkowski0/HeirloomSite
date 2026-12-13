import type { Metadata } from 'next';
import Link from 'next/link';
import { standaloneGuideArticleJsonLd } from '@/lib/standalone-guide-schema';
import { breadcrumbJsonLd, jsonLdScript } from '@/lib/seo';
import '../guides.css';

/*
 * Static guide from the Soro article on HPA PR #479
 * (content-share/soro-articles/are-convertible-cribs-worth-it.md,
 * content-share/soro-bundle blob 07ac04606e3d54ca63a615c51841581418ebd990,
 * Brand/banned-word check passed after the Soro copy fix, 7:32 AM ET).
 * Body wording is the source text as given. Brand-host links were written
 * as site paths. Do not edit text that was inside quote marks (none here).
 *
 * Hero: byte-for-byte copy of the featured catalogue photo
 * public/data/products/French Country Crib (Slat Style Front)/french_country_crib_slat_style_front_0.jpg
 * (live: https://heirloomcribsandmore.com/data/products/French%20Country%20Crib%20(Slat%20Style%20Front)/french_country_crib_slat_style_front_0.jpg),
 * a real French Country Crib (Slat Style Front) product photo, Natural finish.
 * Not an AI image.
 */
const PATH = '/guides/are-convertible-cribs-worth-it';
const TITLE = 'Are Convertible Cribs Worth It for Your Family?';
const DESCRIPTION =
  'Are convertible cribs worth it? See when solid hardwood, planned conversion kits, and lasting design make the investment practical for families over time.';
const HERO_SRC = '/images/guides/are-convertible-cribs-worth-it/french-country-crib-slat-style-front-natural.jpg';
const HERO_ALT =
  'French Country crib with a slat-style front, in a Natural finish, from Heirloom Cribs & More';
const CRUMBS = [
  { name: 'Home', path: '/' },
  { name: 'Guides', path: '/guides' },
  { name: TITLE, path: PATH },
] as const;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: {
    title: `${TITLE} | Heirloom Cribs & More`,
    description: DESCRIPTION,
    url: PATH,
    type: 'article',
    images: [{ url: HERO_SRC, width: 1120, height: 1128, alt: HERO_ALT }],
  },
};

export default function AreConvertibleCribsWorthItPage() {
  return (
    <div className="container doc-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            standaloneGuideArticleJsonLd({ slug: 'are-convertible-cribs-worth-it', headline: TITLE, description: DESCRIPTION, image: HERO_SRC })
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbJsonLd([...CRUMBS])) }}
      />
      <nav aria-label="Breadcrumb" className="guide-breadcrumb">
        <ol>
          <li>
            <Link href="/">Home</Link>
          </li>
          <li>
            <Link href="/guides">Guides</Link>
          </li>
          <li aria-current="page">{TITLE}</li>
        </ol>
      </nav>
      <h1 className="headline-xl">{TITLE}</h1>
      <figure className="doc-hero">
        {/* eslint-disable-next-line @next/next/no-img-element -- serve the original catalogue photo as-is, not recompressed. */}
        <img src={HERO_SRC} alt={HERO_ALT} width={1120} height={1128} />
      </figure>
      <p className="body-lg doc-lede">
        A nursery crib is one of the few pieces of furniture your child will use every day from the beginning. That makes the question, <strong>are convertible cribs worth it</strong>, more practical than trendy. The right answer depends on the crib’s construction, the conversion plan, and whether you are buying furniture built to remain in your home after the nursery years.
      </p>
      <p>
        A convertible crib can be an excellent long-term purchase. It can also become an expensive crib with unused parts if the family moves, changes design preferences, or never purchases the needed conversion kit. The value is not automatic. It comes from choosing a well-built system and understanding what each stage requires before production begins.
      </p>
      <hr className="doc-rule" />
      <h2 className="headline-md">Are Convertible Cribs Worth It? Start With the Furniture Itself</h2>
      <p>
        A convertible crib is designed to change as a child grows. Most full-size models begin as a crib, then convert to a toddler bed and later to a full-size bed. Depending on the builder and design, the full-size configuration may use the crib’s headboard and footboard, while a separately purchased bed frame or rails complete the setup.
      </p>
      <p>
        That flexibility sounds simple, but it only matters if the original piece is worth keeping. A crib made with veneer over particle board may not hold up through being taken apart more than once, through moves, or through years of everyday use. Hardware can loosen, finish can chip, and the furniture may not feel appropriate in a child’s room a decade later.
      </p>
      <p>
        A newly built solid hardwood convertible crib is different. Brown maple hardwood, for example, has the density and stability needed for furniture that is set up, converted, and used over many years. Solid wood joinery, substantial rails, and a carefully applied finish support the practical promise behind a multi-stage crib. This is why construction should be considered before the number of configurations.
      </p>
      <p>
        The conversion is the benefit. The hardwood crib is the foundation.
      </p>
      <hr className="doc-rule" />
      <h2 className="headline-md">The Real Value Is Spread Across Several Years</h2>
      <p>
        A standard crib may serve a family well for roughly two to three years before a toddler bed or twin bed becomes necessary. A convertible crib can extend that timeline considerably. Instead of replacing the central furniture piece in stages, you retain a familiar headboard, coordinated finish, and design that already belongs in the room.
      </p>
      <p>
        For parents creating a first nursery, this can make budgeting more predictable. The initial purchase is higher than many entry-level cribs, but it is not necessarily a short-term nursery expense. It is a piece of bedroom furniture intended to carry forward.
      </p>
      <p>
        There is also an aesthetic advantage. A well-proportioned panel crib, arched crib, or traditional slat crib can look appropriate in a nursery without looking overly juvenile later. When it becomes a full-size bed, the silhouette should still work alongside a nightstand, dresser, or chest. Choosing a timeless design is often more useful than selecting a theme tied to one season of childhood.
      </p>
      <p>
        That said, a convertible crib does not eliminate every future furniture purchase. Your child will still need a mattress appropriate for the next stage, and a full-size bed setup may require a box spring, foundation, or platform support based on the builder’s specifications. The crib changes purpose, but planning continues.
      </p>
      <hr className="doc-rule" />
      <h2 className="headline-md">Conversion Kits Are Not an Optional Detail</h2>
      <p>
        The most common frustration with convertible cribs is not the crib itself. It is discovering years later that the required conversion kit is unavailable, discontinued, or is no longer offered in the same finish.
      </p>
      <p>
        A conversion kit is often sold separately because families do not need toddler rails or full-size bed rails on day one. That arrangement can be sensible, but it requires a decision. If you know you want to use every stage, purchasing the required kit with the crib is usually the most reliable path. The parts are made for that specific design, ordered in the <Link href="/finishes" className="doc-link">same finish</Link>, and kept with the crib until they are needed.
      </p>
      <p>
        Before placing an order, confirm exactly what is included in each configuration. Ask whether the toddler stage needs one guard rail or two, whether the full-size stage requires side rails and support slats, and whether a mattress support or foundation is included. Product-specific guidance matters because conversion requirements vary by builder and crib style.
      </p>
      <p>
        It is also wise to store unused components carefully. Keep rails, hardware, conversion instructions, and labeled bags together in a dry area. A missing bolt or misplaced support bracket can turn a <Link href="/how-conversion-works" className="doc-link">straightforward conversion</Link> into a difficult replacement search years later.
      </p>
      <h3>Plan for the Full-Size Stage Now</h3>
      <p>
        The full-size bed stage is where a convertible crib earns much of its value, but it is also where room dimensions matter most. A nursery that comfortably holds a crib and changing table may need to be rearranged once the bed is longer and wider. Consider where a dresser, reading chair, toy storage, and door swing will be when your child is older.
      </p>
      <p>
        If you expect to move within a few years, think about the next home as well. A full-size bed is versatile and familiar, but the room still needs enough clearance to function comfortably.
      </p>
      <hr className="doc-rule" />
      <h2 className="headline-md">When a Convertible Crib May Not Be the Best Choice</h2>
      <p>
        A convertible crib is not the right answer for every family. If you expect to use the crib for multiple children close in age, you may need it to remain a crib longer than your first child needs a bed. In that case, a separate toddler or twin bed for the older child could be the more practical arrangement.
      </p>
      <p>
        It may also be less compelling if you prefer to redesign bedrooms frequently. Some families enjoy updating furniture as children develop their own tastes. Others want a consistent set of solid wood pieces that can be refreshed with bedding, paint, rugs, and artwork. Neither approach is wrong, but they lead to different buying decisions.
      </p>
      <p>
        Budget deserves an honest place in the discussion, too. A quality hardwood convertible crib costs more upfront because the materials, labor, finishing, and long-term construction are different from mass-produced furniture. It makes sense when that initial investment fits your household plan. It is not a reason to stretch beyond what feels comfortable simply to avoid a future purchase.
      </p>
      <hr className="doc-rule" />
      <h2 className="headline-md">What to Look for in a Long-Term Crib System</h2>
      <p>
        First, confirm that the crib is newly built, and ask which current CPSC and ASTM crib standards the builder follows. Older hand-me-down cribs may not meet those standards, and that still matters even when the desired look is traditional.
      </p>
      <p>
        Next, look beyond a product photo. Ask what the furniture is actually made from. Solid hardwood is not the same as a thin hardwood veneer applied over composite material. The distinction affects durability, repairability, weight, and the way the piece handles years of use. Heirloom Cribs & More focuses on newly built solid hardwood furniture, never veneer over particle board, because a multi-stage crib should be able to meet the demands placed on it.
      </p>
      <p>
        Then confirm finish and component availability. Made-to-order furniture gives families meaningful choices in stain, paint color, hardware, and silhouette, but those choices should be reviewed carefully. A personal order review can verify the selected finish, the correct conversion kit list, and delivery needs before the builder begins production.
      </p>
      <p>
        Finally, think about delivery. Solid hardwood furniture is substantial. We ship to PA, NJ and MD. Contact us for shipping in other states. Curbside is drop-off only. <Link href="/faq" className="doc-link">White Glove</Link> is the only option that includes assembly. Assembly may not be available everywhere our delivery partners go, because of local limits. Please contact us for full shipping and delivery details before you order. This is not a minor detail when the furniture is heavy, custom-built, and intended to remain in place for years.
      </p>
      <hr className="doc-rule" />
      <h2 className="headline-md">A Better Way to Decide</h2>
      <p>
        Rather than asking whether a convertible crib saves money in every possible situation, ask whether it fits the way your family wants to furnish a home. If you value solid hardwood, expect to keep a classic design, and are willing to purchase and store the proper conversion components, the investment can carry well beyond the nursery.
      </p>
      <p>
        Choose the crib you will be glad to see in a child’s room years from now, then make sure its rails, finish, delivery plan, and next-stage requirements are confirmed before it is built. That attention at the beginning gives the furniture its best chance to become part of the family memories it was purchased to hold.
      </p>
    </div>
  );
}
