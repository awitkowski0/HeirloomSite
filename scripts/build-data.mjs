import { readFileSync, writeFileSync, readdirSync, existsSync, statSync, mkdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";
import { checkPageMedia, defaultMediaKey, mediaKey, photosFor } from "./lib/product-page.mjs";
import { placeholderProblems, variantTypeProblem } from "./lib/product-checks.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const PUBLIC = join(root, "public");
const PRODUCTS = join(PUBLIC, "data", "products");

// The site statically prerenders one page per product slug. If this script
// silently produces a short or slug-less product list, the build succeeds and
// ships a deploy where every /product/<slug> URL 404s.
//
// An earlier version of this note also claimed the URLs were linked from
// Babylist registries, which was never true. The site is public now, though,
// and its product and collection URLs are Google-indexed (confirmed via
// Google Shopping traffic) -- so this guard is not just a data-pipeline
// tripwire, it also protects real, already-indexed external links: a
// silently emptied catalogue would 404 URLs Google already sends traffic to,
// not just ship a working-looking site with no products in it.
//
// This is a tripwire, not a guess: it is the exact current product count.
// Adding products raises the count and passes. Intentionally REMOVING a
// product is a deliberate one-line edit here, which is the point -- an
// accidental removal should never build.
/**
 * Collapse an accidentally repeated word ("The The Darlington features...",
 * "solid solid hardwood").
 *
 * The catalogue is clean of these today -- the six offenders were boilerplate
 * descriptions replaced during the duplicate-listing merge -- so this currently
 * collapses nothing. It stays because the copy is re-imported from a supplier
 * feed, and it reaches the product page, the meta description and the JSON-LD.
 * Normalising
 * here rather than at render time means every generated artifact is clean and
 * no component has to know about it. Each collapse is logged, so if a genuine
 * double ("had had") ever appears it will be visible in the build output
 * rather than silently rewritten.
 */
const dedupedWords = [];
function collapseRepeatedWords(text, where) {
  if (!text) return text;
  return text.replace(/\b(\w+)(\s+)\1\b/gi, (match, word, gap, offset, full) => {
    dedupedWords.push(`${where}: "${match}" -> "${word}"`);
    return word;
  });
}

/**
 * `variantType` declares what the `variant` field MEANS for a product, because
 * one field carries five different things across the catalogue: a wood species
 * ("BrownMaple"), a rug size ('5\'7" x 7\'10"'), a finish ("Asbury-Brown"), or
 * nothing at all ("Default Title", a Shopify export artifact).
 *
 * The UI used to guess this at render time by sniffing the string for quote
 * marks and "x " - which silently mislabelled every product the heuristic did
 * not anticipate, and hid the finish selector entirely on the seven products
 * whose variants were flattened to "BrownMaple / Antique Slate".
 *
 * Declaring it is only half the fix; a declaration that can drift from the data
 * is worth little, so it is checked here against the actual variant names.
 */
const variantTypeProblems = [];
const availabilityProblems = [];
const hiddenProblems = [];
const hiddenVariants = [];
const hiddenProducts = [];
const relationProblems = [];
const mediaProblems = [];
const relationNotices = [];
const placeholderIssues = [];
const draftsLeftOut = [];
const draftsIncluded = [];
function checkVariantType(dirName, declared, names) {
  // The rule itself is in scripts/lib/product-checks.mjs, shared with the CLI.
  const problem = variantTypeProblem(dirName, declared, names);
  if (problem) variantTypeProblems.push(problem);
}

const MIN_EXPECTED_PRODUCTS = 67;

/*
 * Drafts: `"draft": true` in product.json.
 *
 * A draft is a product still being set up. It is left out of everything this
 * script writes - exactly like `hidden`, so no route, no sitemap entry, no
 * search document and no pricing.json row, which is what makes it unbuyable -
 * UNLESS the caller asks for drafts with --include-drafts. Only two callers
 * do: the `dev` npm script and `npm run product -- preview`, so a draft's page
 * can be looked at on localhost before it is published.
 *
 * The default is the safe one. `npm run build`, `npm test`, `npm run
 * data:build` and a bare `node scripts/build-data.mjs` pass no flag and get no
 * drafts. And the flag alone is not enough: under NODE_ENV=production, on
 * Vercel or in CI it is ignored, so a build command that somehow gained the
 * flag still ships none. src/lib/content.ts is the last line - it refuses to
 * read data that contains a draft in a production build, which covers a bare
 * `next build` run on top of data a dev session left behind.
 *
 * --dry-run runs every guard and writes nothing. `check` and `publish` use it
 * to ask "would the build accept this?" without touching the generated files
 * a running dev server is reading. Nothing is emitted, so it may look at
 * drafts whatever the environment.
 */
const ARGS = new Set(process.argv.slice(2));
const DRY_RUN = ARGS.has("--dry-run");
const PRODUCTION_CONTEXT =
  process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL) || Boolean(process.env.CI);
