import type { Metadata } from 'next';
import Link from 'next/link';
import { standaloneGuideArticleJsonLd } from '@/lib/standalone-guide-schema';
import { breadcrumbJsonLd, jsonLdScript } from '@/lib/seo';
import '../guides.css';

/*
 * Static guide from Soro article 95a9a474
 * (https://app.trysoro.com/articles/95a9a474-d3b1-429c-9cf3-cf77104404d8,
 * copied word for word from the final proofed Soro copy, 21 Dec 2026).
 * Brand-host links were written as site paths.
 *
 * Hero: byte-for-byte copy of the catalogue photo
 * public/data/products/Mackenzie Crib (Slat Back)/mackenzie_crib_slat_back_0.jpg
 * (live: https://heirloomcribsandmore.com/data/products/Mackenzie%20Crib%20(Slat%20Back)/mackenzie_crib_slat_back_0.jpg),
 * a real Mackenzie Crib (Slat Back) product photo. Not an AI image.
 */
const PATH = '/guides/made-in-usa-cribs';
const TITLE = 'Made in USA Cribs Built for the Years Ahead';
const DESCRIPTION =
  'Made in USA cribs can offer solid hardwood, lasting design, and clear conversion planning. Learn what to ask before you order a nursery crib with care.';
const HERO_SRC = '/images/guides/made-in-usa-cribs/mackenzie-crib-slat-back.jpg';
const HERO_ALT = TITLE;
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

