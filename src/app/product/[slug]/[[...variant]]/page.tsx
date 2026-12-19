import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  getProductBySlug,
  getAllProductSlugs,
  getInventory,
  getPreviewDraftInventory,
  getPreviewDraftBySlug,
  isPreviewBuild,
} from '@/lib/content';
import { formatPriceApprox } from '@/lib/format';
import { categoryToSlug } from '@/lib/categories';
import {
  truncate,
  stripSiteSuffix,
  productJsonLd,
  breadcrumbJsonLd,
  absoluteUrl,
  jsonLdScript,
} from '@/lib/seo';
import { galleryImagesFor } from '@/lib/images';
import { humanizeWood, stainLabel, variantLabel } from '@/lib/labels';
import { resolveVariant, variantPathsFor, variantHref, productCanonicalPath } from '@/lib/variants';
import { TYPED_TITLE_NAMES, productTitleName } from '@/lib/product-title';
import { CRIB_SEO, CRIB_SEO_TITLES } from '@/lib/crib-seo';
import {
  DESCRIPTION_LINKS,
  PAGE_BASE_TITLES as FIRST_RECS_BASE_TITLES,
  PAGE_H1_NAMES,
  SUMMARY_BY_SLUG,
  hasFirstRecsLinks,
} from '@/lib/first-recs';
import ProductGuideLinks from '@/components/product/ProductGuideLinks';
import ProductRelatedLinks from '@/components/product/ProductRelatedLinks';
import { collectionToSlug, getProductsInCollection } from '@/lib/collections';
import { GUIDE_LINKS } from '@/lib/first-recs';
import { productRelatedLinks } from '@/lib/internal-links';
import ProductConfigurator from '@/components/product/ProductConfigurator';
import ProductFactBlock from '@/components/product/ProductFactBlock';
import { productFactLines } from '@/lib/product-fact-block';
import VisibleProductGrid from '@/components/products/VisibleProductGrid';
import DraftMarker from '@/components/product/DraftMarker';
import type { ReactNode } from 'react';

// Unknown slugs - and unknown wood/finish segments - 404 instead of rendering
// an empty shell, or the default configuration, with HTTP 200.
export const dynamicParams = false;

/** Split body copy into paragraphs and auto-link standard phrases (same on every PDP). */
function renderProductDescription(text: string, slug?: string): ReactNode {
  const paragraphs = text
    .split(/\n\n+/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  return paragraphs.map((para, i) => (
    <p key={i}>{linkifyProductCopy(para, slug)}</p>
  ));
}

const LINK_RULES: { re: RegExp; href: string }[] = [
  { re: /Get Personal Assistance/g, href: '/contact' },
  { re: /Safety page/g, href: '/safety' },
];

function linkifyProductCopy(text: string, slug?: string): ReactNode[] {
  // Build match list of non-overlapping standard phrases
  type Hit = { start: number; end: number; href: string; label: string };
  const hits: Hit[] = [];
  const rules = [...LINK_RULES, ...((slug && DESCRIPTION_LINKS[slug]) || [])];
  for (const { re, href } of rules) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      hits.push({ start: m.index, end: m.index + m[0].length, href, label: m[0] });
    }
  }
  hits.sort((a, b) => a.start - b.start);
  const picked: Hit[] = [];
  let cursor = 0;
  for (const h of hits) {
    if (h.start < cursor) continue;
    picked.push(h);
    cursor = h.end;
  }
  if (!picked.length) return [text];

  const nodes: ReactNode[] = [];
  let i = 0;
  let key = 0;
  for (const h of picked) {
    if (h.start > i) nodes.push(text.slice(i, h.start));
    nodes.push(
      <Link key={`l-${key++}`} href={h.href} className="product-inline-link">
        {h.label}
      </Link>,
    );
    i = h.end;
  }
  if (i < text.length) nodes.push(text.slice(i));
  return nodes;
}

type Params = { slug: string; variant: string[] };

/**
 * Every product, every wood, and every finish that is distinct from its wood.
 *
 * ~800 pages rather than 73. A finish is a real URL a customer can send to
 * someone and a Merchant <g:link> can land on: /product/bloomington
 * /cherry_wood/antique_slate renders that exact configuration in the server
 * HTML, instead of every finish sharing one URL behind a ?stain= parameter
 * applied after hydration. For search, every variant page canonicalises to
 * the base /product/<slug> (Pricing App #55), and only the base is in the
 * sitemap.
 */
