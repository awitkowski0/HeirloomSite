import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * The shared secret Soro sends with every post. Read from the environment by
 * NAME only; the value is never logged, returned or written anywhere.
 */
export const SECRET_ENV = 'SORO_WEBHOOK_SECRET';

export type AuthResult = 'ok' | 'unconfigured' | 'denied';

/**
 * The key Soro sends: `X-Soro-Key: <key>` or `Authorization: Bearer <key>`.
 * These are the two forms Soro's own published WordPress connector accepts
 * (plugins.svn.wordpress.org/soro-seo); its Next.js/webhook screen is not
 * public, so confirm there that it uses one of them.
 */
export function extractKey(headers: Headers): string | null {
  const direct = headers.get('x-soro-key');
  if (direct) return direct.trim();
  const auth = headers.get('authorization');
  if (auth && /^Bearer\s+/i.test(auth)) return auth.replace(/^Bearer\s+/i, '').trim();
  return null;
}

const digest = (value: string) => createHash('sha256').update(value, 'utf8').digest();

/** Constant-time compare of two secrets of any length (both are hashed first). */
export function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(digest(a), digest(b));
}

/**
 * 'unconfigured' when the secret env var is unset or empty: the route then
 * refuses everything, so a missing secret can never mean "open".
 */
export function authorize(headers: Headers, secret: string | undefined = process.env[SECRET_ENV]): AuthResult {
  if (!secret || secret.trim() === '') return 'unconfigured';
  const key = extractKey(headers);
  if (!key) return 'denied';
  return safeEqual(key, secret) ? 'ok' : 'denied';
}
