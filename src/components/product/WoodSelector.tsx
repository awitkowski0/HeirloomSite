'use client';

import { humanizeWood } from '@/lib/labels';

interface Props {
  woods: string[];
  selected: string;
  onSelect: (wood: string) => void;
  disabled: (wood: string) => boolean;
  label?: string;
  swatches?: Record<string, string>;
}

export default function WoodSelector({
  woods,
  selected,
  onSelect,
  disabled,
  label = 'Select Option',
  swatches,
}: Props) {
  return (
    <section className="config-section">
      <div className="config-header">
        <h3 className="label-caps">01. {label}</h3>
      </div>
      <div className="wood-grid" role="radiogroup" aria-label={label}>
        {woods.map(wood => {
          const isDisabled = disabled(wood);
          const isSelected = selected === wood;
          const swatchUrl = swatches?.[wood];
          return (
            <button
              key={wood}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={isDisabled}
              className={[
                'wood-chip',
                swatchUrl ? 'wood-chip--swatch' : '',
                isSelected ? 'selected' : '',
                isDisabled ? 'is-out-of-stock' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => onSelect(wood)}
            >
              {swatchUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- 24px swatch thumbnail.
                <img src={swatchUrl} alt="" loading="lazy" className="wood-chip-swatch" />
              ) : null}
              <span>{humanizeWood(wood)}</span>
              {isDisabled && <span className="wood-chip-oos">Sold Out</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