const PREVIEW_CONTEXT = process.env.VERCEL_ENV === "preview";
const INCLUDE_DRAFTS = ARGS.has("--include-drafts") && (DRY_RUN || !PRODUCTION_CONTEXT);
if (ARGS.has("--include-drafts") && !INCLUDE_DRAFTS) {
  console.warn("  --include-drafts ignored: production/CI environment. Drafts are left out.");
}
const write = DRY_RUN ? () => {} : writeFileSync;
const makeDir = DRY_RUN ? () => {} : mkdirSync;

function fail(message) {
  console.error(`\n  FATAL: ${message}\n`);
  console.error("  Refusing to emit data artifacts. The site would build but");
  console.error("  serve 404s for product pages that are already indexed.\n");
  process.exit(1);
}

function readJSON(filePath) {
  if (!existsSync(filePath)) return null;
  try {
    return JSON.parse(readFileSync(filePath, "utf-8"));
  } catch (err) {
    // Surfacing this as a clean failure rather than a raw Node stack trace:
    // malformed product data is a content problem, and whoever hits it in CI
    // needs the offending path, not a module-loader trace.
    fail(`${filePath.replace(root + "/", "")} is not valid JSON\n    ${err.message}`);
  }
}

function getProductDirs() {
  if (!existsSync(PRODUCTS)) return [];
  return readdirSync(PRODUCTS).filter(name => {
    const dir = join(PRODUCTS, name);
    return statSync(dir).isDirectory() && existsSync(join(dir, "product.json")) && name !== "showroom";
  });
}

const productDirs = getProductDirs();
if (productDirs.length === 0) {
  fail(`no product directories found under ${PRODUCTS}`);
}

const inventory = [];
const previewDraftInventory = [];
const productIndex = [];

function resolveProductAsset(imageBase, file) {
  if (!file || typeof file !== "string") return null;
  return file.startsWith("/") ? file : imageBase + file;
}

function buildProductLoadFields(meta, dir, imageBase) {
  const extra = {};
  if (typeof meta.priceFlag === "string" && meta.priceFlag.trim()) {
    extra.priceFlag = meta.priceFlag.trim();
  }
  const captions = {};
  if (meta.imageCaptions && typeof meta.imageCaptions === "object" && !Array.isArray(meta.imageCaptions)) {
    for (const [k, v] of Object.entries(meta.imageCaptions)) {
      if (typeof v === "string" && v.trim()) {
        const key = resolveProductAsset(imageBase, k);
        if (key) captions[key] = v.trim();
      }
    }
  }
  if (Array.isArray(meta.imageSlots) && meta.imageSlots.length > 0) {
    extra.imageSlots = meta.imageSlots.map(sl => {
      const fn = sl && typeof sl.filename === "string" && sl.filename.trim() ? sl.filename.trim() : null;
      const present = fn ? (fn.startsWith("/") || existsSync(join(dir, fn))) : false;
      const url = present && fn ? resolveProductAsset(imageBase, fn) : null;
      const cap = sl && typeof sl.caption === "string" && sl.caption.trim() ? sl.caption.trim() : null;
      if (url && cap && !captions[url]) captions[url] = cap;
      return {
        slot: String(sl?.slot || ""),
        filename: fn,
        url,
        alt: sl && typeof sl.alt === "string" && sl.alt.trim() ? sl.alt.trim() : null,
        caption: cap,
        pending: !present,
      };
    });
  }
  if (Object.keys(captions).length > 0) {
    extra.imageCaptions = captions;
  }
  if (Array.isArray(meta.woodTypes) && meta.woodTypes.length > 0) {
    extra.woodTypes = meta.woodTypes
      .map(w => (typeof w === "string" ? { name: w } : w))
      .filter(w => w && typeof w.name === "string" && w.name.trim())
      .map(w => ({
        name: w.name.trim(),
        swatch: typeof w.swatch === "string" && w.swatch.trim() ? resolveProductAsset(imageBase, w.swatch.trim()) : null,
      }));
  }
  if (Array.isArray(meta.packageOptions) && meta.packageOptions.length > 0) {
    extra.packageOptions = meta.packageOptions
      .filter(o => o && o.enabled !== false)
      .map(o => (o.image ? { ...o, image: resolveProductAsset(imageBase, o.image) } : o));
  }
  if (Array.isArray(meta.packageRelated) && meta.packageRelated.length > 0) {
    extra.packageRelated = meta.packageRelated.map(r => ({
      ...r,
      image: r?.image ? resolveProductAsset(imageBase, r.image) : null,
    }));
  }
  return extra;
}
const allImages = [];
const declaredRelations = [];

