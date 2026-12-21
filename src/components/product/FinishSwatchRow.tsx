/*
 * Phil t3226u (CoS ask-lessd4): on product pages without the finish selector
 * (dressers, nightstands, highchairs), a row of the builder's stain swatch
 * images with finish names, where the finish selector sits on crib pages.
 * Display only: no selection, no buttons. Rendered only when product data
 * has swatches. Uses the existing config-section and stain-swatch styles.
 */
export default function FinishSwatchRow({
  swatches,
}: {
  swatches: { name: string; image: string }[];
}) {
  if (swatches.length === 0) return null;
  return (
    <section className="config-section finish-swatch-row">
      <ul className="finish-swatch-list">
        {swatches.map(swatch => (
          <li key={swatch.name} className="finish-swatch-item">
            <span className="stain-swatch">
              {/* eslint-disable-next-line @next/next/no-img-element -- 48px swatch, same as the finish selector. */}
              <img src={swatch.image} alt="" loading="lazy" className="stain-swatch-img" />
            </span>
            <span className="body-md finish-swatch-name">{swatch.name}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
