import { cache } from 'react';
import type { Guide } from '@/content/guides/types';
import { GUIDES, getGuides } from '@/content/guides';
import { SLUG_RE } from './content.mjs';
import { getStoredGuides } from './store';

/**
 * Every guide the site shows: the ones kept in the repo (src/content/guides)
 * plus the ones Soro posted to /api/soro. A repo guide always wins a slug.
 */
export const getAllGuides = cache(async (): Promise<Guide[]> => {
  const repo = getGuides();
  const taken = new Set([...repo, ...GUIDES].map(g => g.slug));
  const stored = (await getStoredGuides()).filter(g => !taken.has(g.slug));
  return [...repo, ...stored].sort((a, b) => Date.parse(b.dateModified) - Date.parse(a.dateModified));
});

export async function findGuide(slug: string): Promise<Guide | undefined> {
  // Junk addresses never reach storage.
  if (!SLUG_RE.test(slug) || slug.length > 100) return undefined;
  const repo = getGuides().find(g => g.slug === slug);
  if (repo) return repo;
  return (await getStoredGuides()).find(g => g.slug === slug);
}
