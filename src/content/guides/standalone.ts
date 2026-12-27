import type { Guide } from './types';

/**
 * Repo guides that are their own page under src/app/guides/<slug>, not an
 * entry in the registry. The /guides index and the sitemap list them with
 * the registry and with articles Soro posted (see src/lib/soro/guides.ts).
 * A repo guide always wins a slug.
 *
 * Do not fold these into the registry: each one is a hand-built page and
 * stays that way.
 */
export interface GuideListItem {
  slug: string;
  title: string;
  /** ISO 8601 with an offset, used to sort the index and stamp the sitemap. */
  dateModified: string;
  /** First publication, ISO 8601 with an offset (Article JSON-LD). Defaults to dateModified. */
  datePublished?: string;
  /** One- or two-sentence card text on the /guides index. */
  lede: string;
  ogImage?: Guide['ogImage'];
}

export const STANDALONE_GUIDES: readonly GuideListItem[] = [
  {
    slug: 'how-to-clean-a-wooden-crib',
    title: 'How to Clean a Wooden Crib',
    // Last content change of src/app/guides/how-to-clean-a-wooden-crib/page.tsx
    // (the refinishing section was dropped). The page itself carries no date.
    dateModified: '2026-11-23T07:55:41-05:00',
    // First commit of src/app/guides/how-to-clean-a-wooden-crib/page.tsx.
    datePublished: '2026-11-18T16:37:21-05:00',
    lede: "Dust, then wipe with a damp cloth and mild soap. See what Old Town Oak, Fisher's and Kids Comfort say in their crib instructions.",
  },
  {
    slug: 'are-convertible-cribs-worth-it',
    title: 'Are Convertible Cribs Worth It for Your Family?',
    // First published with this page, from the Soro export on HPA PR #479
    // (copy fix 7:32 AM ET, 7 Dec 2026).
    dateModified: '2026-12-07T07:32:00-05:00',
    lede: 'Are convertible cribs worth it? See when solid hardwood, planned conversion kits, and lasting design make the investment practical for families over time.',
  },
  {
    slug: 'crib-conversion-kit-compatibility-checks',
    title: 'Crib Conversion Kit Compatibility Checks',
    // First published with this page, from Soro article f447066e (10 Dec 2026).
    dateModified: '2026-12-10T07:00:00-05:00',
    lede: 'Crib conversion kit compatibility depends on the exact crib model, hardware, and rail design. Learn what to confirm before you order hardwood furniture.',
  },
  {
    slug: 'made-in-usa-cribs',
    title: 'Made in USA Cribs Built for the Years Ahead',
    // First published with this page, from Soro article 95a9a474 (21 Dec 2026).
    dateModified: '2026-12-21T12:00:00-05:00',
    lede: 'Made in USA cribs can offer solid hardwood, lasting design, and clear conversion planning. Learn what to ask before you order a nursery crib with care.',
  },
  {
    slug: 'when-to-lower-a-crib-mattress',
    title: "When to Lower a Crib Mattress, and How to Do It",
    dateModified: '2026-12-27T08:39:00-05:00',
    lede: "When to lower a crib mattress: highest for a newborn, middle before sitting up, lowest before standing. AAP guidance plus a quick one-wrench how-to video.",
  },
];

export function toListItem(g: Pick<Guide, 'slug' | 'title' | 'dateModified' | 'answerFirst'> & { ogImage?: Guide['ogImage'] }): GuideListItem {
  const first = g.answerFirst[0] ?? '';
  const lede = first.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
  return { slug: g.slug, title: g.title, dateModified: g.dateModified, lede, ...(g.ogImage ? { ogImage: g.ogImage } : {}) };
}

/**
 * Repo items first (standalone pages, then the registry), then stored items.
 * The first time a slug appears wins, so a repo guide is never replaced by a
 * stored one. Sorted most recently updated first.
 */
export function mergeGuideLists(repo: readonly GuideListItem[], stored: readonly GuideListItem[]): GuideListItem[] {
  const seen = new Set<string>();
  const out: GuideListItem[] = [];
  for (const item of [...repo, ...stored]) {
    if (seen.has(item.slug)) continue;
    seen.add(item.slug);
    out.push(item);
  }
  return out.sort((a, b) => Date.parse(b.dateModified) - Date.parse(a.dateModified));
}
