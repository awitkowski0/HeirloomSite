import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CANCEL_WINDOW_DAYS,
  CANCEL_WINDOW_PHRASE,
  CANCELLATION_POLICY_TEXT,
  ORDER_PLACED_STEP_TEXT,
  RETURNS_POLICY_TEXT,
  RETURN_AND_CANCEL_POLICY_TEXT,
  RETURN_AND_CANCEL_POLICY_LOWER,
} from '../src/lib/return-policy-text';
import { faqPageJsonLd, merchantReturnPolicyJsonLd } from '../src/lib/seo';
import { FACT_RETURNS } from '../src/lib/product-fact-block';
import { SUMMARY_RETURNS } from '../src/lib/purchase-summary';
import { collectionFaqs } from '../src/lib/collection-faqs';

/*
 * HSS-60 (Phil t3014u): returns and cancel policy aligned to the cancel window.
 * The wording lives in src/lib/return-policy-text.ts only. The window phrase
 * ("1 day", "24 hours", "1 business day") is CANCEL_WINDOW_PHRASE: one edit
 * there changes every page and schema value, and these tests follow it. They
 * pin Phil's text and that every surface reads it, and that the pre-window
 * wording is gone from src/.
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

test('HSS-60 the policy text is exactly Phil\'s text, with the window from the one phrase constant', () => {
  assert.equal(
    RETURN_AND_CANCEL_POLICY_TEXT,
    'Made-to-order case goods cannot be returned, exchanged or refunded. Cancelling: You can cancel at no cost at any point before your deposit is paid. After your deposit is received, you have ' +
      CANCEL_WINDOW_PHRASE +
      ' to cancel, in writing, before we place your order with the builder, and your deposit is refunded in full. After that, the order cannot be cancelled and the deposit is non-refundable.'
  );
  assert.equal(RETURNS_POLICY_TEXT + ' Cancelling: ' + CANCELLATION_POLICY_TEXT, RETURN_AND_CANCEL_POLICY_TEXT);
  assert.ok(ORDER_PLACED_STEP_TEXT.includes('you have ' + CANCEL_WINDOW_PHRASE + ' to cancel'));
  assert.ok(Number.isInteger(CANCEL_WINDOW_DAYS) && CANCEL_WINDOW_DAYS >= 1);
});

test('HSS-60 product Returns line, purchase summary, collection FAQ and JSON-LD all carry the shared text', () => {
  assert.equal(FACT_RETURNS, RETURN_AND_CANCEL_POLICY_LOWER);
  assert.equal(SUMMARY_RETURNS, RETURN_AND_CANCEL_POLICY_LOWER);
  assert.equal(RETURN_AND_CANCEL_POLICY_LOWER.slice(1), RETURN_AND_CANCEL_POLICY_TEXT.slice(1));
  for (const f of collectionFaqs('Newport')) {
    if (/cancel/i.test(f.question)) assert.ok(f.answer.includes(RETURN_AND_CANCEL_POLICY_TEXT));
  }
  const policy = merchantReturnPolicyJsonLd();
  assert.ok(String(policy.description).startsWith(RETURN_AND_CANCEL_POLICY_TEXT));
});

test('HSS-60 /returns, /terms, /faq, /timeline, /about-heirloom and checkout terms read the shared constants', () => {
  const uses: Record<string, string[]> = {
    'src/app/returns/page.tsx': ['{RETURNS_POLICY_TEXT}', '{ORDER_PLACED_STEP_TEXT}', '{CANCELLATION_POLICY_TEXT}'],
    'src/app/terms/page.tsx': ['{CANCELLATION_POLICY_TEXT}'],
    'src/app/faq/page.tsx': ['{CANCELLATION_POLICY_TEXT}', '{RETURN_AND_CANCEL_POLICY_TEXT}'],
    'src/app/timeline/page.tsx': ['{CANCEL_BEFORE_DEPOSIT_TEXT}', '{CANCEL_AFTER_DEPOSIT_TEXT}'],
    'src/app/about-heirloom/page.tsx': ['RETURN_AND_CANCEL_POLICY_TEXT'],
    'src/components/checkout/TermsBlock.tsx': ['CANCELLATION_POLICY_TEXT'],
  };
  for (const [file, needles] of Object.entries(uses)) {
    const src = read(file);
    assert.ok(src.includes("@/lib/return-policy-text"), file + ' does not import the shared policy text');
    for (const n of needles) assert.ok(src.includes(n), file + ' missing ' + n);
  }
});

test('HSS-60 the FAQ schema carries the cancel-window answer', () => {
  const json = JSON.stringify(
    faqPageJsonLd([{ question: 'Can I cancel after I order?', answerText: RETURN_AND_CANCEL_POLICY_TEXT }])
  );
  assert.ok(json.includes(CANCEL_WINDOW_PHRASE + ' to cancel'));
});

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|md)$/.test(name)) out.push(p);
  }
  return out;
}

test('HSS-60 no pre-window cancellation wording remains under src/', () => {
  const old: RegExp[] = [
    /After the deposit is received, the order cannot be cancelled/i,
    /after the deposit is received, the order goes to the builder/i,
    /Once the deposit is received,? (the order|we place)/i,
    /order goes to the builder and cannot be cancelled/i,
    /it can't be cancelled, the deposit is non-refundable/i,
    /48-hour cancellation/i,
    /Just tell us in writing\. After the deposit/i,
  ];
  for (const f of walk(resolve(root, 'src'))) {
    const text = readFileSync(f, 'utf8').replace(/\s+/g, ' ');
    for (const re of old) assert.doesNotMatch(text, re, f + ' still has ' + re);
  }
});

test('HSS-60 the schema says NotPermitted with no return window; the description carries the window phrase', () => {
  const policy = merchantReturnPolicyJsonLd();
  assert.equal(policy.returnPolicyCategory, 'https://schema.org/MerchantReturnNotPermitted');
  assert.ok(!('merchantReturnDays' in policy));
  assert.ok(!('refundType' in policy));
  assert.ok(!('returnFees' in policy));
  assert.ok(String(policy.description).includes('you have ' + CANCEL_WINDOW_PHRASE + ' to cancel, in writing'));
});

test('HSS-60 the window phrase is typed once: no surface under src/ hard-codes it', () => {
  const files = walk(resolve(root, 'src')).filter(f => !f.endsWith('return-policy-text.ts'));
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    assert.doesNotMatch(text, /\b(1[ -]day|24[ -]hours?|1 business day)\b.{0,40}\b(cancel|window)/i, f + ' hard-codes the cancel window');
  }
});