for (const dirName of productDirs) {
  const dir = join(PRODUCTS, dirName);
  const meta = readJSON(join(dir, "product.json"));
  const variants = readJSON(join(dir, "variants.json")) || [];
  const media = readJSON(join(dir, "media.json")) || {};

  // A directory that survived getProductDirs() has a product.json, so a null
  // here means it failed to parse. Skipping it silently would drop a product
  // from the index and 404 its already-indexed URL.
  if (!meta) fail(`${dirName}/product.json exists but could not be parsed`);

  /*
   * `hidden` on the product withdraws the whole thing, the same way `hidden`
   * on a variant withdraws one wood.
   *
   * Nothing downstream has to know: every artifact is generated from this
   * loop, so skipping here means no inventory row, no route, no sitemap entry,
   * no search document and - the one that matters - no row in pricing.json.
   * That last is what makes this a real withdrawal rather than a visual one.
   * src/lib/pricing.ts prices every checkout line from that table and rejects
   * anything absent from it, so a hidden product cannot be bought even by
   * posting a hand-made cart at the API.
   */
  if (meta.hidden === true) {
    hiddenProducts.push({ dirName, slug: meta.slug || null });
    continue;
  }

  /*
   * A draft is skipped the same way, and for the same reason, unless this run
   * was asked for drafts (see INCLUDE_DRAFTS above). Anything but a real
   * boolean is refused: `"draft": "true"` would otherwise read as "not a
   * draft" and publish a half-made product.
   */
  if (meta.draft !== undefined && typeof meta.draft !== "boolean") {
    fail(`${dirName}/product.json: "draft" must be true or absent, got ${JSON.stringify(meta.draft)}`);
  }
  const isDraft = meta.draft === true;
  const previewDraftOnly = isDraft && !INCLUDE_DRAFTS && PREVIEW_CONTEXT;
  if (isDraft && !INCLUDE_DRAFTS) {
    draftsLeftOut.push({ dirName, slug: meta.slug || null });
    if (!previewDraftOnly) continue;
  }
  if (isDraft && INCLUDE_DRAFTS) draftsIncluded.push(dirName);
  // A draft may still carry template placeholders; a live product may not.
  // A preview-only draft is still a draft.
  else if (!previewDraftOnly) placeholderIssues.push(...placeholderProblems(meta, variants).map(p => `${dirName}/${p}`));

  const productName = meta.productName;

  /*
   * `hidden` withdraws a variant from the catalogue entirely, which is a
   * different thing from `unavailable`.
   *
   * `unavailable` means "we make this, you cannot order it right now": the
   * variant still emits an inventory row, still renders a selector chip, still
   * generates a URL, and shows as sold out. `hidden` means "we do not make
   * this": no row, no chip, no URL, no sitemap entry. Cherry Wood and Red Oak
   * are the latter -- the shop sells Brown Maple only, and the placeholder
   * $2499 those two carried was also dragging Moyerton's advertised price
   * below the price of the only version anyone can actually buy.
   *
   * Filtered here, once, rather than at each render site: every downstream
   * artifact is generated from this loop, so a variant dropped here is absent
   * from inventory, search, pricing, the image index and generateStaticParams
   * without any of them needing to know the concept exists.
   */
  const visibleVariants = variants.filter(v => v.hidden !== true);
  const hidden = variants.filter(v => v.hidden === true);
  if (hidden.length > 0) {
    hiddenVariants.push(`${dirName}: ${hidden.map(v => v.variant).join(", ")}`);
  }
  if (visibleVariants.length === 0 && variants.length > 0) {
    // Every route for this product is generated from its variants, so hiding
    // all of them leaves a product in the index whose every URL 404s.
    hiddenProblems.push(`${dirName}: every variant is hidden, so the product would have no page`);
  }
  const visibleNames = new Set(visibleVariants.map(v => v.variant));

  // Checked against what is actually emitted, not what is on disk: hiding the
  // two woods leaves ["BrownMaple"], which must still satisfy variantType.
  if (visibleVariants.length > 0) {
    checkVariantType(dirName, meta.variantType, visibleVariants.map(v => v.variant));
  }
  // Hero, shared gallery photos and every media.json reference must name a
  // file that exists: a typo would otherwise ship a broken image, and these
  // are the fields an assistant edits most. See scripts/lib/product-page.mjs.
  mediaProblems.push(...checkPageMedia(dir, dirName, meta, media));
  const landingKey = defaultMediaKey(visibleVariants);

  const imageBase = `/data/products/${encodeURIComponent(dirName)}/`;
  let minPrice = Infinity;

  for (const v of visibleVariants) {
    /*
     * Availability, sourced rather than invented.
     *
     * `inStock` was the literal `true` here, so all 453 stain rows in every
     * generated artifact said in-stock and none ever said otherwise. That made
     * the whole out-of-stock apparatus unreachable: the disabled swatches, the
     * "Sold Out" chips, the aria labels, the schema.org branch, and the
     * server-side rejection in src/lib/pricing.ts, which could never fire.
     *
     * Both keys are optional, because the normal state of a made-to-order
     * catalogue is that everything is orderable. Set `unavailable: true` on a
     * variant to withdraw a whole wood, or list finishes in
     * `unavailableStains` to withdraw individual ones.
     */
    const unavailable = new Set(v.unavailableStains || []);
    const stainNames = new Set(v.stains || []);
    for (const name of unavailable) {
      if (!stainNames.has(name)) {
        // Silently doing nothing is the failure mode worth catching: the finish
        // stays on sale and nobody finds out until it is ordered.
        availabilityProblems.push(
          `${dirName} / ${v.variant}: unavailableStains lists "${name}", which is not one of its stains`
        );
      }
    }

    const stains = (v.stains || []).map(stainName => {
      const key = mediaKey(v.variant, stainName);
      const images = photosFor(meta, media, key, key === landingKey);
      const firstImage = images[0] ? imageBase + images[0] : null;
      const gallery = images.slice(1).map(url => ({ url: imageBase + url }));

      const stainSwatch = meta.swatches && typeof meta.swatches[stainName] === "string"
        ? resolveProductAsset(imageBase, meta.swatches[stainName])
        : null;
      return {
        name: stainName,
        inStock: v.unavailable !== true && !unavailable.has(stainName),
        priceAddition: 0,
        image: firstImage,
        ...(stainSwatch ? { swatch: stainSwatch } : {}),
        gallery: gallery.length > 0 ? gallery : undefined,
      };
    });

    const bp = v.basePrice || 0;
    if (bp < minPrice) minPrice = bp;

    const variantSwatch = meta.swatches && typeof meta.swatches[v.variant] === "string"
      ? resolveProductAsset(imageBase, meta.swatches[v.variant])
      : null;
    const loadFields = buildProductLoadFields(meta, dir, imageBase);
    (previewDraftOnly ? previewDraftInventory : inventory).push({
      productName,
      wood: v.variant,
      category: meta.category || null,
      // The range a piece belongs to (Addison, West Lake...). A second axis
      // across the catalogue, independent of category: /collections/<slug>
      // answers "show me everything that matches my crib". Null for the rugs,
      // lamps and generic parts that belong to no range.
      collection: meta.collection || null,
      variantType: meta.variantType,
      description: collapseRepeatedWords(meta.description, `${productName}.description`) || null,
      extendedDescription:
        collapseRepeatedWords(meta.extendedDescription, `${productName}.extendedDescription`) ||
        null,
      title: meta.title || null,
      metaDescription:
        collapseRepeatedWords(meta.metaDescription, `${productName}.metaDescription`) || null,
      basePrice: bp,
      tags: meta.tags || [],
      sku: v.sku || null,
      slug: meta.slug || null,
      dimensions: v.dimensions || null,
      weight: v.weight ?? null,
      addons: meta.addons || [],
      includes: [],
      bundle: [],
      related: [],
      stains,
      ...(variantSwatch ? { swatch: variantSwatch } : {}),
      ...loadFields,
      // Only ever present in dev data or preview-only draft data.
      ...(isDraft ? { draft: true } : {}),
    });
  }

  if (previewDraftOnly) continue;

  const landingPhoto = photosFor(meta, media, landingKey, true)[0];
  const defaultImage = landingPhoto ? imageBase + landingPhoto : null;

  productIndex.push({
    productName,
    slug: meta.slug || null,
    category: meta.category || null,
    collection: meta.collection || null,
    minPrice: minPrice === Infinity ? 0 : minPrice,
    defaultImage,
    ...(isDraft ? { draft: true } : {}),
  });

  /*
   * Relations are declared as slugs and resolved in a second pass below,
   * because `bundle` routinely points forward at a product this loop has not
   * built yet -- Addison Crib names crib-mattress, and directories are read in
   * whatever order the filesystem returns.
   */
  declaredRelations.push({
    dirName,
    slug: meta.slug || null,
    includes: meta.includes || [],
    bundle: meta.bundle || [],
    related: meta.related || [],
    bundlePriceOverrides: meta.bundlePriceOverrides || null,
    bundleOptional: meta.bundleOptional || [],
    bundleUnchecked: meta.bundleUnchecked || [],
  });

  // Build the image index in this same pass. Previously this was a second loop
  // that re-read and re-parsed product.json from disk once per media entry
  // just to recover productName, which is already in hand here.
  for (const [key, paths] of Object.entries(media)) {
    const [wood, stainName] = key.split("||");
    // A hidden variant's photographs are of a product that is not for sale.
    if (!visibleNames.has(wood)) continue;
    paths.forEach((path, idx) => {
      allImages.push({
        productName,
        wood,
        stainName: stainName || null,
        path: imageBase + path,
        order: idx,
      });
    });
  }
}

