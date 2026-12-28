/*
 * Turnstile server verification (Phil t3304u, Instinct S3). Run with npm test.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verifyTurnstile, TurnstileError } from '../src/lib/turnstile';
import { TURNSTILE_ACTIONS } from '../src/lib/turnstile-action';
import { SITE_URL } from '../src/lib/seo';

const env = process.env as Record<string, string | undefined>;

async function withEnv(vars: Record<string, string | undefined>, fn: () => Promise<void>) {
  const saved: Record<string, string | undefined> = {};
  for (const k of Object.keys(vars)) { saved[k] = env[k]; if (vars[k] === undefined) delete env[k]; else env[k] = vars[k]; }
  try { await fn(); } finally { for (const k of Object.keys(saved)) { if (saved[k] === undefined) delete env[k]; else env[k] = saved[k]; } }
}

test('production without TURNSTILE_SECRET_KEY skips the check, logs a warning and accepts the order', async () => {
  const realWarn = console.warn;
  const warnings: string[] = [];
  console.warn = (...a: unknown[]) => { warnings.push(a.map(String).join(' ')); };
  try {
    await withEnv({ TURNSTILE_SECRET_KEY: undefined, NODE_ENV: 'production', VERCEL_ENV: 'production' }, async () => {
      await verifyTurnstile(undefined, null, TURNSTILE_ACTIONS.checkout);
      await verifyTurnstile('any-token', null, TURNSTILE_ACTIONS.checkout);
    });
  } finally { console.warn = realWarn; }
  assert.ok(warnings.some(w => w.includes('TURNSTILE_SECRET_KEY is not set') && w.includes('skipping the server check')));
});

test('with a secret, a missing token is rejected before any siteverify call', async () => {
  await withEnv({ TURNSTILE_SECRET_KEY: 'test-secret', NODE_ENV: 'production' }, async () => {
    await assert.rejects(() => verifyTurnstile('', null, TURNSTILE_ACTIONS.checkout), TurnstileError);
    await assert.rejects(() => verifyTurnstile(undefined, null, TURNSTILE_ACTIONS.checkout), TurnstileError);
  });
});

test('with a secret, a token Cloudflare rejects is rejected', async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async () => new Response(JSON.stringify({ success: false, 'error-codes': ['invalid-input-response'] }), { status: 200 })) as typeof fetch;
  try {
    await withEnv({ TURNSTILE_SECRET_KEY: 'test-secret', NODE_ENV: 'production' }, async () => {
      await assert.rejects(() => verifyTurnstile('bad-token', null, TURNSTILE_ACTIONS.checkout), TurnstileError);
    });
  } finally { globalThis.fetch = realFetch; }
});

test('with a secret, a valid token for the checkout action and brand host passes', async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async () => new Response(JSON.stringify({ success: true, action: TURNSTILE_ACTIONS.checkout, hostname: new URL(SITE_URL).hostname }), { status: 200 })) as typeof fetch;
  try {
    await withEnv({ TURNSTILE_SECRET_KEY: 'test-secret', NODE_ENV: 'production' }, async () => {
      await verifyTurnstile('good-token', null, TURNSTILE_ACTIONS.checkout);
    });
  } finally { globalThis.fetch = realFetch; }
});
