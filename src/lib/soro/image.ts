import { BRAND_SITE_URL } from '@/lib/seo';

/**
 * Real product photos only. A Soro article may name one featured image, and it
 * is used only if it is a photo from this site's own product catalogue:
 *   /data/products/<product folder>/<file>.jpg|png
 * on this site (relative, or on the brand host). Any other address (including
 * every other host) is not used and is reported. The photo must also load from
 * the live site, which is how its real size is read.
 */
const CATALOGUE_PATH = /^\/data\/products\/[^/?#]+\/[^/?#]+\.(jpe?g|png)$/i;
const AI_NAME = /(^|[^a-z])(ai|dall-?e|midjourney|stable-?diffusion|firefly|gpt|generated|genai)([^a-z]|$)/i;
const MAX_BYTES = 6_000_000;

export type ImageCheck =
  | { ok: true; path: string; width: number; height: number; alt: string }
  | { ok: false; reason: string };

/** The catalogue path for an address, or null when it is not one. */
export function cataloguePath(raw: string): string | null {
  const value = raw.trim();
  let pathname: string;
  if (value.startsWith('/') && !value.startsWith('//')) {
    pathname = value.split(/[?#]/)[0];
  } else {
    try {
      const u = new URL(value);
      if (u.protocol !== 'https:' || !/^(www\.)?heirloomcribsandmore\.com$/i.test(u.hostname)) return null;
      pathname = u.pathname;
    } catch {
      return null;
    }
  }
  return CATALOGUE_PATH.test(pathname) ? pathname : null;
}

/** Pixel size from the first bytes of a JPEG or PNG; null if neither. */
export function imageSize(buf: Uint8Array): { width: number; height: number } | null {
  const b = Buffer.from(buf);
  if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50) return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  let off = 2;
  while (off + 9 < b.length) {
    if (b[off] !== 0xff) { off++; continue; }
    const marker = b[off + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc)
      return { height: b.readUInt16BE(off + 5), width: b.readUInt16BE(off + 7) };
    off += 2 + b.readUInt16BE(off + 2);
  }
  return null;
}

/** Vet one featured image. `fetchImpl` is replaceable so tests need no network. */
export async function vetFeaturedImage(raw: string, altHint: string | undefined, fetchImpl: typeof fetch = fetch): Promise<ImageCheck> {
  const path = cataloguePath(raw);
  if (!path) return { ok: false, reason: `image "${raw.slice(0, 120)}" is not a product photo from this site (/data/products/...), so it was not used` };
  const decoded = (() => { try { return decodeURIComponent(path); } catch { return path; } })();
  if (AI_NAME.test(decoded.split('/').pop() ?? '')) return { ok: false, reason: `image "${decoded}" looks like an AI or generated image, so it was not used` };
  try {
    const res = await fetchImpl(`${BRAND_SITE_URL}${path}`, { redirect: 'error', signal: AbortSignal.timeout(8000) });
    if (!res.ok) return { ok: false, reason: `image ${decoded} was not found on the live site (HTTP ${res.status}), so it was not used` };
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length > MAX_BYTES) return { ok: false, reason: `image ${decoded} is too large, so it was not used` };
    const size = imageSize(bytes);
    if (!size || size.width < 200 || size.height < 200) return { ok: false, reason: `image ${decoded} is not a readable JPEG or PNG of a usable size, so it was not used` };
    const product = decoded.split('/')[3] ?? 'Product';
    const alt = altHint && altHint.trim().length >= 5 ? altHint.trim() : `${product.replace(/-/g, ' ')} product photo`;
    return { ok: true, path, width: size.width, height: size.height, alt };
  } catch {
    return { ok: false, reason: `image ${decoded} could not be checked right now, so it was not used` };
  }
}
