import type { Metadata } from 'next';
import Link from 'next/link';
import { getBrowsableProducts, getShowroom, getInventory } from '@/lib/content';
import { variantHref } from '@/lib/variants';
import { webSiteJsonLd, jsonLdScript } from '@/lib/seo';
import { resolveFeature, indexByProductName } from '@/lib/showroom';
import HomeHero from '@/components/home/HomeHero';
import ProvenanceBand from '@/components/home/ProvenanceBand';
import StyleCards from '@/components/home/StyleCards';
import FeaturedProducts from '@/components/home/FeaturedProducts';
import RoomSection from '@/components/marketing/RoomSection';
import { roomImagesFor } from '@/lib/room-images';
import JourneyStep from '@/components/home/JourneyStep';
import JourneyPoints from '@/components/home/JourneyPoints';
import BrandSketch from '@/components/marketing/BrandSketch';
import { SHIPPING_METHODS, SHIPPING_LIMIT_NOTE } from '@/lib/order-terms';
import { HOME_TITLE, HOME_META } from '@/lib/s2a-home-cribs-copy';
import '@/styles/home.css';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
  title: { absolute: HOME_TITLE },
  description: HOME_META,
  openGraph: { title: HOME_TITLE, description: HOME_META, url: '/' },
  twitter: { title: HOME_TITLE, description: HOME_META },
};

/**
 * Server component, statically prerendered.
 *
 * Every child here is a server component too. One 'use client' or one
 * useSearchParams() in this tree flips the route to dynamic without failing
 * the build, which would quietly undo the migration's SEO work - watch the
 * route table, not just the exit code.
 */
export default function HomePage() {
  const showroom = getShowroom();
  const inventory = getInventory();
  const byName = indexByProductName(inventory);

  // The hero's detail crops come from a real catalogue photograph rather than
  // a placeholder, so the wood shown is wood we actually sell.
  /*
   * The Mission crib in Natural, which is what the hero photography shows.
   *
   * 'Mission', not 'Mission Style' - the same stale name that emptied
   * StyleCards also left the hero with no detail image. `resolveFeature`
   * already prefers Natural and falls back to the first in-stock stain, so the
   * link cannot point at a finish that is not for sale.
   */
  const detailSource = resolveFeature({ productName: 'Mission', stainName: 'Natural' }, byName);
  const detail =
    detailSource?.image
      ? {
          slug: detailSource.slug,
          image: detailSource.image,
          name: detailSource.productName,
          // Deep link to the exact configuration rather than the bare product
          // page, so the finish in the photograph is the finish that loads.
          href: variantHref(detailSource.slug, detailSource.wood, detailSource.stainName),
        }
      : null;

  const heroImage = showroom?.slides?.[0]?.image ?? '/data/products/showroom/showroom_0.jpg';

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(webSiteJsonLd()) }}
      />

      <HomeHero detail={detail} heroImage={heroImage} />
      <ProvenanceBand />

      {/*
        Everything below the banner is the buying journey, in order.
        
        The four steps are the page's structure rather than a band summarising
        it: a made-to-order shop's hardest job on a homepage is explaining the
        SEQUENCE - no card at checkout, an invoice later, weeks of building -
        and a visitor who does not know that misreads the whole thing. Step 01
        carries the products, so the journey is where the shopping happens
        rather than a detour around it.
      */}
      <div className="home-journey">
        <JourneyStep
          n="01"
          title="Choose and Customize"
          lead="Pick the silhouette first; the hardwood and the finish follow. Conversion kits for the toddler bed and full-size bed are listed on each product page."
        >
          <FeaturedProducts />
          {/* One room photo per piece that has one, linking to the piece. */}
          <RoomSection
            id="home-rooms-heading"
            label="Pieces in a room"
            items={getBrowsableProducts().flatMap(p =>
              roomImagesFor(p.slug)
                .slice(0, 1)
                .map(room => ({ ...room, href: `/product/${p.slug}`, name: p.productName })),
            )}
          />
          <StyleCards inventory={inventory} />
          <div className="journey-sketches">
            <BrandSketch
              src="/images/brand/crib-room-placement.jpg"
              alt="Sketch of a crib in a nursery"
              width={1728}
              height={1152}
              sizes="(max-width: 1199px) 100vw, 1140px"
            />
          </div>
        </JourneyStep>

        <JourneyStep
          n="02"
          title="Confirm Order"
          lead="Nothing is charged when you place an order. We read it, check the details with you, and only then ask for anything."
        >
          <JourneyPoints
            points={[
              'No card is taken at checkout — the order is a commitment, not a charge.',
              'We call to confirm the stain, the kit list, and the delivery before anything is built.',
              'A secure Stripe invoice follows within 48 hours of your order. A minimum 50% deposit begins production.',
            ]}
          />
        </JourneyStep>

        <JourneyStep
          n="03"
          title="Made to Order"
          lead={<>Every piece is made to order. <Link href="/timeline">Lead times</Link> are estimates that we confirm when you order: Old Town Oak about 6–8 weeks, Kids Comfort about 8 weeks, and Fisher&rsquo;s 10–14 weeks.</>}
        >
          <JourneyPoints
            points={[
              'We’ll collect the remaining balance before we schedule final delivery.',
            ]}
          />
        </JourneyStep>

        <JourneyStep
          n="04"
          title="Delivered to Your Nursery"
          lead={<>You choose Curbside or White Glove when you order. Shipping is charged separately, and assembly comes only with White Glove. See our <Link href="/shipping">Delivery page</Link> for the areas we serve.</>}
        >
          {/*
            Named from SHIPPING_METHODS but deliberately UNPRICED: delivery is
            quoted at checkout, where the destination is known. The tiers still
            come from the constant the checkout charges from so the two cannot
            drift apart on what is on offer.
          */}
          <JourneyPoints
            points={[
              ...SHIPPING_METHODS.map(m => `${m.name} — ${m.description}`),
              SHIPPING_LIMIT_NOTE,
            ]}
          />
        </JourneyStep>
      </div>
    </>
  );
}