// ---------------------------------------------------------------------------
// Relations, resolved.
// ---------------------------------------------------------------------------

/*
 * `includes`, `bundle` and `related` are the relational structure of the
 * catalogue. All three are arrays of slugs of OTHER products.
 *
 * `includes` is what already ships with the crib and is already inside its
 * price -- the conversion rails and the guard rail. It is listed so a buyer can
 * see what the 4-in-1 claim actually consists of, and it is NEVER added to the
 * cart: those are not things being sold a second time, and charging for them
 * billed $4,088 for what is a $3,178 order.
 *
 * `bundle` is the genuinely optional, genuinely extra paid add-on. For a crib
 * that is the mattress and nothing else.
 *
 * `related` is the rest of the matching family, the dressers and nightstands.
 *
 * Deliberately curated per product rather than inferred from the name prefix.
 * Inference looks obvious (Addison, Mackenzie, Newport, West Lake) right up
 * until the seven cribs with no family kits at all, which have to fall back to
 * the generic rails -- and a heuristic that silently guesses wrong here puts
 * the wrong $481 kit in someone's cart.
 *
 * Resolved to whole objects here rather than at render time so that no
 * component has to look a slug up, and so an unknown slug is a build failure
 * rather than a blank row in a bundle.
 */
const bySlug = new Map(productIndex.filter(p => p.slug).map(p => [p.slug, p]));

