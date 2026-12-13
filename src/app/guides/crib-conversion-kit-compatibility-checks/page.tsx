import type { Metadata } from 'next';
import Link from 'next/link';
import { standaloneGuideArticleJsonLd } from '@/lib/standalone-guide-schema';
import { breadcrumbJsonLd, jsonLdScript } from '@/lib/seo';
import '../guides.css';

/*
 * Static guide from Soro article f447066e
 * (https://app.trysoro.com/articles/f447066e-d6a7-4c36-a796-70f50f9305c8,
 * copied word for word from the live Soro copy, 9 Dec 2026).
 * One change: the sentence naming the builders was shortened to
 * "we offer newly built solid hardwood furniture." Same edit is made in Soro.
 * Brand-host links were written as site paths.
 *
 * Hero: byte-for-byte copy of the featured catalogue photo
 * public/data/products/Addison Crib/addison_crib_0.jpg
 * (live: https://heirloomcribsandmore.com/data/products/Addison%20Crib/addison_crib_0.jpg),
 * a real Addison Crib product photo. Not an AI image.
 */
const PATH = '/guides/crib-conversion-kit-compatibility-checks';
const TITLE = 'Crib Conversion Kit Compatibility Checks';
const DESCRIPTION =
  'Crib conversion kit compatibility depends on the exact crib model, hardware, and rail design. Learn what to confirm before you order hardwood furniture.';
const HERO_SRC = '/images/guides/crib-conversion-kit-compatibility-checks/addison-crib.jpg';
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

