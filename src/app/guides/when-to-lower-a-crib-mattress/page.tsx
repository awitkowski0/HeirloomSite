import type { Metadata } from 'next';
import Link from 'next/link';
import { standaloneGuideArticleJsonLd } from '@/lib/standalone-guide-schema';
import { breadcrumbJsonLd, jsonLdScript } from '@/lib/seo';
import '../guides.css';

/* Static guide copied word for word from the approved ARTICLE-v5.md (Phil t3528u, 27 Dec 2026). */
const PATH = '/guides/when-to-lower-a-crib-mattress';
const TITLE = "When to Lower a Crib Mattress, and How to Do It";
const DESCRIPTION = "When to lower a crib mattress: highest for a newborn, middle before sitting up, lowest before standing. AAP guidance plus a quick one-wrench how-to video.";
const VIDEO_SRC = '/images/guides/when-to-lower-a-crib-mattress/when-to-lower-a-crib-mattress.mp4';
const HERO_SRC = '/images/guides/when-to-lower-a-crib-mattress/when-to-lower-a-crib-mattress-poster.webp';
const HERO_ALT = "Newport solid wood convertible crib in a nursery, shown with the mattress at its highest setting";
const CRUMBS = [
  { name: 'Home', path: '/' },
  { name: 'Guides', path: '/guides' },
  { name: TITLE, path: PATH },
] as const;

const VIDEO_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "VideoObject",
  "name": "How to Lower a Crib Mattress on a Solid Wood Crib",
  "description": "A one-minute guide to the three mattress heights on a solid wood convertible crib, when the American Academy of Pediatrics suggests each change, and how to move the mattress support with one Allen wrench. Shown on the Newport Crib.",
  "duration": "PT56S",
  "contentUrl": "https://heirloomcribsandmore.com/images/guides/when-to-lower-a-crib-mattress/when-to-lower-a-crib-mattress.mp4",
  "thumbnailUrl": "https://heirloomcribsandmore.com/images/guides/when-to-lower-a-crib-mattress/when-to-lower-a-crib-mattress-poster.webp",
  "uploadDate": "2026-12-27"
};

const FAQ_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "When should I lower my baby's crib mattress?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Lower it before your baby can sit up, and move it to the lowest setting before your baby learns to pull up to stand. The American Academy of Pediatrics ties each change to what your baby can do, not to a set age."
      }
    },
    {
      "@type": "Question",
      "name": "What height should a crib mattress be for a newborn?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "The highest setting. The American Academy of Pediatrics notes that the highest level saves strain on your back while your newborn is still relatively immobile."
      }
    },
    {
      "@type": "Question",
      "name": "What is the lowest crib mattress setting for?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "The lowest setting is for a baby who can pull up to stand. It keeps the rail high enough that your child is less likely to climb or fall out. Follow your crib's own instructions for the exact position."
      }
    },
    {
      "@type": "Question",
      "name": "How do I lower the mattress on a solid wood crib?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Take the baby out first, lift out the mattress, and remove the connector bolts that hold the mattress support. Move the support to the lower set of inserts, replace the bolts, and tighten every one before the mattress goes back in."
      }
    },
    {
      "@type": "Question",
      "name": "When should my child stop sleeping in a crib?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "When your child can climb out or reaches 35 inches tall, whichever comes first. At that point, a convertible crib can become a toddler bed, a day bed, or a full bed."
      }
    }
  ]
};

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: PATH,
    type: 'article',
    images: [{ url: HERO_SRC, width: 1080, height: 1920, alt: HERO_ALT }],
  },
};

