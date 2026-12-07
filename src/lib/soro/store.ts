import { cache } from 'react';
import type { Guide } from '@/content/guides/types';

/**
 * Where posted articles live: an Upstash Redis (Vercel KV) store, reached over
 * its REST API with plain fetch. No git writes, no repo token, no new
 * dependency. Env var NAMES only (values are set in Vercel, never here):
 *   KV_REST_API_URL, KV_REST_API_TOKEN       (set by Vercel's Upstash integration)
 *   UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN   (accepted as the same pair)
 * With no store configured every read returns nothing and every write is
 * refused, so the site builds and runs exactly as it did before.
 */
export const STORE_ENV = {
  url: ['KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL'],
  token: ['KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_TOKEN'],
} as const;

const HASH_KEY = 'soro:guides';

export interface StoredGuide {
  guide: Guide;
  /** Soro's own id for the article, so a later post updates it instead of adding a copy. */
  sourceId?: string;
  storedAt: string;
}

export interface StoreConfig {
  url: string;
  token: string;
}

export function storeConfig(env: Record<string, string | undefined> = process.env): StoreConfig | null {
  const pick = (names: readonly string[]) => names.map(n => env[n]).find(v => v && v.trim() !== '');
  const url = pick(STORE_ENV.url);
  const token = pick(STORE_ENV.token);
  if (!url || !token) return null;
  if (!/^https:\/\//i.test(url)) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

async function command(cfg: StoreConfig, args: (string | number)[], fetchImpl: typeof fetch): Promise<unknown> {
  const res = await fetchImpl(cfg.url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`storage answered HTTP ${res.status}`);
  const body = (await res.json()) as { result?: unknown; error?: string };
  if (body.error) throw new Error('storage returned an error');
  return body.result;
}

function looksLikeGuide(g: unknown): g is Guide {
  const x = g as Guide | null;
  return (
    !!x && typeof x.slug === 'string' && typeof x.title === 'string' && typeof x.metaTitle === 'string' &&
    typeof x.metaDescription === 'string' && Array.isArray(x.answerFirst) && Array.isArray(x.sections) &&
    Array.isArray(x.faq) && Array.isArray(x.related) && Array.isArray(x.images) &&
    !!x.ogImage && typeof x.ogImage.src === 'string' && Array.isArray(x.sources) &&
    typeof x.datePublished === 'string' && typeof x.dateModified === 'string'
  );
}

export interface GuideStore {
  list(): Promise<StoredGuide[]>;
  put(entry: StoredGuide): Promise<void>;
  remove(slug: string): Promise<boolean>;
}

export function createStore(cfg: StoreConfig, fetchImpl: typeof fetch = fetch): GuideStore {
  return {
    async list() {
      const flat = (await command(cfg, ['HGETALL', HASH_KEY], fetchImpl)) as unknown;
      const out: StoredGuide[] = [];
      if (Array.isArray(flat)) {
        for (let i = 1; i < flat.length; i += 2) {
          try {
            const entry = JSON.parse(String(flat[i])) as StoredGuide;
            if (looksLikeGuide(entry.guide)) out.push(entry);
          } catch {
            // a damaged entry is skipped, never rendered
          }
        }
      }
      return out;
    },
    async put(entry) {
      await command(cfg, ['HSET', HASH_KEY, entry.guide.slug, JSON.stringify(entry)], fetchImpl);
    },
    async remove(slug) {
      return Number(await command(cfg, ['HDEL', HASH_KEY, slug], fetchImpl)) > 0;
    },
  };
}

/** Stored guides for rendering. Never throws: no store, or a store that is down, means no stored guides. */
export const getStoredGuides = cache(async (): Promise<Guide[]> => {
  const cfg = storeConfig();
  if (!cfg) return [];
  try {
    return (await createStore(cfg).list()).map(e => e.guide);
  } catch {
    return [];
  }
});
