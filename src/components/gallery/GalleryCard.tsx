'use client';

import Link from 'next/link';
import Image from 'next/image';
import { productSelected } from '@/lib/analytics';
import { formatPriceApprox } from '@/lib/format';
import { PRODUCT_IMAGE_SIZES } from '@/lib/images';
import type { GalleryProduct } from './types';

interface Props {
  product: GalleryProduct;
  displayImage: string;
  displayPrice: number;
  hasActiveSelection: boolean;
  onOpenFinishes: () => void;
  /** Set on the first row so the above-the-fold photos are not lazy-loaded. */
  priority?: boolean;
}

/**
 * Gallery tile.
 *
 * The card body is a real <Link>. It was previously a
 * <div onClick={handleClick}> with no role, tabIndex or key handler, so the
 * entire /gallery grid was unreachable by keyboard and invisible to screen
 * readers as a control - and it was not crawlable either.
 *
 * That handler also branched on window.innerWidth < 768: on mobile the first
 * tap expanded the card and the second opened a carousel, while on desktop a
 * single click navigated. Same markup, two different interaction models, with
 * nothing in the DOM signalling which one applied. Browsing to the product is
 * now one behaviour everywhere, and the finishes preview is its own explicit,
 * always-visible, keyboard-reachable button.
 */
export default function GalleryCard({
  product,
  displayImage,
  displayPrice,
  hasActiveSelection,
  onOpenFinishes,
  priority,
}: Props) {
  const priceLabel = hasActiveSelection
    ? `Starting at ${formatPriceApprox(displayPrice)}`
    : `Starting at ${formatPriceApprox(product.minPrice)}`;

  return (
    <div className="product-card-wrapper">
      <div className="product-card">
        <Link
          href={`/product/${product.slug}`}
          className="product-card-link-area"
          onClick={() =>
            productSelected({
              product_name: product.name,
              source: 'gallery_card',
            })
          }
        >
          <span className="visually-hidden">{product.name}, {priceLabel}</span>
          <span className="product-card-img-wrap">
            {displayImage ? (
              <Image
                src={displayImage}
                alt={product.name}
                fill
                sizes={PRODUCT_IMAGE_SIZES}
                priority={priority}
                style={{ objectFit: 'contain' }}
              />
            ) : (
              <span className="product-card-no-image">Image unavailable</span>
            )}
          </span>
        </Link>

        {/* The price used to be printed here AND again below the card. One
            price, in the text block where the name is. */}
        {/*
          Was a row of wood tags, which said "Brown Maple" on every card once
          the shop stopped selling Cherry and Red Oak - the same word on all of
          them, carrying no information and costing a row of chrome. The finish
          count is what actually differs between these products.
        */}
        <div className="product-info-overlay">
          <div className="product-overlay-woods">
            <span className="wood-tag">
              {product.finishes.length} {product.finishes.length === 1 ? 'finish' : 'finishes'}
            </span>
          </div>
        </div>
      </div>

      <div className="product-card-text">
        {/* Plain text, not a second <Link>. The image above already links to
            this product; two links to one destination in a single card is
            noise for keyboard and screen-reader users, and it was firing two
            differently-named analytics events for the same navigation. */}
        <h3 className="headline-lg text-primary">{product.name}</h3>
        <div className="product-card-price-row">
          <span className="product-card-rule" aria-hidden="true" />
          <p className="body-lg">{priceLabel}</p>
          <span className="product-card-rule" aria-hidden="true" />
        </div>
        <button type="button" className="view-finishes-btn" onClick={onOpenFinishes}>
          View finishes
          <span className="material-symbols-outlined" aria-hidden="true">
            palette
          </span>
        </button>
      </div>
    </div>
  );
}