/*
 * Hidden slugs are tracked separately so a relation pointing at one can be
 * told apart from a relation pointing at a typo. The first is a consequence of
 * a deliberate act and is dropped; the second is a mistake and fails the build.
 */
const hiddenSlugs = new Set(hiddenProducts.map(p => p.slug).filter(Boolean));
// A draft that was left out behaves the same: a live product may already name
// it in `related`, and that row simply waits until the draft is published.
const draftSlugs = new Set(draftsLeftOut.map(p => p.slug).filter(Boolean));

const rowsBySlug = new Map();
for (const item of inventory) {
  if (!item.slug) continue;
  if (!rowsBySlug.has(item.slug)) rowsBySlug.set(item.slug, []);
  rowsBySlug.get(item.slug).push(item);
}

/*
 * The exact configuration a relation refers to, or null when it is ambiguous.
 *
 * A cart line is identified by product + variant + stain, so a bundle checkbox
 * has to know all three to add anything. It can only know them when the target
 * has exactly one of each - which every conversion kit and the mattress do,
 * being `variantType: "none"`. A target with real choices cannot be expressed
 * as a checkbox at all, so `bundle` rejects it rather than silently adding an
 * arbitrary finish to someone's cart.
 */
function soleConfig(slug) {
  const rows = rowsBySlug.get(slug) || [];
  if (rows.length !== 1) return null;
  const stains = rows[0].stains || [];
  if (stains.length !== 1) return null;
  return { wood: rows[0].wood, stainName: stains[0].name };
}

