'use client';

import { useState } from 'react';
import type { WoodTypeOption } from '@/types';

/**
 * Optional wood-type choice for products loaded from a package that lists wood
 * types (e.g. the six Willow woods). Text chips until a swatch image exists.
 * Renders only when product data lists woodTypes, so live products are unchanged.
 */
export default function WoodTypeSelector({ woodTypes }: { woodTypes: WoodTypeOption[] }) {
  const [selected, setSelected] = useState(woodTypes[0]?.name ?? '');
  if (woodTypes.length === 0) return null;
  return (
    <section className="config-section wood-type-section">
      <div className="config-header">
        <h3 className="label-caps">Wood type</h3>
      </div>
      <div className="wood-grid" role="radiogroup" aria-label="Wood type">
        {woodTypes.map(w => {
          const isSelected = selected === w.name;
          return (
            <button
              key={w.name}
              type="button"
              role="radio"
              aria-checked={isSelected}
              className={['wood-chip', w.swatch ? 'wood-chip--swatch' : '', isSelected ? 'selected' : '']
                .filter(Boolean)
                .join(' ')}
              onClick={() => setSelected(w.name)}
            >
              {w.swatch ? (
                // eslint-disable-next-line @next/next/no-img-element -- 24px swatch thumbnail.
                <img src={w.swatch} alt="" loading="lazy" className="wood-chip-swatch" />
              ) : null}
              <span>{w.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
