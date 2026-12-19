'use client';

import { useState, useMemo, useEffect, useRef, type ReactNode } from 'react';
import { productAddedToCart, productViewed, variantConfigured } from '@/lib/analytics';
import { useCart } from '@/context/useCart';
import { cartItemId } from '@/context/CartContext';
import ProductGallery, { type FeedItem } from './ProductGallery';
import WoodSelector from './WoodSelector';
import WoodTypeSelector from './WoodTypeSelector';
import StainSelector from './StainSelector';
import CartPopup from './CartPopup';
import InvoiceModelNote from '@/components/checkout/InvoiceModelNote';
import CompareButton from '@/components/compare/CompareButton';
import SaveButton from '@/components/selections/SaveButton';
import { preloadBabylist, sendToBabylist } from '@/lib/babylist';
import PurchaseAssurances from './PurchaseAssurances';
import PurchaseSummary from './PurchaseSummary';
import StickyBuyBar from './StickyBuyBar';
import { showsPurchaseAssurances } from '@/lib/delivery-line';
import {
  showsFourInOneConversionAssurance,
  twoStageConversionNote,
} from '@/lib/mini-newport-conversion';
import BundleBuilder from './BundleBuilder';
import PackageOptionsSection from './PackageOptionsSection';
import { formatPrice } from '@/lib/format';
import { addToCartButtonLabel, initialBundleSelectedSlugs } from '@/lib/bundle-selection';
import { humanizeWood, variantLabel as formatVariant } from '@/lib/labels';
import { stainLabel } from '@/lib/stainColors';
import { variantHref } from '@/lib/variants';
import { useDelistedProducts } from '@/lib/useDelistedProducts';
import type { InventoryItem, Stain, VariantType } from '@/types';

/**
 * What to call the variant selector, keyed on the product's declared type.
 *
 * This was a heuristic that sniffed the variant strings for quote marks, "x ",
 * "FT" and "feet". It mislabelled everything it did not anticipate as the
 * generic "Select Option" - which is what the eleven finish-variant products
 * got - and on the seven products whose variants had been flattened to
 * "BrownMaple / Antique Slate" it also meant `showStainStep` was false, so the
 * finish selector never rendered at all. The type is now declared in
 * product.json and validated against the data at build time.
 */
const VARIANT_LABELS: Record<VariantType, string | null> = {
  wood: 'Select Wood Species',
  size: 'Select Size',
  finish: 'Select Finish',
  none: null,
};

function firstInStock(config: InventoryItem | undefined): string {
  return config?.stains.find((s: Stain) => s.inStock)?.name || '';
}

interface Props {
  productName: string;
  configurations: InventoryItem[];
  slug: string;
  /*
   * The <h1> and the description, rendered by the server page and slotted in.
   *
   * They belong to this component's LAYOUT - the name sits above the photo on
   * a phone and beside it on a desktop, and the description is the last thing
   * in the decision column - but not to its behaviour. Passing them as nodes
   * keeps them server-rendered, which matters for the description: the page
   * splits its paragraphs and substitutes real <Link>s for "Safety page" and
   * "Get Personal Assistance", and none of that should cross into the client
   * bundle just to be positioned.
   */
  title: ReactNode;
  description: ReactNode;
  /** Resolved on the server from the URL path, so the correct configuration is
      in the initial HTML rather than applied after hydration. */
  initialWood: string;
  initialStain: string | null;
  isPreview?: boolean;
}

