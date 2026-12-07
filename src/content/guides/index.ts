import type { Guide } from './types';
import { STANDALONE_GUIDES } from './standalone';
import sampleChoosingACribFinish from './sample-choosing-a-crib-finish';

/**
 * The guides registry: every published article, one import per line.
 *
 * Empty on purpose until the first Brand-approved article lands. While it is
 * empty, /guides and /guides/<anything> answer 404, nothing is added to the
 * sitemap and the footer shows no "All guides" link.
 *
 * Guides Soro posts to /api/soro do not go here: they are saved in the site
 * store and added to /guides and the sitemap by src/lib/soro/guides.ts (see
 * docs/SORO-GUIDES.md). A guide kept in the repo is added by hand:
 *   1. add src/content/guides/<slug>.ts default-exporting a Guide,
 *   2. import it here and add it to GUIDES,
 *   3. put its images in public/images/guides/<slug>/.
 * tests/guides.test.ts checks every entry.
 */
export const GUIDES: readonly Guide[] = [];

/**
 * Sample guide (copy in tests/fixtures/soro-to-guide/sample-article.md), so a branch preview has a
 * real /guides page and sitemap entry to look at. It is listed ONLY when
 * Vercel builds a preview (VERCEL_ENV is "preview"). A production build, a
 * local build and the tests never list it, so merging this file publishes
 * nothing. Delete it with the first real article if you no longer want it.
 */
export const PREVIEW_ONLY_GUIDES: readonly Guide[] = [sampleChoosingACribFinish];

export function previewGuidesFor(vercelEnv: string | undefined): readonly Guide[] {
  return vercelEnv === 'preview' ? PREVIEW_ONLY_GUIDES : [];
}

/** What the site lists: the registry, plus the preview-only sample on a preview build. */
const LISTED: readonly Guide[] = [...GUIDES, ...previewGuidesFor(process.env.VERCEL_ENV)];

/**
 * Wording for the /guides index page. The index only renders once at least
 * one article exists; Brand reviews this wording with article #1.
 */
export const GUIDES_INDEX = {
  heading: 'Guides',
  metaTitle: 'Guides',
  metaDescription:
    'Plain answers for parents choosing, using, and caring for solid hardwood nursery furniture: cribs, conversion, finishes, and more.',
  lede: 'Plain answers for parents choosing, using, and caring for nursery furniture.',
} as const;

/** Every guide, most recently updated first. */
export function getGuides(): Guide[] {
  return [...LISTED].sort((a, b) => Date.parse(b.dateModified) - Date.parse(a.dateModified));
}

export function getGuide(slug: string): Guide | undefined {
  return LISTED.find(g => g.slug === slug);
}

export function hasGuides(): boolean {
  // The /guides index and the footer "All guides" link are shown once any
  // repo guide exists, including a standalone page such as
  // how-to-clean-a-wooden-crib, even while the registry is empty.
  return LISTED.length > 0 || STANDALONE_GUIDES.length > 0;
}
