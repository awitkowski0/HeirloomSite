import { humanizeWood, variantLabel } from '@/lib/labels';
import { stainLabel } from '@/lib/stainColors';
import type { VariantType } from '@/types';

/*
 * HCC-134 M3 (CoS ask-kocdrj): the finish a product page shows, named the way
 * the feed names g:color, for the hero alt text and Product JSON-LD.
 *   wood   - the stain under the selected wood ("Antique Slate")
 *   finish - the finish variant itself ("Carbon")
 *   other  - null, so callers fall back to the plain product name
 */
export interface ShownFinish {
  /** Wood the finish sits on, for `wood` products only. */
  wood: string | null;
  finish: string;
}

const PLACEHOLDER = new Set(['', 'default', 'default title', 'none']);

function clean(value: string | null | undefined): string {
  const v = (value ?? '').trim();
  return PLACEHOLDER.has(v.toLowerCase()) ? '' : v;
}

export function shownFinish(
  variantType: VariantType | null | undefined,
  wood: string | null | undefined,
  stain: string | null | undefined,
): ShownFinish | null {
  if (variantType === 'wood') {
    const finish = clean(stainLabel(clean(stain)));
    if (!finish) return null;
    const w = clean(wood);
    return { wood: w ? humanizeWood(w) : null, finish };
  }
  if (variantType === 'finish') {
    const finish = clean(variantLabel(clean(wood), ''));
    return finish ? { wood: null, finish } : null;
  }
  return null;
}

/** "Hudson ... in Brown Maple, Antique Slate finish"; plain name when there is no finish. */
export function heroAltText(productName: string, shown: ShownFinish | null): string {
  if (!shown) return productName;
  return shown.wood
    ? `${productName} in ${shown.wood}, ${shown.finish} finish`
    : `${productName} in ${shown.finish} finish`;
}

/** "Antique Slate finish" / "Brown Maple, Antique Slate finish". */
export function finishPhrase(shown: ShownFinish | null): string | null {
  if (!shown) return null;
  return shown.wood ? `${shown.wood}, ${shown.finish} finish` : `${shown.finish} finish`;
}