export default function CribConversionKitCompatibilityChecksPage() {
  return (
    <div className="container doc-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            standaloneGuideArticleJsonLd({ slug: 'crib-conversion-kit-compatibility-checks', headline: TITLE, description: DESCRIPTION, image: HERO_SRC })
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
        A convertible crib can serve your family well beyond the nursery, but crib conversion kit compatibility is decided long before your child is ready for a toddler or full-size bed. The right kit is not a general accessory you can choose later by color or by a similar-looking crib. It is a set of parts built for one specific crib design.
      </p>
      <p>
        That detail matters when you are investing in solid hardwood furniture meant to stay in your home for years. A conversion that fits correctly preserves the proportions, finish, and purpose of the original piece. A kit selected by guesswork can leave you with rails, hardware, or slats that simply do not work together.
      </p>
      <hr className="doc-rule" />
      <h2 className="headline-md">Why crib conversion kit compatibility is so specific</h2>
      <p>
        Convertible cribs are often described in broad stages: crib, toddler bed, and full-size bed. Those stages are helpful, but they do not tell you which components fit your crib. Compatibility comes down to the builder, the exact collection or model, the crib&apos;s dimensions, the rail profile, and the hardware locations built into that design.
      </p>
      <p>
        Two cribs can have the same finish and a similar shape while using different attachment points. Even two pieces from the same builder may require different full-size bed rails because the headboard width, post style, or side-rail system is different. A standard crib and a mini crib also use different dimensions, so their conversion components are not interchangeable.
      </p>
      <p>
        This is why a listing that says a kit fits a particular builder is only a starting point. The model name and the intended conversion stage still need to be confirmed. We would rather verify those details before production than have you store an unusable set of rails years from now.
      </p>
      <hr className="doc-rule" />
      <h2 className="headline-md">Start with the conversion path you want</h2>
      <p>
        Before choosing a crib, picture the stages you actually expect to use. Most families choose a crib that converts first to a toddler bed and then to a full-size bed. Some may use the crib stage for one child and keep the conversion parts for a younger sibling. Others know they want the crib to become a full-size bed in a guest room or a child&apos;s first big-kid room.
      </p>
      <p>
        The toddler-bed stage commonly uses part of the original crib structure along with a <Link href="/how-conversion-works" className="doc-link">toddler rail or guardrail</Link>. The full-size-bed stage generally uses the crib&apos;s headboard and sometimes its footboard, plus a pair of dedicated bed rails and support components. The exact arrangement depends on the design.
      </p>
      <p>
        Ask whether the listed price includes the toddler rail, full-size rails, both, or neither. A crib may be convertible while its conversion pieces are purchased separately. That is not a drawback, but it should be clear in your plan and budget from the beginning.
      </p>
      <h3>Decide whether to order conversion pieces now</h3>
      <p>
        There are good reasons to purchase conversion components with the crib. You know they are intended for your exact model, and the builder can apply the same selected stain to the crib and the future components in the same production run. It also means the parts are on hand when the next stage arrives.
      </p>
      <p>
        Waiting can make sense if storage is tight or you are still deciding whether you will use every stage. The trade-off is that a later order may have a different production schedule. Natural hardwood and stain appearance can also vary from one production run to another. That variation is part of <Link href="/care" className="doc-link">real wood</Link>, not a defect, but ordering together gives the builder the clearest opportunity to produce a coordinated set.
      </p>
      <p>
        For a family buying a made-to-order crib as a long-term furniture piece, ordering the full kit list upfront is often the simpler route. Still, the best choice depends on your space, your budget, and how certain you are about the full-size-bed stage.
      </p>
      <hr className="doc-rule" />
      <h2 className="headline-md">The details to confirm before ordering</h2>
      <p>
        A careful review prevents most compatibility problems. Keep the product name, builder name, chosen wood, finish, and crib size together in your records. If the crib has a style name, record that too rather than relying on a photo or a broad collection description.
      </p>
      <p>
        Before your order moves into production, confirm these points with the retailer or builder:
      </p>
      <ul>
        <li>The exact crib model and whether it is a standard crib or mini crib.</li>
        <li>Each stage included in the conversion plan: toddler bed, full-size bed, or both.</li>
        <li>The precise kit names and quantities needed for that model.</li>
        <li>Whether the kit includes rails, support slats, brackets, bolts, or other required hardware.</li>
        <li>Whether the crib&apos;s headboard only, or both headboard and footboard, are used at the full-size stage.</li>
        <li>Whether all pieces will be produced in the same wood species and selected finish.</li>
      </ul>
      <p>
        These are not fussy questions. They are the practical details that turn a convertible crib from a nice idea into furniture you can use through changing routines, rooms, and milestones.
      </p>
      <p>
        Avoid buying secondhand rails or generic kits based on a similar finish or a close measurement. A set may look right and still have the wrong bolt placement, rail height, bracket system, or length. Hardware substitutions and modifications are also poor shortcuts. For current crib requirements and product-use guidance, consult the CPSC and the instructions provided with your specific furniture.
      </p>
      <p>
        If you already own a crib and are trying to find its conversion kit, begin with its original paperwork. Look for the builder name, model number, purchase date, and any labels on the crib itself. Clear photographs of the front, sides, and hardware areas can help identify the design, but they do not replace a model confirmation.
      </p>
      <hr className="doc-rule" />
      <h2 className="headline-md">How solid hardwood changes the long-term calculation</h2>
      <p>
        A conversion kit is only as useful as the furniture it supports. With solid hardwood construction, the crib&apos;s panels, posts, and rails are built to remain meaningful parts of the next bed configuration. Brown maple, for example, offers a smooth, dependable surface for a nursery piece that will see years of daily use.
      </p>
      <p>
        At Heirloom Cribs & More, we offer newly built <Link href="/builders" className="doc-link">solid hardwood furniture</Link>. These are not veneer surfaces over particle board. The conversion system is considered as part of the furniture purchase, alongside your wood, finish, crib style, and delivery plan.
      </p>
      <p>
        That approach is especially helpful when you are furnishing more than a crib. A dresser, chest, nightstand, or hutch can carry the same finish family through the nursery and into a child&apos;s room without requiring every piece to be identical. The crib may eventually become a full-size bed, while the other hardwood pieces continue serving a new purpose nearby.
      </p>
      <hr className="doc-rule" />
      <h2 className="headline-md">Keep the paperwork with the future bed in mind</h2>
      <p>
        Once your crib arrives, save the setup instructions, conversion instructions, hardware list, order confirmation, and builder information in one labeled folder. If you ordered conversion parts at the same time, label their boxes with the crib model before placing them in storage.
      </p>
      <p>
        Store hardware in its original labeled packaging whenever possible. Do not combine it with extra screws or household hardware. Years later, a small bag of bolts can be the difference between a straightforward project and an unnecessary search for replacements.
      </p>
      <p>
        When you are ready to convert the bed, bring out the instructions first. Check the parts against the list before beginning. If something seems unclear, stop and verify the model and kit rather than forcing a component into place.
      </p>
      <p>
        A well-chosen convertible crib gives your family room to grow without asking you to start over at every stage. The most reassuring purchase is not the one with the broadest promise. It is the one where every future rail, bracket, and board has a clear place from the day you order it.
      </p>
    </div>
  );
}
