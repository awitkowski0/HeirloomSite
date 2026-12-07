import type { Guide } from '@/content/guides/types';
import { DEFAULT_OG_IMAGE, SITE_NAME } from '@/lib/seo';
import { blocksToStructure, collapse, guideCopy, htmlToBlocks, markdownToBlocks, nyIso, plain, slugify, SLUG_RE } from './content.mjs';
import { checkCopy, checkShipTo, formatHits } from './copy-check.mjs';
import { vetFeaturedImage } from './image';

/**
 * Turns one post from Soro into a Guide, or says why not.
 *
 * Field names follow the one Soro publish format that is public (its
 * WordPress connector): title, content (HTML), slug, excerpt, meta_description,
 * status, soro_article_id, featured_image_url. A few common spellings are
 * accepted too. Soro's own Next.js/webhook screen is not public; confirm the
 * names there before turning it on.
 */
export const MAX_BODY_CHARS = 400_000;
/** Slugs that belong to guides kept in the repo; a post can never replace them. */
const RESERVED_SLUGS = new Set(['how-to-clean-a-wooden-crib', 'page', 'new']);

export type IngestOutcome =
  | { kind: 'stored'; guide: Guide; sourceId?: string; warnings: string[] }
  | { kind: 'skipped'; reason: string }
  | { kind: 'rejected'; status: number; errors: string[] };

const text = (v: unknown): string => (typeof v === 'string' ? collapse(v) : '');

function pick(o: Record<string, unknown>, ...names: string[]): unknown {
  for (const n of names) if (o[n] !== undefined && o[n] !== null && o[n] !== '') return o[n];
  return undefined;
}

export interface IngestOptions {
  now?: Date;
  fetchImpl?: typeof fetch;
  /** Slugs already used by guides kept in the repo. */
  repoSlugs?: string[];
  /** The stored article this post updates, if any (keeps its web address and first publish date). */
  existing?: Guide | null;
}