function resolveRelation(dirName, field, slugs, ownSlug, priceOverrides, optionalSlugs, uncheckedSlugs) {
  if (!Array.isArray(slugs)) {
    relationProblems.push(`${dirName}: ${field} must be an array of product slugs`);
    return [];
  }
  const out = [];
  const seen = new Set();
  for (const slug of slugs) {
    if (slug === ownSlug) {
      relationProblems.push(`${dirName}: ${field} lists its own slug "${slug}"`);
      continue;
    }
    if (seen.has(slug)) {
      relationProblems.push(`${dirName}: ${field} lists "${slug}" twice`);
      continue;
    }
    if (hiddenSlugs.has(slug)) {
      /*
       * Dropped, not fatal. Hiding a shared accessory - the mattress is in
       * fifteen bundles - would otherwise refuse the build for fifteen
       * products that are each individually fine. Logged so the consequence
       * of the hide is visible in the build output rather than discovered as
       * a bundle that quietly lost a row.
       */
      relationNotices.push(`${dirName}: ${field} drops "${slug}", which is hidden`);
      continue;
    }
    if (draftSlugs.has(slug)) {
      relationNotices.push(`${dirName}: ${field} drops "${slug}", which is a draft`);
      continue;
    }

    const target = bySlug.get(slug);
    if (!target) {
      // The failure this guard exists for: a typo'd or renamed slug would
      // otherwise just disappear from the bundle, and a crib would quietly
      // stop offering its conversion kit.
      relationProblems.push(`${dirName}: ${field} names "${slug}", which is not a product slug`);
      continue;
    }
    const config = soleConfig(slug);
    if (field === 'bundle' && !config) {
      const rows = rowsBySlug.get(slug) || [];
      relationProblems.push(
        `${dirName}: bundle names "${slug}", which has ${rows.length} variant(s) and ` +
          `${rows[0]?.stains?.length ?? 0} finish(es) on the first - a bundle checkbox ` +
          `cannot choose one, so it must be a single-configuration product`
      );
      continue;
    }
    seen.add(slug);
    const override =
      priceOverrides && priceOverrides[target.slug] != null ? Number(priceOverrides[target.slug]) : null;
    const hasOverride = override != null && !Number.isNaN(override);
    out.push({
      slug: target.slug,
      productName: target.productName,
      price: hasOverride ? override : target.minPrice,
      // A per-parent bundle price (product.json bundlePriceOverrides). The cart
      // line carries bundledWith so src/lib/pricing.ts can charge this price
      // only alongside this parent; listPrice is what the item costs alone.
      ...(hasOverride ? { bundleOverride: true, listPrice: target.minPrice } : {}),
      // product.json bundleOptional: an extra that is not part of the package
      // (the guard rails). It never enters the package total.
      ...(optionalSlugs && optionalSlugs.includes(target.slug) ? { optional: true } : {}),
      // product.json bundleUnchecked: the row's checkbox starts unticked on the
      // product page (OTO: the full guard rail). Every other row starts ticked.
      ...(uncheckedSlugs && uncheckedSlugs.includes(target.slug) ? { startsUnchecked: true } : {}),
      image: target.defaultImage,
      category: target.category,
      // Null for a `related` target with real choices; those are links, not
      // add-to-cart controls, so the visitor picks on the product's own page.
      wood: config ? config.wood : null,
      stainName: config ? config.stainName : null,
    });
  }
  return out;
}

let bundleCount = 0;
for (const declared of declaredRelations) {
  const includes = resolveRelation(declared.dirName, 'includes', declared.includes, declared.slug);
  const bundle = resolveRelation(
    declared.dirName,
    'bundle',
    declared.bundle,
    declared.slug,
    declared.bundlePriceOverrides || null,
    declared.bundleOptional,
    declared.bundleUnchecked
  );
  /*
   * bundleOptional and bundleUnchecked name rows of this product's own bundle. One that is not in
   * the bundle is a typo that would otherwise do nothing, so it fails the build.
   */
  for (const slug of [...(declared.bundleOptional || []), ...(declared.bundleUnchecked || [])]) {
    if (!(declared.bundle || []).includes(slug)) {
      relationProblems.push(`${declared.dirName}: bundleOptional/bundleUnchecked names "${slug}", which is not in its bundle`);
    }
  }
  /*
   * bundlePriceOverrides is keyed by bundle slug. A key that is not in the bundle matches no row and
   * silently charges list price; a non-numeric or non-positive value would reach pricing.json as a
   * nonsense (or negative) bundled line. Both fail the build like the two lists above.
   */
  for (const [slug, price] of Object.entries(declared.bundlePriceOverrides || {})) {
    if (!(declared.bundle || []).includes(slug)) {
      relationProblems.push(`${declared.dirName}: bundlePriceOverrides names "${slug}", which is not in its bundle`);
    }
    if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) {
      relationProblems.push(`${declared.dirName}: bundlePriceOverrides["${slug}"] must be a positive number, got ${JSON.stringify(price)}`);
    }
  }
  const related = resolveRelation(declared.dirName, 'related', declared.related, declared.slug);
  if (bundle.length > 0) bundleCount++;
  // Every inventory row for this product carries the same relations: they are
  // a property of the product, not of the wood or finish chosen.
  for (const item of inventory) {
    if (item.slug === declared.slug) {
      item.includes = includes;
      item.bundle = bundle;
      item.related = related;
    }
  }
}

// ---------------------------------------------------------------------------
// Guards. These run before anything is written.
// ---------------------------------------------------------------------------

if (relationProblems.length > 0) {
  fail(`bundle/related do not match the catalogue:\n` + relationProblems.map(p => `    - ${p}`).join("\n"));
}

/*
 * The tripwire counts what PARSED, not what shipped.
 *
 * It exists to catch the pipeline silently emptying the catalogue, and hiding
 * a product on purpose is not that. Counting only the visible ones would mean
 * every deliberate hide also demanded an edit to this constant, which trains
 * whoever hits it to lower the number without thinking - and that is exactly
 * the reflex the guard depends on not existing.
 */
// Drafts that were left out parsed too, for the same reason.
const parsedProducts = productIndex.length + hiddenProducts.length + draftsLeftOut.length;
if (parsedProducts < MIN_EXPECTED_PRODUCTS) {
  fail(
    `only ${parsedProducts} products parsed, expected at least ${MIN_EXPECTED_PRODUCTS}.\n` +
      `    If a product was removed on purpose, lower MIN_EXPECTED_PRODUCTS in this file.`
  );
}

