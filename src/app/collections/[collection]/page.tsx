import type { Metadata } from 'next';
import Link from 'next/link';
import { socialMeta } from '@/lib/social-meta';
import { notFound, permanentRedirect } from 'next/navigation';
import {
  getCollections,
  getCollectionBySlug,
  getProductsInCollection,
  resolveLegacyCollectionSlug,
} from '@/lib/collections';
import { getCollectionIntro } from '@/lib/collection-intros';
import { FEATURED_FRENCH_COUNTRY_CRIB } from '@/lib/first-recs';
import { itemListJsonLd, breadcrumbJsonLd, jsonLdScript } from '@/lib/seo';
import ShopBrowser from '@/components/shop/ShopBrowser';
import { toShopItems } from '@/lib/shop';
import ListingAnalytics from '@/components/products/ListingAnalytics';
import CollectionFaq from '@/components/collections/CollectionFaq';
import CollectionNextSteps from '@/components/collections/CollectionNextSteps';

// Not false: a slug outside generateStaticParams still needs to run through
// the page component below, which tries resolveLegacyCollectionSlug() before
// giving up and calling notFound(). See src/lib/collections.ts.
export const dynamicParams = true;

export function generateStaticParams() {
  return getCollections().map(c => ({ collection: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ collection: string }>;
}): Promise<Metadata> {
  const { collection: slug } = await params;
  const collection = getCollectionBySlug(slug);
  if (!collection) return { title: 'Collection not found', robots: { index: false } };

  const intro = getCollectionIntro(slug);
  if (intro) {
    return {
      title: { absolute: intro.title },
      description: intro.metaDescription,
      alternates: { canonical: `/collections/${slug}` },
      ...socialMeta({
        path: `/collections/${slug}`,
        title: intro.title,
        description: intro.metaDescription,
      }),
    };
  }

  const description =
    `The ${collection.name} collection: ${collection.count} pieces made to order by independent builders, ` +
    'designed to furnish a nursery as one range.';

  return {
    title: `${collection.name} Collection`,
    description,
    alternates: { canonical: `/collections/${slug}` },
    ...socialMeta({
      path: `/collections/${slug}`,
      title: `${collection.name} Collection`,
      description,
    }),
  };
}

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ collection: string }>;
}) {
  const { collection: slug } = await params;
  const collection = getCollectionBySlug(slug);
  if (!collection) {
    const productSlug = resolveLegacyCollectionSlug(slug);
    if (productSlug) permanentRedirect(`/product/${productSlug}`);
    notFound();
  }

  const products = getProductsInCollection(collection.name);
  const intro = getCollectionIntro(slug);

  return (
    <div className="container products-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(itemListJsonLd(products, `/collections/${slug}`)),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            breadcrumbJsonLd([
              { name: 'Home', path: '/' },
              { name: 'Collections', path: '/collections' },
              { name: collection.name, path: `/collections/${slug}` },
            ])
          ),
        }}
      />

      <header className="page-header">
        <h1 className="headline-lg text-primary">{intro ? intro.h1 : collection.name}</h1>
        {intro ? (
          <div className="collection-intro">
            {intro.introParagraphs.map(paragraph => (
              <p key={paragraph.slice(0, 48)} className="body-lg text-on-surface-variant">
                {paragraph}
              </p>
            ))}
            <p className="body-md text-on-surface-variant collection-intro-links">
              {intro.links.map((link, index) => (
                <span key={link.href}>
                  {index > 0 ? ' · ' : null}
                  <Link href={link.href} className="doc-link">
                    {link.label}
                  </Link>
                </span>
              ))}
            </p>
            {slug === 'french-country' && (
              <>
                {/* #387: the slat-style crib is the primary crib; the rest of the
                    range is linked in the body, not only through the cards. */}
                <p className="body-md text-on-surface-variant collection-intro-featured">
                  {FEATURED_FRENCH_COUNTRY_CRIB.lead}{' '}
                  <Link
                    href={`/product/${FEATURED_FRENCH_COUNTRY_CRIB.slug}`}
                    className="doc-link"
                  >
                    {FEATURED_FRENCH_COUNTRY_CRIB.label}
                  </Link>.
                </p>
                <ul className="collection-intro-products" aria-label="French Country products">
                  {products
                    .filter(p => p.slug !== FEATURED_FRENCH_COUNTRY_CRIB.slug)
                    .map(p => (
                      <li key={p.slug}>
                        <Link href={`/product/${p.slug}`} className="doc-link">
                          {p.productName}
                        </Link>
                      </li>
                    ))}
                </ul>
              </>
            )}
          </div>
        ) : (
          <p className="body-lg text-on-surface-variant">
            The full {collection.name} range — {collection.count} pieces designed to sit
            together in one room.
          </p>
        )}
      </header>

      <section aria-label={`${collection.name} products`}>
        <ShopBrowser items={toShopItems(products)} />
        <ListingAnalytics />
      </section>

      {/* #58: answer-first FAQ (FAQPage JSON-LD from the same strings); #56: guide and collection links. */}
      <CollectionFaq slug={slug} name={collection.name} />
      <CollectionNextSteps otherCollections={getCollections().filter(c => c.slug !== slug)} />
    </div>
  );
}
