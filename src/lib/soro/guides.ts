import { cache } from 'react';
import type { Guide } from '@/content/guides/types';
import { getGuides } from '@/content/guides';
import { STANDALONE_GUIDES, mergeGuideLists, toListItem, type GuideListItem } from '@/content/guides/standalone';
import { SLUG_RE } from './content.mjs';
import { getStoredGuides } from './store';

export type { GuideListItem };
export { mergeGuideLists, STANDALONE_GUIDES };

/**
 * Every guide the site lists: standalone repo pages, registry (and the
 * preview-only sample on a preview build), then articles Soro posted.
 * A repo guide always wins a slug.
 */
export const getAllGuides = cache(async (): Promise<GuideListItem[]> => {
  const repo = [...STANDALONE_GUIDES, ...getGuides().map(toListItem)];
  const stored = (await getStoredGuides()).map(toListItem);
  return mergeGuideLists(repo, stored);
});

export async function findGuide(slug: string): Promise<Guide | undefined> {
  // Junk addresses never reach storage. Standalone pages have their own
  // route, so they are not returned here.
  if (!SLUG_RE.test(slug) || slug.length > 100) return undefined;
  const repo = getGuides().find(g => g.slug === slug);
  if (repo) return repo;
  return (await getStoredGuides()).find(g => g.slug === slug);
}