if (placeholderIssues.length > 0) {
  fail(
    `a product that is not a draft still has template placeholders:\n` +
      placeholderIssues.map(p => `    - ${p}`).join("\n") +
      `\n    Fill them in, or put "draft": true back in its product.json.`
  );
}

if (mediaProblems.length > 0) {
  fail(`photos do not match the files on disk:\n` + mediaProblems.map(p => `    - ${p}`).join("\n"));
}

if (hiddenProblems.length > 0) {
  fail(`hidden leaves a product with no variants:\n` + hiddenProblems.map(p => `    - ${p}`).join("\n"));
}

if (availabilityProblems.length > 0) {
  fail(`unavailableStains does not match the data:\n` + availabilityProblems.map(p => `    - ${p}`).join("\n"));
}

if (variantTypeProblems.length > 0) {
  fail(`variantType does not match the data:\n` + variantTypeProblems.map(p => `    - ${p}`).join("\n"));
}

const slugless = productIndex.filter(p => !p.slug);
if (slugless.length > 0) {
  fail(
    `${slugless.length} product(s) have no slug and would be unreachable:\n` +
      slugless.map(p => `    - ${p.productName}`).join("\n")
  );
}

const slugCounts = new Map();
for (const p of productIndex) {
  slugCounts.set(p.slug, (slugCounts.get(p.slug) || 0) + 1);
}
const duplicates = [...slugCounts.entries()].filter(([, n]) => n > 1);
if (duplicates.length > 0) {
  fail(
    `duplicate slugs (later products would silently shadow earlier ones):\n` +
      duplicates.map(([slug, n]) => `    - ${slug} (x${n})`).join("\n")
  );
}

// ---------------------------------------------------------------------------
// Artifacts
// ---------------------------------------------------------------------------

write(join(PUBLIC, "data", "inventory.json"), JSON.stringify(inventory, null, 2) + "\n");
write(
  join(PUBLIC, "data", "draft-inventory.json"),
  JSON.stringify(PREVIEW_CONTEXT ? previewDraftInventory : [], null, 2) + "\n"
);
write(join(PUBLIC, "data", "products.json"), JSON.stringify(productIndex, null, 2) + "\n");
write(join(PUBLIC, "data", "images.json"), JSON.stringify(allImages, null, 2) + "\n");

// Search corpus: shipped to the browser as a lazily-imported chunk, so it holds
// only what MiniSearch indexes or what a result row renders. Deliberately not
// the full inventory.json (525 KB) and not a prebuilt MiniSearch index (larger
// than the docs, and stale-index-after-deploy becomes our problem).
const searchDocs = [];
const seenSearchDoc = new Set();
for (const item of inventory) {
  const id = `${item.productName}||${item.wood}`;
  if (seenSearchDoc.has(id)) continue;
  seenSearchDoc.add(id);
  searchDocs.push({
    id,
    productName: item.productName,
    slug: item.slug,
    wood: item.wood,
    category: item.category || "",
    stainNames: item.stains.map(s => s.name).join(" "),
    // Availability was deliberately omitted here, which meant a search result
    // could never reflect it. It can now, because it is real.
    unavailableStains: item.stains.filter(s => !s.inStock).map(s => s.name),
    description: (item.description || "").slice(0, 300),
    basePrice: item.basePrice,
    stainImages: Object.fromEntries(item.stains.map(s => [s.name, s.image || ""])),
  });
}
makeDir(join(root, "src", "data"), { recursive: true });
write(join(root, "src", "data", "search-docs.json"), JSON.stringify(searchDocs) + "\n");

/*
 * Checkout recommendations: "you may also like".
 *
 * Deliberately the BUNDLE entries only, not `related`. Two reasons. A bundle
 * entry is a single-configuration product, so it can be added from the
 * checkout in one click; a related dresser has a finish to choose and would
 * have to bounce the buyer out of the checkout to pick it. And the useful
 * recommendation at this point is the $310 mattress someone forgot, not a
 * $3,000 dresser - a cart-abandoning distraction at the exact moment they
 * were about to pay.
 *
 * Keyed on productName because that is what a CartItem carries. 0.6 KB
 * gzipped, so it is handed to the page rather than fetched.
 */
const recommendations = {};
for (const item of inventory) {
  if (recommendations[item.productName]) continue;
  const recs = (item.bundle || []).map(r => ({
    slug: r.slug,
    productName: r.productName,
    // For a parent with bundlePriceOverrides this is the parent's bundle price;
    // AlsoLike then adds the line with bundledWith so pricing.ts charges it.
    price: r.price,
    ...(r.bundleOverride ? { bundleOverride: true, listPrice: r.listPrice } : {}),
    image: r.image,
    wood: r.wood,
    stainName: r.stainName,
  }));
  if (recs.length > 0) recommendations[item.productName] = recs;
}
write(
  join(root, "src", "data", "recommendations.json"),
  JSON.stringify(recommendations) + "\n"
);