export default function ProductConfigurator({
  productName,
  configurations,
  slug,
  title,
  description,
  initialWood,
  initialStain,
  isPreview = false,
}: Props) {
  const { addToCart } = useCart();
  const [userWood, setUserWood] = useState<string | null>(initialWood);
  const [userStain, setUserStain] = useState<string | null>(initialStain);
  const [babylistUnavailable, setBabylistUnavailable] = useState(false);
  const [showCartPopup, setShowCartPopup] = useState(false);
  // The page's real Add to Cart button, watched by the phone-width sticky bar.
  const primaryCtaRef = useRef<HTMLButtonElement>(null);

  /*
   * Add-on rows start unchecked so the main button shows the listed product
   * price until the shopper selects add-ons (Pricing App #59 cause 4). Keyed
   * on slug because that is what the toggle and the cart line both need, and
   * it is stable across a wood or finish change - the conversion kits do not
   * depend on the crib's finish.
   */
  const { isDelisted } = useDelistedProducts();
  // A de-listed kit must not be offered as a tickbox, and a de-listed dresser
  // must not be recommended; both would add it straight to a cart.
  const bundleItems = (configurations[0]?.bundle ?? []).filter(b => !isDelisted(b.slug));
  // Display only - already inside the crib's price, never added to the cart.
  const includedItems = (configurations[0]?.includes ?? []).filter(i => !isDelisted(i.slug));
  // Included-with-crib rows (includes) stay display-only and already sit
  // inside the listed price. Optional add-ons start unchecked; a ticked
  // optional rail adds its own price on top of the package.
  const [bundleSelected, setBundleSelected] = useState<Set<string>>(
    () => initialBundleSelectedSlugs()
  );
  /*
   * What pressing Add to Cart will actually put in the cart. Derived rather
   * than tracked, so it cannot drift from the loop in handleAddToCart.
   */
  const selectedBundleItems = bundleItems.filter(i => bundleSelected.has(i.slug));

  const toggleBundleItem = (slug: string) =>
    setBundleSelected(prev => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });

  const woods = useMemo(() => configurations.map(c => c.wood), [configurations]);
  const variantType = configurations[0]?.variantType ?? 'none';
  const variantLabel = VARIANT_LABELS[variantType];
  // Only a wood-variant product has a separate finish axis; for a finish-variant
  // product the variant selector IS the finish selector.
  const showStainStep = variantType === 'wood';
  // Every furniture order carries a delivery charge, so the assurance block
  // (delivery tiers etc.) follows the category, not the variant type.
  const showDeliveryMessage = showsPurchaseAssurances(configurations[0]?.category);
  const showConversion = showsFourInOneConversionAssurance(configurations[0]);
  const conversionNote = twoStageConversionNote(configurations[0]);

  /**
   * Legacy ?wood= / ?stain= links only.
   *
   * The current form is a path - /product/bloomington/cherry_wood/antique_slate
   * - resolved on the server, so the right configuration is in the HTML a
   * crawler sees. This effect exists for links shared before that change.
   *
   * It stays an effect rather than useSearchParams(), which would opt the whole
   * route out of static prerendering.
   */
  /* eslint-disable react-hooks/set-state-in-effect --
     A one-shot read of browser-only state applied after hydration; there is no
     external store to subscribe to, and this cannot run during render. */
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const woodParam = params.get('wood');
    const stainParam = params.get('stain');
    if (woodParam && woods.includes(woodParam)) setUserWood(woodParam);
    if (stainParam) {
      const target = configurations.find(c => c.wood === (woodParam || configurations[0]?.wood));
      if (target?.stains.some(s => s.name === stainParam && s.inStock)) setUserStain(stainParam);
    }
  }, [configurations, woods]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const selection = useMemo(() => {
    if (configurations.length === 0) return { wood: '', stain: '' };
    const activeWood = userWood && woods.includes(userWood) ? userWood : configurations[0].wood;
    const config = configurations.find(c => c.wood === activeWood) ?? configurations[0];
    const stainIsValid = userStain && config.stains.some(s => s.name === userStain && s.inStock);
    return { wood: activeWood, stain: stainIsValid ? userStain : firstInStock(config) };
  }, [configurations, woods, userWood, userStain]);

  const currentConfig = configurations.find(c => c.wood === selection.wood) ?? configurations[0];
  // A draft with no price (0 or null) never shows $0.00.
  const pricePending = Boolean(currentConfig?.draft) && !(Number(currentConfig?.basePrice) > 0);
  const currentStain = currentConfig?.stains.find(s => s.name === selection.stain);

  const galleryImages = useMemo(() => {
    const out: string[] = [];
    if (currentStain?.gallery?.length) {
      for (const g of currentStain.gallery) if (g.url) out.push(g.url);
      if (currentStain.image && !out.includes(currentStain.image)) out.unshift(currentStain.image);
    } else if (currentStain?.image) {
      out.push(currentStain.image);
    } else if (currentConfig?.stains[0]?.image) {
      out.push(currentConfig.stains[0].image);
    }
    return out;
  }, [currentStain, currentConfig]);

  /*
   * The finishes the phone scroll preview rolls through, in picker order.
   *
   * Whichever axis is the colour: the stains under the selected wood for a
   * `wood` product, the variants themselves for a `finish` one. Out-of-stock
   * and image-less finishes are left out - previewing something that cannot
   * be bought, or a blank, is a dead end. `size` and `none`
   * products get no feed.
   */
  const feedItems = useMemo<FeedItem[]>(() => {
    if (variantType === 'wood') {
      return (currentConfig?.stains ?? [])
        .filter(s => s.inStock && s.image)
        .map(s => ({ key: s.name, label: stainLabel(s.name), image: s.image! }));
    }
    if (variantType === 'finish') {
      return configurations.flatMap(c => {
        const stain = c.stains.find(s => s.inStock && s.image);
        return stain ? [{ key: c.wood, label: humanizeWood(c.wood), image: stain.image! }] : [];
      });
    }
    return [];
  }, [variantType, currentConfig, configurations]);

  /*
   * Funnel step 1, fired once per product page.
   *
   * The old 'product_view' capture was keyed on wood and stain, so it re-fired
   * on every swatch click and one visit produced a dozen "views" - which made
   * the top of the funnel meaningless. The dependency array is the product
   * name alone, deliberately: changing a finish is step 2, not another view.
   */
  useEffect(() => {
    if (!productName) return;
    productViewed({
      product_name: productName,
      product_category: configurations[0]?.category ?? null,
      price: (configurations[0]?.basePrice as number) ?? 0,
    });
  }, [productName, configurations]);

  if (!currentConfig) return null;

  const basePrice = Number(currentConfig.basePrice) || 0;
  const addition = Number(currentStain?.priceAddition) || 0;
  const totalPrice = basePrice + addition;

  // What the Add to Cart button will add, and what it will come to.
  const cartTotal = totalPrice + selectedBundleItems.reduce((sum, i) => sum + i.price, 0);
  const hasBundle = includedItems.length > 0 || bundleItems.length > 0;


  /*
   * Keep the address bar on the configuration being shown, so the URL is
   * always the one worth copying.
   *
   * history.replaceState, not router.replace: this is the same page with a
   * different variant already in memory, so a Next navigation would re-render
   * the tree to reach a state we are already in. replaceState also does not
   * stack a history entry per swatch, so Back still leaves the product rather
   * than walking eleven finishes.
   */
  const syncUrl = (wood: string, stain: string | null) => {
    window.history.replaceState(null, '', variantHref(slug, wood, stain));
  };

  // Funnel step 2. Fires on interaction rather than on render, so it measures
  // intent - a visitor who touched a control - not merely arriving on a page.
  const handleStainChange = (stain: string) => {
    setUserStain(stain);
    syncUrl(selection.wood, stain);
    variantConfigured({
      product_name: productName,
      wood: selection.wood,
      stain,
      field: 'stain',
    });
  };

  const handleWoodChange = (wood: string) => {
    variantConfigured({ product_name: productName, wood, stain: selection.stain, field: 'wood' });
    const nextStain = firstInStock(configurations.find(c => c.wood === wood)) || null;
    setUserWood(wood);
    setUserStain(nextStain);
    syncUrl(wood, nextStain);
  };

  const feedKey = variantType === 'wood' ? selection.stain : selection.wood;
  const feed = {
    items: feedItems,
    activeIndex: feedItems.findIndex(i => i.key === feedKey),
    onChoose: (i: number) => {
      const key = feedItems[i].key;
      if (variantType === 'wood') handleStainChange(key);
      else handleWoodChange(key);
    },
  };

  const isWoodSoldOut = (wood: string) => {
    const config = configurations.find(c => c.wood === wood);
    return config ? !config.stains.some(s => s.inStock) : true;
  };

  const handleAddToCart = () => {
    const item = {
      productName: currentConfig.productName,
      wood: selection.wood,
      stainName: selection.stain,
    };
    productAddedToCart({
      product_name: item.productName,
      wood: item.wood,
      stain: item.stainName,
      price: totalPrice,
      quantity: 1,
    });
    addToCart({
      ...item,
      id: cartItemId(item),
      price: totalPrice,
      image: galleryImages[0] || '',
      quantity: 1,
      /*
       * Carried so the cart can show the whole order - the conversion rails and
       * the guard rail arrive with the crib and a buyer should see that before
       * they wonder whether to order them.
       *
       * Display only. These are already inside the crib's price, they are not
       * separate cart lines, and CheckoutClient does not send them: the server
       * would re-price each one from the catalogue and bill $910 of parts a
       * second time, which is the bug that separated `includes` from `bundle`
       * in the first place.
       */
      includes: includedItems.map(i => ({ productName: i.productName, image: i.image })),
    });

    /*
     * Each ticked kit is added as its OWN line, at its own price, not folded
     * into the crib's. They are separate products with separate SKUs, and an
     * invoice that says "Addison Crib $4,088" instead of naming the rail kits
     * is not a document anyone can check against what arrives.
     *
     * `wood` and `stainName` are non-null for every bundle entry - build-data
     * rejects a bundle target that has real choices, precisely so this cannot
     * put an arbitrary finish in the cart - but they are typed nullable
     * because `related` shares the type, so this narrows rather than asserts.
     */
    for (const bundleItem of bundleItems) {
      if (!bundleSelected.has(bundleItem.slug)) continue;
      if (!bundleItem.wood || !bundleItem.stainName) continue;
      const line = {
        productName: bundleItem.productName,
        wood: bundleItem.wood,
        stainName: bundleItem.stainName,
        // Only an overridden row names its parent; the server re-derives the
        // price from that parent's catalogue entry and ignores this line's price.
        ...(bundleItem.bundleOverride
          ? { bundledWith: { productName: currentConfig.productName, wood: selection.wood } }
          : {}),
      };
      productAddedToCart({
        product_name: line.productName,
        wood: line.wood,
        stain: line.stainName,
        price: bundleItem.price,
        quantity: 1,
      });
      addToCart({
        ...line,
        id: cartItemId(line),
        price: bundleItem.price,
        ...(bundleItem.bundleOverride && typeof bundleItem.listPrice === 'number'
          ? { listPrice: bundleItem.listPrice }
          : {}),
        image: bundleItem.image || '',
        quantity: 1,
      });
    }

    setShowCartPopup(true);
  };

  /*
   * One button, rendered twice.
   *
   * The primary sits in the decision column; the second sits under the bundle,
   * because that is where the last decision is actually taken - you tick the
   * mattress and then you are done, and the first button is a column away and
   * usually off-screen by then.
   *
   * Deliberately the SAME action, not a separate "add the bundle": two buttons
   * that add different subsets of one order is how someone ends up with two
   * cribs. Both add the crib and whatever is ticked, and CartPopup confirms
   * what went in either way.
   *
   * Described once so the label - which counts what the click will add - can
   * never say one thing in one place and something else in the other.
   */
  const addToCartLabel = addToCartButtonLabel({
    stainSelected: Boolean(selection.stain),
    listedPrice: totalPrice,
    pricePending,
    selectedAddOnCount: selectedBundleItems.length,
    cartTotal,
  });
  const renderAddToCartButton = (ref?: typeof primaryCtaRef) => (
    <>
      <button
        ref={ref}
        type="button"
        className="add-to-cart"
        disabled={!selection.stain}
        onClick={handleAddToCart}
      >
        {addToCartLabel}
      </button>
      <InvoiceModelNote />
    </>
  );
  const addToCartButton = renderAddToCartButton();

  return (
    <>
      <div className={hasBundle ? 'product-layout product-layout--bundle' : 'product-layout'}>
        {/*
          The name is a direct child of the grid, not part of either column.
          On a phone it is the first thing on the page, above the photograph;
          from 1024px it is the top of the decision column beside it. Named
          grid areas put one element in both places, rather than mounting the
          heading twice and hiding one, which is the arrangement AGENTS.md
          rules out.
        */}
        {title}

        <div className="product-showcase">
          <ProductGallery
            images={galleryImages}
            productName={productName}
            priority
            feed={feed}
            imageCaptions={currentConfig.imageCaptions}
            imageSlots={currentConfig.imageSlots}
            isPreview={isPreview}
          />

          {/*
            Under the photograph, not in the decision column and not at the
            foot of the page.
            
            In the column it sat between the finish picker and the price, so a
            five-row box with its own total pushed the price of the thing being
            configured most of a screen down. At the foot of the page it was
            below the buy button - and every row is ticked by default, so a
            customer who never scrolled that far would have had four extra
            products added by a button they pressed before seeing them.
          */}
          <BundleBuilder
            productName={currentConfig.productName}
            basePrice={totalPrice}
            baseImage={galleryImages[0] || ''}
            included={includedItems}
            items={bundleItems}
            selected={bundleSelected}
            onToggle={toggleBundleItem}
          />

          {/* The bundle is where the last decision gets made, so the commit
              belongs here too rather than only a column away. */}
          {hasBundle && <div className="bundle-cta">{addToCartButton}</div>}

          {currentConfig.woodTypes && currentConfig.woodTypes.length > 0 && (
            <WoodTypeSelector woodTypes={currentConfig.woodTypes} />
          )}

          {currentConfig.packageOptions && currentConfig.packageOptions.length > 0 && (
            <PackageOptionsSection
              options={currentConfig.packageOptions}
              basePrice={totalPrice}
              isPreview={isPreview}
            />
          )}
        </div>

        {/*
          One column, in the order the decision is actually made: what it
          costs, what it comes in, buy it, then the copy that justifies it.
          The price used to sit BELOW the variant pickers and the bundle,
          which put the two things being weighed against each other - the
          photograph and the price - at opposite ends of a scroll.
        */}
        <div className="configuration-panel">
          <section className="pricing-section">
            <div className="price-row">
              <span className="label-caps price-starting-at">Starting at</span>
              {pricePending ? (
                <span className="headline-lg price-current price-pending">Price pending</span>
              ) : (
                <span className="headline-lg price-current">{formatPrice(totalPrice)}</span>
              )}
              {isPreview && (currentConfig.priceFlag || pricePending) ? (
                <span className="price-flag-badge">{currentConfig.priceFlag || 'UNAPPROVED'}</span>
              ) : null}
            </div>
            <p role="status" aria-live="polite" className="visually-hidden">
              {selection.stain
                ? `Selected: ${formatVariant(selection.wood, selection.stain)}. ${pricePending ? 'Price pending.' : `Starting at ${formatPrice(totalPrice)}.`}`
                : ''}
            </p>
          </section>

          {variantLabel && (
            <WoodSelector
              woods={woods}
              selected={selection.wood}
              onSelect={handleWoodChange}
              disabled={isWoodSoldOut}
              label={variantLabel}
              swatches={
                configurations.some(c => c.swatch)
                  ? Object.fromEntries(
                      configurations
                        .filter((c): c is InventoryItem & { swatch: string } => Boolean(c.swatch))
                        .map(c => [c.wood, c.swatch])
                    )
                  : undefined
              }
            />
          )}

          {/* One instance. Its layout - horizontal swatch rail vs. vertical
              list with text - is decided in CSS, not by mounting twice. */}
          {showStainStep && (
            <StainSelector
              stains={currentConfig.stains}
              selected={selection.stain}
              onSelect={handleStainChange}
            />
          )}

          <section className="action-section">
            {/*
              The label counts what the click will actually add.

              A ticked add-on adds its own cart line, so the button can be
              putting two products and $3,178 in the cart rather than one and
              $2,868 - and the bundle it was ticked in is a column away, below
              the fold on a laptop. The button has to be the thing that tells
              the truth about its own consequences.
            */}
            {renderAddToCartButton(primaryCtaRef)}

            {/* Delivery area, lead time and returns right under the button
                (Google Ads Wave 6 audit P1-2); the same published sentences as
                the details block lower down. Once, here, not in the bundle copy. */}
            <PurchaseSummary sku={currentConfig.sku} />

            {/* Once, here, not inside addToCartButton (which also renders in the
                bundle panel). The finish name is the one the listing grid and
                Compare use: the wood for a finish-variant product, else the stain. */}
            <p className="product-compare">
              <SaveButton
                piece={{
                  slug,
                  name: currentConfig.productName,
                  image: galleryImages[0] || '',
                  href: formatVariant(selection.wood, selection.stain)
                    ? variantHref(slug, selection.wood, selection.stain)
                    : `/product/${slug}`,
                  price: totalPrice,
                  finish: formatVariant(selection.wood, selection.stain) || null,
                }}
              />
              <CompareButton
                slug={slug}
                finish={(configurations[0]?.variantType === 'finish' ? selection.wood : selection.stain) || null}
              />
            </p>

            <button
              type="button"
              className="babylist-btn button-secondary"
              /* add.js loads on first hover or focus, not on every page view
                 (src/lib/babylist.ts). sendToBabylist makes the image and the
                 link absolute, which Babylist needs. */
              onPointerEnter={() => void preloadBabylist()}
              onFocus={() => void preloadBabylist()}
              onClick={() => {
                const finish = formatVariant(selection.wood, selection.stain) || null;
                void sendToBabylist({
                  key: slug,
                  title: finish ? `${currentConfig.productName}, ${finish}` : currentConfig.productName,
                  image: galleryImages[0] || '',
                  href: window.location.pathname,
                  price: totalPrice,
                }).then(result => setBabylistUnavailable(result === 'unavailable'));
              }}
            >
              Add to Babylist
            </button>
            {babylistUnavailable && (
              <p className="registry-note" role="status">
                Babylist’s button isn’t available in this browser. Copy this page’s address and add it on Babylist.
              </p>
            )}

            {/* Replaces a single "Expected delivery: 6-8 weeks" line. That
                answered the least important of the four questions a first-time
                buyer has, and left the other three - cost of delivery, safety,
                who to ask - unanswered at the point of decision. */}
            {showDeliveryMessage && (
              <PurchaseAssurances showConversion={showConversion} conversionNote={conversionNote} />
            )}
          </section>

          {description}
        </div>
      </div>

      {/* Phone-width repeat of the Add to Cart button once the real one has
          scrolled out of view above (Google Ads Wave 6 audit P1-3). */}
      <StickyBuyBar
        targetRef={primaryCtaRef}
        label={addToCartLabel}
        disabled={!selection.stain}
        onClick={handleAddToCart}
      />

      <CartPopup
        open={showCartPopup}
        productName={currentConfig.productName}
        wood={selection.wood}
        stain={selection.stain}
        onClose={() => setShowCartPopup(false)}
      />
    </>
  );
}