export function generateStaticParams(): Params[] {
  const slugs = getAllProductSlugs();
  // Mirrors the guard in build-data.mjs, but counts VISIBLE products: this one
  // reads the generated artifact, which excludes anything `hidden`. Lower it
  // deliberately when a product is withdrawn - it exists to catch a data
  // artifact that came out short, not to veto a withdrawal.
  if (slugs.length < 59) {
    throw new Error(
      `Refusing to build: only ${slugs.length} product slugs found. Run \`npm run data:build\`.`
    );
  }

  const inventory = getInventory();
  const params: Params[] = [];
  for (const slug of slugs) {
    const configurations = inventory.filter(i => i.slug === slug);
    for (const variant of variantPathsFor(configurations)) {
      // The `variant` key must be present even when empty: an optional
      // catch-all matches zero segments as [], not as an absent param.
      params.push({ slug, variant });
    }
  }

  if (isPreviewBuild()) {
    const draftInventory = getPreviewDraftInventory();
    const seen = new Set(slugs);
    const draftSlugs = [...new Set(draftInventory.map(i => i.slug).filter((x): x is string => Boolean(x)).filter(x => !seen.has(x)))];
    for (const slug of draftSlugs) {
      const configurations = draftInventory.filter(i => i.slug === slug);
      for (const variant of variantPathsFor(configurations)) {
        params.push({ slug, variant });
      }
    }
  }
  return params;
}

/** Shared resolution so metadata and the page cannot disagree about validity. */
function load(slug: string, variant: string[] | undefined) {
  const product = getProductBySlug(slug) ?? (isPreviewBuild() ? getPreviewDraftBySlug(slug) : null);
  if (!product) return null;
  const resolved = resolveVariant(product.configurations, variant);
  if (!resolved) return null;

  const config =
    product.configurations.find(c => c.wood === resolved.wood) ?? product.configurations[0];
  const stain =
    (resolved.stain && config.stains.find(s => s.name === resolved.stain)) ||
    config.stains.find(s => s.inStock) ||
    config.stains[0];

  return { product, resolved, config, stain };
}

/**
 * Base-page <title> overrides: #387 crib SEO titles win over the first-recs
 * titles. Page only; feed.xml titles do not read either map (SYNC-1).
 */