/*
 * Which kits a parent has a bundle price for, by productName. The cart cannot
 * import the catalogue, but it must apply the server's rule (pricing.ts: the
 * parent's row lists an override for this kit) or its summary shows a bundle
 * price the invoice will not charge. Small enough for the global cart provider.
 */
const bundlePrices = {};
for (const [parent, recs] of Object.entries(recommendations)) {
  const kits = recs.filter(r => r.bundleOverride).map(r => r.productName);
  if (kits.length > 0) bundlePrices[parent] = kits;
}
write(join(root, "src", "data", "bundle-prices.json"), JSON.stringify(bundlePrices) + "\n");

// Pricing table: the only catalogue data /api/quotes needs. Imported
// statically by src/lib/pricing.ts so it is always in the function bundle -- public/ is
// uploaded to the CDN, not traced into the lambda, so a runtime readFileSync
// of public/data/inventory.json is not reliable under Next on Vercel.
const pricing = inventory.map(item => ({
  productName: item.productName,
  wood: item.wood,
  basePrice: item.basePrice,
  addons: (item.addons || []).map(a => ({ name: a.name, price: a.price ?? 0 })),
  // Bundle prices this product (the parent) grants its add-ons. pricing.ts
  // applies one only to a line that names this parent in bundledWith AND only
  // while this parent is in the same cart.
  bundleOverrides: (item.bundle || [])
    .filter(r => r.bundleOverride && r.wood && r.stainName)
    .map(r => ({ productName: r.productName, wood: r.wood, stainName: r.stainName, price: r.price })),
  stains: item.stains.map(s => ({
    name: s.name,
    priceAddition: s.priceAddition || 0,
    inStock: s.inStock !== false,
  })),
}));
// data/ holds only generated output now that the stale hand-maintained copies
// of the catalogue were removed, so it will not exist in a fresh clone.
makeDir(join(root, "data"), { recursive: true });
write(join(root, "data", "pricing.json"), JSON.stringify(pricing) + "\n");

console.log(`Generated from ${productDirs.length} product directories`);
if (DRY_RUN) console.log("  dry run: every guard passed, nothing written");
if (draftsIncluded.length > 0) {
  console.log(`  INCLUDED ${draftsIncluded.length} draft(s) - dev data, not for deploy:`);
  for (const d of draftsIncluded) console.log(`    ${d}`);
}
if (draftsLeftOut.length > 0) {
  console.log(`  left out ${draftsLeftOut.length} draft(s) (dev and preview only):`);
  for (const d of draftsLeftOut) console.log(`    ${d.dirName}`);
}
if (hiddenProducts.length > 0) {
  console.log(`  hid ${hiddenProducts.length} product(s) entirely:`);
  for (const h of hiddenProducts) console.log(`    ${h.dirName}`);
}
if (relationNotices.length > 0) {
  for (const n of relationNotices) console.log(`    ${n}`);
}
if (hiddenVariants.length > 0) {
  // Logged rather than silent: a variant vanishing from the catalogue should be
  // visible in the build output, not something you discover from a 404.
  console.log(`  hid ${hiddenVariants.length} product(s)' variants:`);
  for (const h of hiddenVariants) console.log(`    ${h}`);
}
if (dedupedWords.length > 0) {
  console.log(`  collapsed ${dedupedWords.length} repeated word(s):`);
  for (const d of dedupedWords) console.log(`    ${d}`);
}
if (bundleCount > 0) {
  const items = inventory.reduce((n, i) => n + (i.bundle?.length || 0), 0);
  console.log(`  relations: ${bundleCount} product(s) with a bundle, ${items} bundle rows`);
}
const stainRows = inventory.reduce((n, i) => n + i.stains.length, 0);
const oosRows = inventory.reduce((n, i) => n + i.stains.filter(s => !s.inStock).length, 0);
console.log(`  public/data/inventory.json:  ${inventory.length} items, ${stainRows} finishes (${oosRows} unavailable)`);
console.log(`  public/data/products.json:   ${productIndex.length} products`);
console.log(`  public/data/images.json:     ${allImages.length} images`);
console.log(`  src/data/search-docs.json:   ${searchDocs.length} docs`);
console.log(`  src/data/bundle-prices.json: ${Object.keys(bundlePrices).length} parents`);
console.log(`  src/data/recommendations.json: ${Object.keys(recommendations).length} products`);
console.log(`  data/pricing.json:           ${pricing.length} rows`);
