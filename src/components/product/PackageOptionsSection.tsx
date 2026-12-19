'use client';

import { useMemo, useState } from 'react';
import { formatPrice } from '@/lib/format';
import type { PackageOption } from '@/types';

interface Props {
  options: PackageOption[];
  basePrice: number;
  isPreview?: boolean;
}

/**
 * Preview/package add-on and set-piece option rows for products loaded from
 * Pricing App load packages before those sibling pieces exist as live site
 * products. Renders nothing when no package options are present.
 */
export default function PackageOptionsSection({ options, basePrice, isPreview = false }: Props) {
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  const addOns = useMemo(() => options.filter(o => o.kind === 'add-on'), [options]);
  const setPieces = useMemo(() => options.filter(o => o.kind === 'set-piece'), [options]);

  if (options.length === 0) return null;

  const toggle = (id: string) => setSelected(prev => ({ ...prev, [id]: !prev[id] }));

  const extraTotal = options.reduce(
    (sum, item) => (selected[item.id] ? sum + (Number(item.price) || 0) : sum),
    0
  );
  const total = basePrice + extraTotal;

  const renderRows = (list: PackageOption[]) => (
    <ul className="bundle-list">
      {list.map(item => {
        const isOn = Boolean(selected[item.id]);
        const rowId = 'pkg-opt-' + item.id;
        return (
          <li key={item.id}>
            <label
              htmlFor={rowId}
              className={item.image ? "bundle-row package-option-row package-option-row--thumb" : "bundle-row package-option-row"}
              data-checked={isOn ? 'true' : 'false'}
            >
              <input
                type="checkbox"
                id={rowId}
                className="bundle-check"
                checked={isOn}
                onChange={() => toggle(item.id)}
              />
              {item.image ? (
                <span className="bundle-thumb">
                  {/* eslint-disable-next-line @next/next/no-img-element -- 48px thumbnail. */}
                  <img src={item.image} alt={item.alt || item.name} loading="lazy" />
                </span>
              ) : null}
              <span className="bundle-name body-md">
                {item.name}
                {item.sku ? <span className="package-option-sku"> ({item.sku})</span> : null}
              </span>
              <span className="bundle-price body-md">
                Starting at {formatPrice(item.price)}
                {isPreview && item.priceFlag ? (
                  <span className="price-flag-badge price-flag-badge--sm">{item.priceFlag}</span>
                ) : null}
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );

  return (
    <section className="bundle-panel package-options-panel" aria-label="Add-ons and Set Pieces">
      {addOns.length > 0 && (
        <>
          <h3 className="label-caps bundle-heading">Add-ons</h3>
          {renderRows(addOns)}
        </>
      )}

      {setPieces.length > 0 && (
        <>
          <h3 className="label-caps bundle-heading">Collection pieces</h3>
          {renderRows(setPieces)}
        </>
      )}

      <div className="bundle-total">
        <span className="body-lg">Selected Total</span>
        <span className="headline-md" role="status" aria-live="polite">
          Starting at {formatPrice(total)}
        </span>
      </div>
    </section>
  );
}
