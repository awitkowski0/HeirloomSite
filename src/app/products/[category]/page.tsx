import type { Metadata } from 'next';
import { socialMeta } from '@/lib/social-meta';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  assertNoOrphanedCategories,
  getCategories,
  getTaxonomyNodes,
  getTaxonomyNodeBySlug,
  getProductsForNode,
} from '@/lib/content';
import { itemListJsonLd, breadcrumbJsonLd, collectionPageJsonLd, jsonLdScript } from '@/lib/seo';
import { TAXONOMY } from '@/lib/taxonomy';
import CategoryPills from '@/components/products/CategoryPills';
import ShopBrowser from '@/components/shop/ShopBrowser';
import { toShopItems } from '@/lib/shop';
import ListingAnalytics from '@/components/products/ListingAnalytics';
import CribHub from '@/components/products/CribHub';
import { HUB_INTRO } from '@/lib/crib-hub-copy';
import { CRIBS_H1, CRIBS_META, CRIBS_TITLE } from '@/lib/s2a-home-cribs-copy';

export const dynamicParams = false;

export function generateStaticParams() {
  /*
   * Every LIVE node, parent and child alike, at a flat URL.
   *
   * A declared category with nothing in it is pruned by getTaxonomy(), so an
   * unstocked Clothing or Toys never becomes a route, a sitemap entry or an
   * empty page for a crawler to find. It starts existing the day something
   * declares that category.
   */
  assertNoOrphanedCategories();
  return getTaxonomyNodes().map(n => ({ category: n.slug }));
}

/** The declared parent of a node, for breadcrumbs. Null for a top-level one. */
function parentOf(slug: string) {
  return TAXONOMY.find(top => (top.children ?? []).some(c => c.slug === slug)) ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category: slug } = await params;
  const node = getTaxonomyNodeBySlug(slug);
  if (!node) return { title: 'Category not found', robots: { index: false } };

  if (slug === 'cribs') {
    return {
      title: { absolute: CRIBS_TITLE },
      description: CRIBS_META,
      alternates: { canonical: `/products/${slug}` },
      ...socialMeta({ path: `/products/${slug}`, title: CRIBS_TITLE, description: CRIBS_META }),
    };
  }

  return {
    title: node.name,
    description: node.description,
    alternates: { canonical: `/products/${slug}` },
    ...socialMeta({ path: `/products/${slug}`, title: node.name, description: node.description }),
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category: slug } = await params;
  const node = getTaxonomyNodeBySlug(slug);
  if (!node) notFound();

  const products = getProductsForNode(slug);
  const allCribsCount =
    node.count - (node.children ?? []).filter(c => c.slug === 'mini-cribs').reduce((n, c) => n + c.count, 0);
  const categories = getCategories();
  const parent = parentOf(slug);

  const crumbs = [
    { name: 'Home', path: '/' },
    { name: 'Products', path: '/products' },
    ...(parent ? [{ name: parent.name, path: `/products/${parent.slug}` }] : []),
    { name: node.name, path: `/products/${slug}` },
  ];

  return (
    <div className="container products-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(itemListJsonLd(products, `/products/${slug}`)),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbJsonLd(crumbs)) }}
      />
      {slug === 'cribs' && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLdScript(
              collectionPageJsonLd({ name: CRIBS_H1, description: CRIBS_META, path: '/products/cribs' })
            ),
          }}
        />
      )}

      <header className="page-header">
        {parent && (
          <p className="label-caps text-on-surface-variant">
            <Link href={`/products/${parent.slug}`}>{parent.name}</Link>
          </p>
        )}
        <h1 className="headline-lg text-primary">{slug === 'cribs' ? CRIBS_H1 : node.name}</h1>
        {slug === 'cribs' ? (
          <p className="body-lg text-on-surface-variant ch-intro">{HUB_INTRO}</p>
        ) : (
          <p className="body-lg text-on-surface-variant">{node.description}</p>
        )}
      </header>

      <CategoryPills categories={categories} activeSlug={parent?.slug ?? slug} />

      {/*
        A parent offers its children before its products. Someone landing on
        "Cribs" is choosing between the full range and the minis, and the grid
        below still shows the whole branch for anyone who would rather just
        look.

        Wide screens only: on a phone the cribs page is just the gallery (see
        .subcategory-nav--desktop-only in globals.css).
      */}
      {node.children && node.children.length > 0 && (
        <nav
          className="subcategory-nav subcategory-nav--desktop-only"
          aria-label={`${node.name} subcategories`}
        >
          {/*
            CoS decision on #207 (Phil t2993u: tiles never change): the cribs
            hub keeps the "All Cribs" tile as it looks on live. It links to the
            hub itself, /products/cribs, so it skips the /products/all-cribs
            redirect. The tile has no active or selected style.
          */}
          {slug === 'cribs' && (
            <Link href="/products/cribs" className="subcategory-card">
              <span className="body-lg">All Cribs</span>
              <span className="label-caps text-on-surface-variant">
                {/* Same count as the live tile: the Cribs node without its Mini Cribs child. */}
                {allCribsCount} {allCribsCount === 1 ? 'piece' : 'pieces'}
              </span>
            </Link>
          )}
          {node.children.map(child => (
            <Link key={child.slug} href={`/products/${child.slug}`} className="subcategory-card">
              <span className="body-lg">{child.name}</span>
              <span className="label-caps text-on-surface-variant">
                {child.count} {child.count === 1 ? 'piece' : 'pieces'}
              </span>
            </Link>
          ))}
        </nav>
      )}

      {/*
        The same grid on every node. The cribs used to get the finish browser
        (GalleryBrowser, one tile per finish); the grid's light / dark wood
        filter now does that job, and swaps each card to a finish of that tone.
      */}
      <section aria-label={`${node.name} products`}>
        <ShopBrowser items={toShopItems(products)} priorityCount={3} />
        <ListingAnalytics />
      </section>

      {/* #387: the one canonical crib hub carries the long-form guide and FAQ. */}
      {slug === 'cribs' && <CribHub />}
    </div>
  );
}
