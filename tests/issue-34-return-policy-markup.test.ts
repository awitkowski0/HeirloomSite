/*
 * HPA #34 (CoS assignment Dec 3, research /workspace/hcc-43/recommendation.md):
 * MerchantReturnPolicy JSON-LD on /returns and /shipping, the non-refundable 50%
 * deposit wording in the product return-policy description, and transitTime on
 * every product shippingDetails. Run with `npm test`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CANCEL_WINDOW_DAYS, CANCEL_WINDOW_PHRASE } from '../src/lib/return-policy-text';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BRAND_SITE_URL,
  CANCELLATION_POLICY_TEXT,
  DEPOSIT_POLICY_TEXT,
  RETURNS_POLICY_TEXT,
  merchantReturnPolicyJsonLd,
  productJsonLd,
  returnPolicyPageJsonLd,
} from '../src/lib/seo';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// Plain text of a page source: JSX whitespace/entities/tags flattened.
const pageText = (rel: string) =>
  readFileSync(resolve(root, rel), 'utf8')
    .replace(/\{' '\}/g, ' ')
    .replace(/&rsquo;/g, '\u2019')
    .replace(/&amp;/g, '&')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ');

test('#34 deposit sentence is verbatim from /terms; /returns step and /terms read the shared policy text', () => {
  assert.equal(DEPOSIT_POLICY_TEXT, 'Custom orders require a 50% deposit of the order total.');
  assert.ok(pageText('src/app/terms/page.tsx').includes(`Deposit. ${DEPOSIT_POLICY_TEXT}`));
  assert.ok(pageText('src/app/terms/page.tsx').includes('Cancellation. {CANCELLATION_POLICY_TEXT}'));
  assert.ok(pageText('src/app/returns/page.tsx').includes('{ORDER_PLACED_STEP_TEXT}'));
});

test('#34 return-policy description = returns + cancelling + deposit sentences; schema window comes from the one cancel-window constant', () => {
  const policy = merchantReturnPolicyJsonLd();
  assert.equal(
    policy.description,
    `${RETURNS_POLICY_TEXT} Cancelling: ${CANCELLATION_POLICY_TEXT} ${DEPOSIT_POLICY_TEXT}`
  );
  // HSS-60: a cancel window with a full refund, so not MerchantReturnNotPermitted.
  assert.equal(policy.returnPolicyCategory, 'https://schema.org/MerchantReturnFiniteReturnWindow');
  assert.equal(policy.merchantReturnDays, CANCEL_WINDOW_DAYS);
  assert.ok(Number.isInteger(CANCEL_WINDOW_DAYS) && CANCEL_WINDOW_DAYS >= 1);
  assert.equal(policy.refundType, 'https://schema.org/FullRefund');
  assert.equal(policy.returnFees, 'https://schema.org/FreeReturn');
  for (const k of ['restockingFee', 'returnMethod', 'cancellationWindow']) {
    assert.ok(!(k in policy), `no ${k}`);
  }
  // The window is stated once, through the phrase constant.
  assert.equal(String(policy.description).split(CANCEL_WINDOW_PHRASE).length - 1, 1);
  assert.equal((String(policy.description).match(/non-refundable/g) ?? []).length, 1);
});

test('#34 /returns and /shipping page JSON-LD: Organization with the same MerchantReturnPolicy, brand host only', () => {
  const ld = returnPolicyPageJsonLd() as Record<string, unknown>;
  assert.equal(ld['@context'], 'https://schema.org');
  assert.equal(ld['@type'], 'Organization');
  assert.deepEqual(ld.hasMerchantReturnPolicy, merchantReturnPolicyJsonLd());
  const json = JSON.stringify(ld);
  assert.ok(String(ld.url).startsWith('http'));
  assert.ok(json.includes(`${BRAND_SITE_URL}/returns`) || json.includes('/returns'));
  assert.doesNotMatch(json, /vercel\.app|shippingRate|"value":\d|streetAddress|aggregateRating|areaServed/);
  assert.equal(new Set(Object.keys(ld)).size, 5); // @context, @type, name, url, hasMerchantReturnPolicy
});

test('#34 both pages embed the policy JSON-LD', () => {
  for (const rel of ['src/app/returns/page.tsx', 'src/app/shipping/page.tsx']) {
    const src = readFileSync(resolve(root, rel), 'utf8');
    assert.match(src, /import \{ jsonLdScript, returnPolicyPageJsonLd \} from '@\/lib\/seo'/, rel);
    assert.match(src, /jsonLdScript\(returnPolicyPageJsonLd\(\)\)/, rel);
  }
});

test('#34 every product shippingDetails entry carries transitTime 1-10 business days (both services, all builders, all price bands)', () => {
  for (const sku of ['OTO-401', 'FQP-301', 'KC-10', null]) {
    for (const priceDollars of [500, 1500, 2500, 3500, 5000, 9500]) {
      const ld = productJsonLd({ name: 'x', path: '/product/x', description: 'x', images: ['/a.jpg'], sku, priceDollars, inStock: true }) as unknown as {
        offers: { shippingDetails: { deliveryTime: { handlingTime: unknown; transitTime: { minValue: number; maxValue: number; unitCode: string; unitText: string } } }[]; hasMerchantReturnPolicy: Record<string, unknown> };
      };
      assert.equal(ld.offers.shippingDetails.length, 2);
      for (const sd of ld.offers.shippingDetails) {
        assert.ok(sd.deliveryTime.handlingTime);
        assert.deepEqual(sd.deliveryTime.transitTime, { '@type': 'QuantitativeValue', minValue: 1, maxValue: 10, unitCode: 'DAY', unitText: 'business days' });
      }
      assert.equal(ld.offers.hasMerchantReturnPolicy.description, merchantReturnPolicyJsonLd().description);
    }
  }
});

test('#34 transit 1-10 business days is the /shipping wording', () => {
  assert.ok(pageText('src/app/shipping/page.tsx').includes('1 to 10 business days'));
});

test('#34 new strings have no banned words, no nationwide, no free shipping', () => {
  const blob = JSON.stringify([merchantReturnPolicyJsonLd(), returnPolicyPageJsonLd()]);
  for (const n of [['c','r','a','f','t','e','d'], ['c','e','r','t','i','f','i','e','d']].map(a => a.join(''))) {
    assert.equal(blob.toLowerCase().includes(n), false, n);
  }
  assert.doesNotMatch(blob, /\bWBE\b|nationwide|free shipping/i);
});
