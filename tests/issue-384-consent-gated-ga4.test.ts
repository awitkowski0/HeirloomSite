/*
 * Pricing App #384: consent-gated GA4. Run with `npm test`.
 *
 * Static guards: no gtag in the layout or any server-rendered path, the loader
 * is gated by consent.ts and the env var, and the CSP names the Google hosts.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(ts|tsx)$/.test(name)) out.push(full);
  }
  return out;
}

test('#384 loader reads NEXT_PUBLIC_GA_MEASUREMENT_ID and no-ops without it', () => {
  const src = read('src/lib/ga4.ts');
  assert.match(src, /process\.env\.NEXT_PUBLIC_GA_MEASUREMENT_ID/);
  assert.match(src, /!GA_ID\) return/);
  assert.doesNotMatch(src, /G-[A-Z0-9]{6,}/, 'no hardcoded measurement ID');
});

test('#384 loader only runs once consent is granted, from the consent subscription', () => {
  const src = read('src/lib/ga4.ts');
  assert.match(src, /consentStatus\(\) !== 'granted'\) return/);
  assert.match(src, /subscribeConsent\(loadGa4\)/);
});

test('#384 gtag.js is only ever requested from ga4.ts, never from layout or other files', () => {
  const offenders = walk(resolve(root, 'src'))
    .filter(f => !f.endsWith(join('src', 'lib', 'ga4.ts')))
    .filter(f => /googletagmanager|gtag\/js/.test(readFileSync(f, 'utf8')))
    .map(f => f.replace(root, ''));
  assert.deepEqual(offenders, []);
  assert.doesNotMatch(read('src/app/layout.tsx'), /gtag|googletagmanager/);
});

test('#384 Google signals and ad personalisation stay off', () => {
  const src = read('src/lib/ga4.ts');
  assert.match(src, /allow_google_signals: false/);
  assert.match(src, /allow_ad_personalization_signals: false/);
  assert.match(src, /ad_storage: 'denied'/);
});

test('#384 Decline withdraws GA4 before denyConsent flips the status', () => {
  const src = read('src/components/consent/ConsentBanner.tsx');
  const withdraw = src.indexOf('withdrawGa4();');
  const deny = src.indexOf('denyConsent();');
  assert.ok(withdraw > -1 && deny > withdraw);
});

test('#384 CSP names the Google hosts in script-src, connect-src and img-src', () => {
  const src = read('next.config.ts');
  assert.match(src, /GA_SCRIPT_ORIGIN = 'https:\/\/www\.googletagmanager\.com'/);
  assert.match(src, /https:\/\/www\.google-analytics\.com/);
  assert.match(src, /https:\/\/region1\.google-analytics\.com/);
  for (const directive of ['script-src', 'connect-src', 'img-src']) {
    const line = src.split('\n').find(l => l.includes(`${directive} `) && l.includes('GA_SCRIPT_ORIGIN'));
    assert.ok(line, `${directive} must include GA_SCRIPT_ORIGIN`);
    if (directive !== 'script-src' || line) {
      assert.ok(line.includes('GA_COLLECT_ORIGINS'), `${directive} must include GA_COLLECT_ORIGINS`);
    }
  }
});

test('#384 .env.example documents the variable name with no value', () => {
  assert.match(read('.env.example'), /^NEXT_PUBLIC_GA_MEASUREMENT_ID=$/m);
});

test('#384 /privacy lists Google Analytics and the consent record is re-prompted', () => {
  assert.match(read('src/app/privacy/page.tsx'), /<strong>Google Analytics<\/strong>/);
  assert.match(read('src/lib/consent.ts'), /CONSENT_VERSION = 3;/);
});

test('#384 banner and privacy copy avoid banned words', () => {
  const copy = read('src/app/privacy/page.tsx') + read('src/components/consent/ConsentBanner.tsx');
  assert.doesNotMatch(copy, /\b(handcrafted|crafted|certified|WBE)\b/i);
  assert.doesNotMatch(read('src/lib/ga4.ts'), /vercel\.app/);
});