export default function WhenToLowerACribMattressPage() {
  return (
    <div className="container doc-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            standaloneGuideArticleJsonLd({ slug: 'when-to-lower-a-crib-mattress', headline: TITLE, description: DESCRIPTION, image: HERO_SRC })
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbJsonLd([...CRUMBS])) }}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(VIDEO_JSON_LD) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(FAQ_JSON_LD) }} />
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
      <p className="body-lg doc-lede">Lower a crib mattress before your baby can sit up, and move it to the lowest setting before your baby learns to pull up to stand. That is the guidance from the American Academy of Pediatrics (AAP), and it ties each change to what your baby can do rather than a date on the calendar. On most solid wood cribs, including the Newport and the Old Town Oak cribs we carry, the height changes with one wrench and a few minutes. The video below shows each step on the Newport Crib.</p>
      <figure className="doc-hero">
        <video
          src={VIDEO_SRC}
          poster={HERO_SRC}
          preload="metadata"
          controls
          playsInline
          width={1080}
          height={1920}
          aria-label={HERO_ALT}
          style={{ display: 'block', width: '100%', maxWidth: 420, height: 'auto', margin: '0 auto' }}
        />
      </figure>
      <h2 className="headline-md">Why a solid wood crib makes this easy</h2>
      <p>A solid hardwood crib is made to stay with your family for years. Under the mattress sits an adjustable mattress support. That is the term the federal crib standard and the AAP use for the platform the mattress rests on, and your crib's instructions may call it the mattress spring or crib spring. On the Newport, the support sets the mattress at three heights. Later, the same crib converts to a toddler bed with a three-quarter guard rail, then a day bed, and then a full bed.</p>
      <h2 className="headline-md">When to lower the mattress</h2>
      <h3>Newborn: the highest setting</h3>
      <p>In the newborn weeks, you lift your baby in and out of the crib many times a day. The AAP says: "You will likely want to keep it at the highest level while your newborn is relatively immobile and you are coming and going frequently because it will allow you to save a good deal of strain on your back."</p>
      <p>Source: <a href="https://www.healthychildren.org/English/ages-stages/baby/sleep/Pages/suitable-sleeping-sites.aspx" className="doc-link">AAP, HealthyChildren.org, "Suitable Sleeping Sites: Safe at Night &amp; Naptime"</a></p>
      <h3>Before sitting up: the middle setting</h3>
      <p>Any day now, your baby will sit up on their own. The AAP says: "Before your baby can sit, lower the mattress of the crib to the level where he cannot fall out either by leaning against the side or by pulling himself over it."</p>
      <p>On a crib with three heights, we suggest the middle setting for this stage. That is our suggestion, not an AAP or manual setting. The test that matters is the AAP's: your baby should not be able to lean or pull over the side.</p>
      <p>Source: <a href="https://www.healthychildren.org/English/safety-prevention/at-home/Pages/Make-Babys-Room-Safe.aspx" className="doc-link">AAP, HealthyChildren.org, "Make Baby's Room Safe: Parent Checklist"</a></p>
      <h3>Before standing: the lowest setting</h3>
      <p>The AAP says: "Set the mattress at its lowest position before your child learns to stand." The Newport assembly instructions say the same in warning 8: when your child can pull to a standing position, set the mattress to its lowest position and take out large toys that could serve as steps.</p>
      <h3>Time for the next bed</h3>
      <p>When your child can climb out or reaches 35 inches tall, the crib has done its job. The Newport instructions and the AAP both name that point. A convertible crib is ready for its next stage as a toddler bed, a day bed, or a full bed.</p>
      <h2 className="headline-md">How to lower the mattress</h2>
      <p>It is a one-wrench job. On the Newport, the Allen wrench and the full instructions are in the pouch attached to the underside of the mattress spring. On Old Town Oak cribs, our Old Town Oak page notes that the tool and hardware kit comes standard attached to every crib spring. Pick a calm afternoon rather than a rushed bedtime.</p>
      <ol className="doc-list">
        <li>Take your baby out of the crib first. The Newport instructions say: "NEVER adjust spring level while baby is in the crib."</li>
        <li>Lift out the mattress.</li>
        <li>Use the Allen wrench to remove the four connector bolts and lock washers that hold the mattress support.</li>
        <li>Move the support to the inserts for the new height.</li>
        <li>Replace the bolts and lock washers, and tighten all four.</li>
        <li>Set the mattress back in, and check that every bolt is snug.</li>
        <li>Put the wrench and the instructions back in the pouch for next time.</li>
      </ol>
      <p>If a bolt, a lock washer, or the wrench is missing, stop and reach out to us before you go on. The Newport instructions say not to use the crib if any parts are missing, broken, or cracked. Other solid wood cribs can use different hardware or a different number of heights. Always follow the instructions that came with your crib.</p>
      <h2 className="headline-md">Where to go next</h2>
      <p>See the <Link href="/product/newport-crib" className="doc-link">Newport Crib page</Link> for its woods and stains, and our <Link href="/guides/crib-conversion-kit-compatibility-checks" className="doc-link">Crib Conversion Kit Compatibility Checks</Link> guide before you plan the next bed. Whenever a question comes up about the height, the stages, or the conversion kits, our family at Heirloom Cribs &amp; More is happy to help.</p>
      <h2 className="headline-md">Sources</h2>
      <ul className="doc-list" style={{ overflowWrap: "anywhere" }}>
        <li>Newport Crib product page, https://heirloomcribsandmore.com/product/newport-crib (solid hardwood, 4-in-1 convertible, three adjustable mattress positions).</li>
        <li>Newport Crib Assembly Instructions, sources/Newport-Manual.pdf: Step 3 (four 1/4" x 1" connector bolts, lock washers, Allen wrench provided, three metal inserts), Steps 5 and 6 (conversions), warnings 3, 7, 8 and 14.</li>
        <li>Wrench and instructions pouch on the underside of the Newport mattress spring: Phil Witkowski, t3507u, Dec 26, 2026.</li>
        <li>Old Town Oak tool and hardware kit attached to every crib spring: heirloomcribsandmore.com Old Town Oak page, How it's built (as quoted on the live guide "How to Clean a Wooden Crib", read Dec 27, 2026).</li>
        <li>"Mattress support": ASTM F1169 sections 5.7.2.1 and 5.7.2.2 (16 CFR 1219); AAP, "How to Choose a Safe Crib for Your Baby".</li>
        <li>AAP, HealthyChildren.org, "Make Baby's Room Safe: Parent Checklist" and "Suitable Sleeping Sites", fetched Dec 26, 2026.</li>
      </ul>
    </div>
  );
}