export async function ingestPost(payload: unknown, opts: IngestOptions = {}): Promise<IngestOutcome> {
  const now = opts.now ?? new Date();
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload))
    return { kind: 'rejected', status: 400, errors: ['the post must be one JSON object'] };
  const p = payload as Record<string, unknown>;

  const status = text(pick(p, 'status')).toLowerCase() || 'draft';
  if (!['publish', 'published'].includes(status))
    return { kind: 'skipped', reason: `status is "${status}"; only "publish" goes live, so nothing was stored` };

  const title = text(pick(p, 'title'));
  const content = typeof pick(p, 'content', 'body', 'html', 'content_html') === 'string' ? (pick(p, 'content', 'body', 'html', 'content_html') as string) : '';
  const errors: string[] = [];
  if (!title) errors.push('title is required');
  if (content.trim() === '') errors.push('content is required');
  if (title.length > 110) errors.push(`title is ${title.length} characters (max 110)`);
  if (content.length > MAX_BODY_CHARS) return { kind: 'rejected', status: 413, errors: [`content is larger than ${MAX_BODY_CHARS} characters`] };
  if (errors.length > 0) return { kind: 'rejected', status: 422, errors };

  // Banned-word check on every line the post carries. Hits hold the article.
  const metaDescriptionRaw = text(pick(p, 'meta_description', 'metaDescription', 'description', 'excerpt'));
  const metaTitleRaw = text(pick(p, 'meta_title', 'metaTitle'));
  const hits = [
    ...formatHits(checkCopy(title, 1), 'title'),
    ...formatHits(checkCopy(metaTitleRaw, 1), 'meta_title'),
    ...formatHits(checkCopy(metaDescriptionRaw, 1), 'meta_description'),
    // Tags are blanked (line numbers kept) so an attribute value is not read as article wording.
    ...formatHits(checkCopy(content.replace(/<[^>]*>/g, m => m.replace(/[^\n]/g, ' ')), 1), 'content'),
  ];
  if (hits.length > 0) return { kind: 'rejected', status: 422, errors: ['held: the article uses wording Heirloom does not allow. Fix it in Soro and post again.', ...hits] };

  const warnings: string[] = [];
  const isHtml = /^\s*</.test(content);
  const blocks = isHtml ? htmlToBlocks(content, warnings) : markdownToBlocks(content, warnings);
  const { intro, sections, faq } = blocksToStructure(blocks, warnings);
  if (sections.length === 0) return { kind: 'rejected', status: 422, errors: ['no h2 headings found in the content; a guide needs at least one section'] };
  const answerFirst = intro.length > 0 ? intro : [sections[0].paragraphs.shift() ?? ''].filter(Boolean);
  if (answerFirst.length === 0) return { kind: 'rejected', status: 422, errors: ['the article has no opening paragraph'] };
  for (const s of sections) if (s.paragraphs.length === 0 && !s.list && !s.table) warnings.push(`section "${s.h2}" has no text`);

  const slug = opts.existing?.slug ?? slugify(text(pick(p, 'slug')) || title);
  if (!SLUG_RE.test(slug) || slug.length > 100) return { kind: 'rejected', status: 422, errors: [`slug "${slug}" is not usable (lowercase letters, numbers and hyphens, up to 100 characters)`] };
  if (RESERVED_SLUGS.has(slug) || (opts.repoSlugs ?? []).includes(slug))
    return { kind: 'rejected', status: 409, errors: [`slug "${slug}" belongs to a guide kept in the site code and is never replaced by a post`] };

  const room = 60 - ` | ${SITE_NAME}`.length;
  let metaTitle = metaTitleRaw || title;
  if (metaTitle.length > room) {
    const cut = metaTitle.slice(0, room + 1);
    metaTitle = cut.slice(0, Math.max(cut.lastIndexOf(' '), 10)).replace(/[\s,:;\-\u2013\u2014]+$/, '');
    metaTitle = metaTitle.replace(/(\s+(a|an|the|for|to|of|and|or|in|on|with|your|my|do|i|is|are|how|what))+$/i, '');
  }
  let metaDescription = metaDescriptionRaw || plain(answerFirst[0]);
  if (metaDescription.length > 155) {
    metaDescription = metaDescription.slice(0, 152).replace(/\s+\S*$/, '').replace(/[\s,;:-]+$/, '') + '...';
    warnings.push('the meta description was longer than 155 characters and was shortened');
  }
  if (metaDescription.length < 70) warnings.push(`the meta description is ${metaDescription.length} characters (70 to 155 reads best in search)`);

  const bodyLinks: { label: string; href: string }[] = [];
  const collect = (s: string) => { for (const m of s.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) bodyLinks.push({ label: m[1], href: m[2] }); };
  [...answerFirst, ...sections.flatMap(s => [...s.paragraphs, ...(s.list?.items ?? []), ...(s.table ? [...s.table.head, ...s.table.rows.flat()] : [])])].forEach(collect);
  const seen = new Set<string>();
  const related = bodyLinks.filter(l => (seen.has(l.href) ? false : (seen.add(l.href), true))).slice(0, 4);
  if (related.length === 0) related.push({ label: 'Shop cribs', href: '/products/cribs' }, { label: 'Contact us', href: '/contact' });

  const publishedRaw = text(pick(p, 'published_at', 'datePublished', 'date'));
  const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?([+-]\d{2}:\d{2}|Z)$/;
  const datePublished = opts.existing?.datePublished ?? (iso.test(publishedRaw) && Date.parse(publishedRaw) <= now.getTime() ? publishedRaw : nyIso(now));
  const dateModified = nyIso(now);

  const guide: Guide = {
    slug, title, metaTitle, metaDescription, datePublished, dateModified,
    answerFirst,
    sections: sections.map(s => ({ h2: s.h2, paragraphs: s.paragraphs, ...(s.list ? { list: s.list } : {}), ...(s.table ? { table: s.table } : {}) })),
    faq, related, images: [],
    ogImage: { src: '/og-default.jpg', alt: DEFAULT_OG_IMAGE.alt, width: 1200, height: 630 },
    sources: [],
  };

  // The copy check again on the converted text (it catches wording split across lines) and SHIPTO-1.
  const derived = [
    ...guideCopy(guide).flatMap(([where, t]: [string, string]) => formatHits(checkCopy(t, 0), where)),
    ...formatHits(checkShipTo(guideCopy(guide).map(([, t]: [string, string]) => t).join('\n')), 'article'),
  ];
  if (derived.length > 0) return { kind: 'rejected', status: 422, errors: ['held: the article uses wording Heirloom does not allow. Fix it in Soro and post again.', ...derived] };

  // One featured image, real product photos only.
  const imageRaw = pick(p, 'featured_image_url', 'featuredImageUrl', 'featured_image', 'image');
  const imageUrl = typeof imageRaw === 'string' ? imageRaw : typeof (imageRaw as { url?: unknown } | undefined)?.url === 'string' ? (imageRaw as { url: string }).url : '';
  if (imageUrl) {
    const altHint = text(pick(p, 'featured_image_alt', 'image_alt'));
    const img = await vetFeaturedImage(imageUrl, altHint || undefined, opts.fetchImpl);
    if (img.ok) guide.images.push({ src: img.path, alt: img.alt, width: img.width, height: img.height });
    else warnings.push(img.reason);
  }
  const altHits = guide.images.flatMap(i => checkCopy(i.alt, 0));
  if (altHits.length > 0) return { kind: 'rejected', status: 422, errors: ['held: the image description uses wording Heirloom does not allow', ...formatHits(altHits, 'image alt')] };

  const id = pick(p, 'soro_article_id', 'article_id', 'id');
  return { kind: 'stored', guide, sourceId: id === undefined ? undefined : String(id).slice(0, 120), warnings };
}
