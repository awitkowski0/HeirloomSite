import { GUIDES } from '@/content/guides';
import { BRAND_SITE_URL, SITE_NAME } from '@/lib/seo';
import { authorize, SECRET_ENV } from './auth';
import { ingestPost, MAX_BODY_CHARS } from './ingest';
import { createStore, storeConfig, STORE_ENV, type GuideStore } from './store';

/**
 * The /api/soro handlers (src/app/api/soro/route.ts is a thin wrapper).
 *
 * Soro posts finished articles here: https://heirloomcribsandmore.com/api/soro
 *
 *   POST    publish or update one article (JSON; see src/lib/soro/ingest.ts)
 *   GET     connection check (Soro's "verify" call): answers the site name
 *   DELETE  take one article down: {"slug": "..."} or ?slug=...
 *
 * Every call needs the shared secret, sent as `X-Soro-Key: <secret>` or
 * `Authorization: Bearer <secret>`, compared in constant time against the
 * env var named in SECRET_ENV. If that env var is unset the route refuses
 * everything. Articles are saved to the key-value store named in STORE_ENV
 * (no git write, no repo token) and the /guides pages are refreshed. Articles
 * whose status is not "publish", or that use banned wording, are not stored.
 * Nothing here ever returns or logs the secret or the store token.
 */

export interface SoroDeps {
  store: () => GuideStore | null;
  revalidate: (path: string) => void;
  fetchImpl?: typeof fetch;
}

/** The real storage, with the cache refresh (revalidatePath from next/cache) handed in by the route. */
export function liveDeps(revalidate: (path: string) => void): SoroDeps {
  return {
    store: () => {
      const cfg = storeConfig();
      return cfg ? createStore(cfg) : null;
    },
    revalidate,
  };
}

const json = (body: Record<string, unknown>, status: number) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

function gate(req: Request): Response | null {
  const auth = authorize(req.headers);
  if (auth === 'unconfigured') return json({ success: false, error: `not configured: ${SECRET_ENV} is not set on the site` }, 503);
  if (auth === 'denied') return json({ success: false, error: 'unauthorized' }, 401);
  return null;
}

function refresh(deps: SoroDeps, slug: string) {
  for (const path of ['/guides', `/guides/${slug}`, '/sitemap.xml']) {
    try {
      deps.revalidate(path);
    } catch {
      // revalidation runs only inside a Next server; the next scheduled refresh picks it up
    }
  }
}

export async function handleGet(req: Request) {
  const denied = gate(req);
  if (denied) return denied;
  return json({ success: true, site_name: SITE_NAME, site_url: BRAND_SITE_URL, storage: storeConfig() ? 'ready' : `missing: set ${STORE_ENV.url[0]} and ${STORE_ENV.token[0]}` }, 200);
}

export async function handlePost(req: Request, deps: SoroDeps) {
  const denied = gate(req);
  if (denied) return denied;

  const store = deps.store();
  if (!store) return json({ success: false, error: `storage is not configured (set ${STORE_ENV.url[0]} and ${STORE_ENV.token[0]})` }, 503);

  const length = Number(req.headers.get('content-length') ?? '0');
  if (length > MAX_BODY_CHARS * 2) return json({ success: false, error: 'post is too large' }, 413);
  let payload: unknown;
  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY_CHARS * 2) return json({ success: false, error: 'post is too large' }, 413);
    payload = JSON.parse(raw);
  } catch {
    return json({ success: false, error: 'the body is not valid JSON' }, 400);
  }

  try {
    // An update keeps the web address and first publish date of the stored article with the same Soro id.
    const existing = await store.list();
    const o = payload as Record<string, unknown> | null;
    const id = o && typeof o === 'object' ? (o.soro_article_id ?? o.article_id ?? o.id) : undefined;
    const match = id !== undefined ? existing.find(e => e.sourceId === String(id)) : undefined;
    const outcome = await ingestPost(payload, { existing: match?.guide ?? null, repoSlugs: GUIDES.map(g => g.slug), fetchImpl: deps.fetchImpl });
    if (outcome.kind === 'skipped') return json({ success: true, stored: false, message: outcome.reason }, 202);
    if (outcome.kind === 'rejected') return json({ success: false, stored: false, errors: outcome.errors }, outcome.status);
    await store.put({ guide: outcome.guide, sourceId: outcome.sourceId, storedAt: new Date().toISOString() });
    refresh(deps, outcome.guide.slug);
    return json({ success: true, stored: true, slug: outcome.guide.slug, url: `${BRAND_SITE_URL}/guides/${outcome.guide.slug}`, updated: !!match, warnings: outcome.warnings }, match ? 200 : 201);
  } catch {
    return json({ success: false, error: 'storage failed; nothing was saved. Try again' }, 502);
  }
}

export async function handleDelete(req: Request, deps: SoroDeps) {
  const denied = gate(req);
  if (denied) return denied;
  const store = deps.store();
  if (!store) return json({ success: false, error: 'storage is not configured' }, 503);
  let slug = new URL(req.url).searchParams.get('slug') ?? '';
  if (!slug) {
    try {
      slug = String(((await req.json()) as { slug?: unknown }).slug ?? '');
    } catch {
      slug = '';
    }
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return json({ success: false, error: 'slug is required' }, 400);
  try {
    const removed = await store.remove(slug);
    if (removed) refresh(deps, slug);
    return json({ success: true, removed }, removed ? 200 : 404);
  } catch {
    return json({ success: false, error: 'storage failed' }, 502);
  }
}