export default function MadeInUsaCribsPage() {
  return (
    <div className="container doc-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            standaloneGuideArticleJsonLd({ slug: 'made-in-usa-cribs', headline: TITLE, description: DESCRIPTION, image: HERO_SRC })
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
        A crib may be the first substantial piece of furniture you choose for your child. It will hold bedtime stories, early mornings, and the ordinary moments that become family memories. That is why many parents begin their search with made in USA crib, not simply for where they are made, but for a clearer view of the wood, construction, options, and people behind the order.
      </p>
      <p>
        A country-of-origin label alone is not able to tell you everything. Two cribs made in the United States can differ greatly in materials, how they are built, what happens when your child outgrows the crib, and whether someone helps you confirm the details before production begins. The better question is: what, specifically, are you bringing into your nursery?
      </p>
      <hr className="doc-rule" />
      <h2 className="headline-md">Why Made in USA Cribs Deserve a Closer Look</h2>
      <p>
        For families who want furniture with a longer life, material is usually the first place to look. Solid hardwood is wood through and through. Veneer over particle board is a different construction choice, often used to create a wood-look surface over an engineered core. Neither description should be left vague on a product page or during an order conversation.
      </p>
      <p>
        With a solid hardwood crib, you can ask direct questions about the species of wood, the finish, the parts included, and the available conversion path. You can also select a silhouette that belongs in your home beyond the nursery years, rather than choosing around a short-lived trend.
      </p>
      <p>
        Made-to-order furniture asks more patience of a family than pulling a carton from a warehouse shelf. In return, it gives you room to choose details before production starts. That trade-off is worth considering honestly. If you need a crib immediately, ready-to-ship furniture may be the practical answer. If you are planning ahead and want more control over the final piece, a made-to-order solid hardwood crib can be the more satisfying route.
      </p>
      <hr className="doc-rule" />
      <h2 className="headline-md">Start With the Wood, Not the Finish Photo</h2>
      <p>
        A beautiful stain can draw you in, but the construction beneath it matters more. Ask whether the crib is solid hardwood and whether the builder uses veneer or particle board. Ask which wood species are available, too. Grain, color variation, and price can differ from one species to another.
      </p>
      <p>
        At Heirloom Cribs & More, our <Link href="/product/mackenzie-crib-slat-back" className="doc-link">solid hardwood convertible cribs</Link> are built to order by Amish and craft builders. Our builders work in Pennsylvania and elsewhere in the USA. Every piece is made from real hardwood rather than veneer over particle board, so you always know exactly what you are getting.
      </p>
      <p>
        Our site photos show Brown Maple wherever possible. Depending on the builder, you may also request oak, including red or white oak, cherry, or other woods. Availability and price vary by builder, so it is wise to ask for a quote rather than assuming every wood is available in every crib style.
      </p>
      <p>
        Finish photographs are helpful, in making a color decision, but screen color can vary, and natural wood tone can show colors slightly different. Consider the room's natural light and the other furniture you intend to keep as your child grows. A warm medium finish may feel very different in a sunny room than in a room with cooler light.
      </p>
      <h3>Look for a clear answer on joinery and parts</h3>
      <p>
        You do not need to become a furniture expert to ask useful questions. A retailer should be able to explain what the crib is made of, what is included with the crib, and which pieces are separate. This becomes especially valuable with convertible designs, where the crib may need additional rails or a kit for later stages. Each store has different packages, and price can be very different based on the package. Asking MUSE or Google search for the best or lowest price may also result in results only showing limited results.
      </p>
      <p>
        It is also reasonable to ask whether the crib is newly built to current standards and to review the builder's instructions. The U.S. Consumer Product Safety Commission sets federal requirements for full-size and non-full-size baby cribs. Follow the product instructions that come with your particular crib, including the stated setup and use information.
      </p>
      <hr className="doc-rule" />
      <h2 className="headline-md">Plan the Conversion Before You Need It</h2>
      <p>
        A <Link href="/how-conversion-works" className="doc-link">4-in-1 convertible crib</Link> is intended to change as your child grows: crib, toddler bed, toddler day bed, and full-size bed. That longer use is central to its value, but only if you understand the path from the start.
      </p>
      <p>
        The most common point of confusion is assuming every later-stage component comes in the original crib box. Often, the toddler rail, full-size bed conversion kit, or both are separate items. Before ordering, confirm the exact kit list for your selected crib. Ask which parts are included now, which must be purchased separately, and whether the builder recommends obtaining <Link href="/guides/crib-conversion-kit-compatibility-checks" className="doc-link">a kit</Link> with the crib order.
      </p>
      <p>
        This is not a small detail. A discontinued style or changed hardware can complicate a conversion years later. Keeping the conversion pieces, instructions, and hardware together after your child moves beyond the crib stage can save frustration later. Treat those items as part of the furniture, not as leftover packaging.
      </p>
      <p>
        A convertible crib is not automatically the right choice for every family. Some parents prefer a simpler crib now and expect to choose a full-size bed later. Others value keeping one familiar piece through several stages. Your space, budget, and plans for future children all affect the decision. The point is to choose with the full timeline in mind, not just the nursery reveal.
      </p>
      <hr className="doc-rule" />
      <h2 className="headline-md">Questions Worth Asking Before You Place an Order</h2>
      <p>
        A premium crib should come with plain answers. Before you commit, ask about the wood species, finish, dimensions, conversion pieces, expected production timing, and delivery options. If you are coordinating a dresser, changing table, chest, or nightstand, confirm each piece separately. Furniture made to order can have its own options and timing by item.
      </p>
      <p>
        Also ask how your order will be reviewed. A personal confirmation protects against the avoidable errors that can happen with custom furniture: the wrong stain selection, a missing conversion piece, or a delivery plan that does not suit the room. Clear communication is not an extra. It is part of buying thoughtfully.
      </p>
      <p>
        For families using a registry, consider the practical side of gifts as well. Larger furniture is a meaningful group gift, and a retailer that arranges gift orders by hand can help keep the process clear for everyone involved. We can help put together a complete order for your registry's list and group purchase options.
      </p>
      <hr className="doc-rule" />
      <h2 className="headline-md">What the Order Process Should Feel Like</h2>
      <p>
        A made-to-order purchase should not feel like sending a large payment into a void. You should know what happens next and who will contact you.
      </p>
      <p>
        At Heirloom Cribs & More, the process begins when you Choose and Customize. We then Confirm Order details with you, and nothing is charged at that point. After confirmation, you receive a secure invoice and pay a minimum 50% production deposit. Your furniture moves into the build process. We contact you to arrange your delivery and balance is due before final delivery.
      </p>
      <p>
        That review gives us time to confirm the stain, conversion kit list, and delivery requirements before production begins. It is a careful process because these details matter.
      </p>
      <p>
        We ship in PA, NJ and MD. Contact us for shipping in other states. Curbside delivery is drop-off only. Crib setup is available only with White Glove delivery, and is dependent on local rules and may not be available in all areas. White Glove delivery is especially helpful when you are planning around a nursery timeline and a substantial solid-wood piece.
      </p>
      <hr className="doc-rule" />
      <h2 className="headline-md">Choose the Piece You Will Be Glad to Keep</h2>
      <p>
        The right crib is not necessarily the one with the longest list of features. It is the one whose materials are clearly described, whose conversion plan makes sense for your family, and whose ordering process gives you confidence in every detail. Ask the questions now, choose the wood and finish with care, and leave room for the years this furniture is meant to serve.
      </p>
    </div>
  );
}