const PAGE_BASE_TITLES: Readonly<Record<string, string>> = { ...FIRST_RECS_BASE_TITLES, ...CRIB_SEO_TITLES };

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug, variant } = await params;
  const data = load(slug, variant);
  if (!data) return { title: 'Product not found', robots: { index: false } };

  const { product, resolved, stain } = data;
  const primary = product.configurations[0];
  const displayName = PAGE_H1_NAMES[slug] ?? productTitleName(slug, product.productName);

  // Stored titles already end in "— Heirloom Cribs and More" (all 73 of them),
  // so the layout's "%s | Heirloom Cribs & More" template would double it.
  // A typed name ("Arched Top Crib") wins over the stored title ("Arched
  // Top"), so the base page's <title> and og:title match its H1.
  // #387: crib SEO titles and descriptions (page only; feed.xml titles unchanged).
  const cribSeo = CRIB_SEO[slug];
  const baseTitle = PAGE_BASE_TITLES[slug] ?? TYPED_TITLE_NAMES[slug] ?? stripSiteSuffix(primary.title || displayName);
  // Each variant gets its own title and description. Without that, 800 pages
  // would carry 73 distinct titles and read as duplicates.
  // variantLabel joins with a bullet for on-page display; a title tag reads
  // better with a comma.
  const variantName = resolved.wood
    ? variantLabel(resolved.wood, resolved.stain ?? '').replace(' • ', ', ')
    : '';
  const title = variantName ? `${displayName} in ${variantName}` : baseTitle;

  const description = resolved.wood
    ? truncate(
        `${displayName} in ${variantName}. ${primary.metaDescription || primary.description || ''}`,
        155
      )
    : cribSeo?.description ?? truncate(primary.metaDescription || primary.description, 155);

  // Search-index URL is the base product (Merchant GO 7118897871 guard 6).
  // Variant title, description and images stay specific to this finish.
  const canonical = productCanonicalPath(slug);
  const images = resolved.wood
    ? [stain?.gallery?.[0]?.url || stain?.image].filter((u): u is string => Boolean(u))
    : galleryImagesFor(product.configurations).slice(0, 4);

  return {
    title: { absolute: `${title} | Heirloom Cribs & More` },
    description,
    ...(primary.draft ? { robots: { index: false, follow: false } } : {}),
    alternates: { canonical },
    openGraph: {
      type: 'website',
      title,
      description,
      url: canonical,
      images: images.length > 0 ? images.map(src => ({ url: absoluteUrl(src) })) : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: images.length > 0 ? [absoluteUrl(images[0])] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<Params> }) {
  const { slug, variant } = await params;
  const data = load(slug, variant);
  if (!data) notFound();

  const { product, resolved } = data;
  const primary = product.configurations[0];
  const images = galleryImagesFor(product.configurations);
  const category = primary.category;
  const displayName = PAGE_H1_NAMES[slug] ?? productTitleName(slug, product.productName);
  const summary = SUMMARY_BY_SLUG[slug];

  const factLines = productFactLines(product, data.config);

  const breadcrumb = [
    { name: 'Home', path: '/' },
    { name: 'Products', path: '/products' },
    ...(category ? [{ name: category, path: `/products/${categoryToSlug(category)}` }] : []),
    { name: displayName, path: `/product/${slug}` },
    ...(resolved.wood
      ? [
          {
            name: humanizeWood(resolved.wood),
            path: variantHref(slug, resolved.wood),
          },
        ]
      : []),
    ...(resolved.stain
      ? [
          {
            name: stainLabel(resolved.stain),
            path: variantHref(slug, resolved.wood, resolved.stain),
          },
        ]
      : []),
  ];

  /*
   * Shaped for ProductCard: the relation carries `price`/`image` and the card
   * wants `minPrice`/`defaultImage`. Four, because .featured-grid is four
   * columns at this width and a second row of near-misses is not a
   * recommendation.
   */
  /*
   * The one Offer in this page's Product JSON-LD: the configuration the page
   * renders, at the price ProductConfigurator shows on first paint (the
   * resolved wood, the resolved finish when it is in stock, otherwise the
   * first in-stock finish - the same fallback the configurator applies), at
   * this landing-page URL (the pre-selected variant). A colour page names its
   * colour and carries that colour's SKU, which is the feed's g:id for the
   * same URL. HTML rel=canonical may point at the base product; JSON-LD url
   * and offers.url stay on this variant URL (Merchant GO 7118897871 guard 5).
   */
  const offer = (() => {
    const config = data.config;
    const stain =
      (resolved.stain && config.stains.find(s => s.name === resolved.stain && s.inStock !== false)) ||
      config.stains.find(s => s.inStock !== false) ||
      config.stains[0];
    const variantName = resolved.wood
      ? variantLabel(resolved.wood, resolved.stain ?? '').replace(' • ', ', ')
      : '';
    const ownImages = resolved.wood
      ? [
          ...(stain?.image ? [stain.image] : []),
          ...(stain?.gallery ?? []).map(g => g.url).filter(u => u && u !== stain?.image),
        ]
      : [];
    return {
      name: variantName ? `${displayName} in ${variantName}` : displayName,
      path: variantHref(slug, resolved.wood, resolved.stain),
      sku: config.sku ?? primary.sku,
      priceDollars: (Number(config.basePrice) || 0) + (Number(stain?.priceAddition) || 0),
      inStock: config.stains.some(s => s.inStock !== false),
      images: (ownImages.length > 0 ? ownImages : images).slice(0, 6),
    };
  })();

  // #56: collection, sibling cribs and conversion guides on crib and kit pages.
  const collectionName = primary.collection ?? null;
  const relatedLinks = productRelatedLinks({
    slug,
    category,
    collection: collectionName ? { name: collectionName, slug: collectionToSlug(collectionName) } : null,
    collectionPieces: collectionName ? getProductsInCollection(collectionName) : [],
    // The #387 guide block already links these on the two first-recs pages.
    skipHrefs: hasFirstRecsLinks(slug) ? new Set(GUIDE_LINKS.map(l => l.href)) : undefined,
  });

  const isPreview = isPreviewBuild();
  const relatedProducts = (primary.related ?? []).slice(0, 4).map(r => ({
    slug: r.slug,
    productName: r.productName,
    category: r.category,
    minPrice: r.price,
    defaultImage: r.image,
  }));
  const liveRelatedSlugs = new Set(relatedProducts.map(r => r.slug));
  const packageRelated = (primary.packageRelated ?? []).filter(
    r => !r.slug || !liveRelatedSlugs.has(r.slug)
  );

  return (
    <div className="container product-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            productJsonLd({
              name: offer.name,
              path: offer.path,
              description: truncate(primary.description || primary.metaDescription, 300),
              images: offer.images,
              sku: offer.sku,
              priceDollars: offer.priceDollars,
              inStock: offer.inStock,
            })
          ),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbJsonLd(breadcrumb)) }}
      />

      {/* Dev data only: a draft has no row in any production artifact. */}
      {primary.draft && <DraftMarker slug={slug} isPreview={isPreview} />}

      <nav aria-label="Breadcrumb" className="breadcrumb">
        <ol>
          {breadcrumb.map((crumb, i) => (
            <li key={crumb.path}>
              {i === breadcrumb.length - 1 ? (
                <span aria-current="page">{crumb.name}</span>
              ) : (
                <Link href={crumb.path}>{crumb.name}</Link>
              )}
            </li>
          ))}
        </ol>
      </nav>

      {/*
        The name and the description are built here, on the server, and handed
        to the configurator to POSITION.

        Both used to be siblings of it, stacked centred above the grid. They
        belong to the layout it owns - the name sits above the photograph on a
        phone and beside it on a desktop, the description ends the decision
        column - but neither needs client JS, and the description especially
        should not: it is split into paragraphs and given real inline <Link>s
        below, and that work stays in the server component this way.
      */}
      <ProductConfigurator
        productName={displayName}
        configurations={product.configurations}
        slug={slug}
        title={
          /* The page's h1. It was previously an <h2 className="headline-xl">
             with no h1 anywhere on the page, so the visual hierarchy
             contradicted the semantic one. */
          <h1 className="product-title">{displayName}</h1>
        }
        description={
          primary.description ? (
            <div className="product-description">
              {renderProductDescription(primary.description, slug)}
            </div>
          ) : null
        }
        initialWood={resolved.wood ?? data.config.wood}
        initialStain={resolved.stain}
        isPreview={isPreview}
      />

      {summary && (
        <section className="product-fact-block product-summary" aria-label="Summary">
          <p className="product-fact-line">{linkifyProductCopy(summary, slug)}</p>
        </section>
      )}

      <ProductFactBlock lines={factLines} />

      {hasFirstRecsLinks(slug) && <ProductGuideLinks />}

      {relatedLinks && <ProductRelatedLinks {...relatedLinks} />}

      {/*
        "Complete the set" - the matching family, rendered here rather than
        inside the configurator on purpose.

        ProductCard is a server component, and deliberately so: its analytics
        attribution lives in data attributes precisely so that a listing does
        not hydrate. Rendering it from inside the client configurator would
        undo that. VisibleProductGrid is the thin client shell that applies
        the PostHog de-listing filter and nothing else.
      */}
      {(relatedProducts.length > 0 || packageRelated.length > 0) && (
        <section className="product-bottom product-related" aria-labelledby="complete-the-set">
          <h2 id="complete-the-set" className="label-caps product-bottom-head">
            Complete the set
          </h2>
          {relatedProducts.length > 0 && <VisibleProductGrid products={relatedProducts} />}
          {packageRelated.length > 0 && (
            <div className="featured-grid package-related-grid">
              {packageRelated.map(item => (
                <article
                  key={item.sku || item.name}
                  className="featured-card package-related-card"
                >
                  <div className="featured-card-img">
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element -- package preview thumbnail.
                      <img src={item.image} alt={item.alt || item.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    ) : isPreview ? (
                      <span className="package-related-pending">Photo pending</span>
                    ) : (
                      <span className="material-symbols-outlined product-card-placeholder" aria-hidden="true">
                        crib
                      </span>
                    )}
                  </div>
                  <div className="featured-card-body">
                    <span className="product-card-category">{item.category || 'Collection piece'}</span>
                    <h3>{item.name}</h3>
                    <p className="price">
                      Starting at {formatPriceApprox(item.price)}
                      {isPreview && item.priceFlag ? (
                        <span className="price-flag-badge price-flag-badge--sm">{item.priceFlag}</span>
                      ) : null}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {primary.extendedDescription && (
        <section className="product-extended">
          <h2 className="headline-md">Details</h2>
          <p className="body-md">{primary.extendedDescription}</p>
        </section>
      )}
    </div>
  );
}
