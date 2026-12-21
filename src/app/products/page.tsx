import type { Metadata } from 'next';
import { assertNoOrphanedCategories, getBrowsableProducts, getCategories } from '@/lib/content';
import { itemListJsonLd,
  jsonLdScript,
} from '@/lib/seo';
import { socialMeta } from '@/lib/social-meta';
import CategoryPills from '@/components/products/CategoryPills';
import ShopBrowser from '@/components/shop/ShopBrowser';
import { toShopItems } from '@/lib/shop';
import ListingAnalytics from '@/components/products/ListingAnalytics';
import BreadcrumbJsonLd from '@/components/seo/BreadcrumbJsonLd';

export const metadata: Metadata = {
  title: 'All Products',
  description:
    'Browse the full collection of cribs, dressers, nightstands, and nursery furniture, made to order by independent builders.',
  alternates: { canonical: '/products' },
  ...socialMeta({ path: '/products' }),
};

export default function ProductsPage() {
  /*
   * Browsable, not everything. The conversion kits and the crib mattress are
   * sold through the bundle on a crib's own page; listing them here puts a
   * $40 rail kit in the same grid as a $3,000 crib. They keep their pages,
   * their prices and their place in every bundle - see src/lib/taxonomy.ts.
   */
  assertNoOrphanedCategories();
  const products = getBrowsableProducts();
  const categories = getCategories();

  return (
    <div className="container products-page">
      <BreadcrumbJsonLd name="Products" path="/products" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(itemListJsonLd(products, '/products')) }}
      />

      <header className="page-header">
        {/* "Shop All", matching the nav label that leads here. This said "Our
            Collections" while the nav item labelled "Collections" pointed at
            /gallery instead - so the one word named two different pages. */}
        <h1 className="headline-lg text-primary">Shop All</h1>
        <p className="body-lg text-on-surface-variant">
          {products.length} pieces across {categories.length} categories.
        </p>
      </header>

      <CategoryPills categories={categories} activeSlug={null} />

      <section aria-label="Product grid">
        <ShopBrowser items={toShopItems(products)} />
        <ListingAnalytics />
      </section>
    </div>
  );
}
