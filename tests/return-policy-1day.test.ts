import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from '../src/lib/return-policy-text';
import { faqPageJsonLd, merchantReturnPolicyJsonLd } from '../src/lib/seo';
import { FACT_RETURNS, FACT_ORDERING } from '../src/lib/product-fact-block';
import { SUMMARY_RETURNS } from '../src/lib/purchase-summary';
import { collectionFaqs } from '../src/lib/collection-faqs';
import { merchantFeedXml, RETURN_POLICY_INFO } from '../src/lib/merchant-feed';

/*
 * HS #209: the returns, cancellation and refund wording Phil approved on
 * 2026-12-14 (t3051u, FINAL-LOCKED-2026-12-14.md). The text lives in
 * src/lib/return-policy-text.ts only. These tests pin the locked wording
 * word for word, that every surface reads it, and that the earlier wording
 * is gone from src/.
 */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

test('HS #209 the locked /returns text is pinned word for word', () => {
  assert.equal(T.RETURNS_PAGE_INTRO, 'Every piece we sell is made to order for your nursery. Here is how your order works, when you can still cancel, and what we do if something arrives damaged.');
  assert.equal(T.NO_RETURNS_HEADING, 'No returns on made-to-order furniture');
  assert.equal(T.NO_RETURNS_BODY, 'Our builders make each crib, dresser, nightstand and chest in the wood, stain and style you choose. Because each piece is made just for you, we are not able to accept returns, exchanges or refunds.');
  assert.equal(T.ORDER_STEP_1, 'You place your order. Nothing is charged yet, and you can cancel at no cost.');
  assert.equal(T.ORDER_STEP_2_BEFORE_LINK + ' ' + T.ORDER_STEP_2_LINK_TEXT + ' ' + T.ORDER_STEP_2_AFTER_LINK, 'We review it with you. We confirm the details and lead time, then send a secure invoice within 48 hours. Please read our Terms of Sale before you pay.');
  assert.equal(T.ORDER_STEP_3, 'You pay your deposit. Custom orders need a 50% deposit by credit card or Affirm.');
  assert.equal(T.ORDER_STEP_4, 'You have 1 business day to cancel. You can cancel in writing until the end of the next business day after we receive your deposit. We will refund your deposit in full. Business days are Monday to Friday, Eastern Time, not counting holidays.');
  assert.equal(T.ORDER_STEP_5, 'We place your order with the builder. This happens at the end of the next business day after we receive your deposit, and your build starts. From then on, the order can no longer be canceled, and the deposit is non-refundable.');
  assert.equal(T.ORDER_STEP_6, 'We deliver your furniture. Your balance is due before we schedule delivery. Shipping is charged separately. The shipping shown at checkout is what you pay. Choose Curbside or White Glove. Only White Glove includes assembly. We ship in PA, NJ and MD. Contact us for shipping in other states.');
  assert.equal(T.REFUND_LINE_TEXT, 'Canceled orders are refunded to the original form of payment. Processing times vary by bank and Affirm. Please contact them with any questions about when your refund will appear.');
});

test('HS #209 the locked /terms, checkout, FAQ, JSON-LD, product and short texts are pinned word for word', () => {
  assert.equal(T.CANCELLATION_POLICY_TEXT, 'You can cancel at no cost before you pay your deposit. After we receive your deposit, you can cancel in writing until the end of the next business day, before we place your order with the builder, and we will refund your deposit in full. After that, the order can no longer be canceled, and the deposit is non-refundable.');
  assert.equal(T.NO_RETURNS_TERMS_TEXT + ' See Returns, Cancellations & Refunds.', 'Our cribs, dressers, nightstands and chests are built to your specifications. Because each piece is made just for you, we are not able to accept returns, exchanges or refunds. See Returns, Cancellations & Refunds.');
  assert.equal(T.FAQ_CANCEL_ANSWER_TEXT, 'Yes. You can cancel at no cost before you pay your deposit. After we receive your deposit, you have until the end of the next business day to cancel in writing, and we will refund your deposit in full. Once your order goes to the builder, it can no longer be canceled, and the deposit is non-refundable. Canceled orders are refunded to the original form of payment. Processing times vary by bank and Affirm. Because each piece is made just for you, we are not able to accept returns, exchanges or refunds. See Returns, Cancellations & Refunds for full details.');
  assert.equal(T.JSONLD_RETURN_DESCRIPTION, 'Made-to-order case goods are not eligible for return, exchange or refund. You can cancel at no cost before you pay your deposit. After we receive your deposit, you can cancel in writing until the end of the next business day for a full deposit refund. After that, the order can no longer be canceled, and the deposit is non-refundable. Custom orders require a 50% deposit.');
  assert.equal(T.PRODUCT_NOTE_TEXT, 'Each piece is made just for you, and we are not able to accept returns, exchanges or refunds. You can cancel at no cost before you pay your deposit. After we receive it, you have until the end of the next business day to cancel in writing for a full deposit refund. After that, the order can no longer be canceled, and the deposit is non-refundable.');
  assert.equal(T.SHORT_RETURN_LINE, 'Each piece is made to order, and we are not able to accept returns, exchanges or refunds. You can cancel at no cost before you pay your deposit. See Returns, Cancellations & Refunds.');
  assert.equal(T.BUILD_STARTS_TEXT, 'Your build starts once your 1-business-day cancel window ends.');
  assert.equal(T.orderGoesToBuilderText("Fisher's"), "Once your 1-business-day cancel window ends, we place your order with Fisher's, and your build starts.");
});

test('HS #209 there is no day-count constant: the window is business days, stated in words', () => {
  assert.ok(!('CANCEL_WINDOW_DAYS' in T));
  assert.ok(!('CANCEL_WINDOW_PHRASE' in T));
});

test('HS #209 product Returns line, purchase summary, collection FAQ and build-start lines carry the shared text', () => {
  assert.equal(FACT_RETURNS, T.PRODUCT_NOTE_TEXT);
  assert.equal(SUMMARY_RETURNS, T.SHORT_RETURN_LINE);
  assert.ok(FACT_ORDERING.endsWith(T.BUILD_STARTS_TEXT));
  for (const f of collectionFaqs('Newport')) {
    if (/cancel/i.test(f.question)) assert.ok(f.answer.includes(T.PRODUCT_NOTE_TEXT));
  }
});

test('HS #209 /returns, /terms, /faq, /timeline, /about-heirloom, /shipping and checkout terms read the shared constants', () => {
  const uses: Record<string, string[]> = {
    'src/app/returns/page.tsx': ['{RETURNS_PAGE_INTRO}', '{NO_RETURNS_HEADING}', '{NO_RETURNS_BODY}', '{ORDER_STEP_1}', '{ORDER_STEP_3}', '{ORDER_STEP_4}', '{ORDER_STEP_5}', '{ORDER_STEP_6}', '{REFUND_LINE_TEXT}'],
    'src/app/terms/page.tsx': ['{CANCELLATION_POLICY_TEXT}', '{NO_RETURNS_TERMS_TEXT}', '{REFUND_LINE_TEXT}'],
    'src/app/faq/page.tsx': ['{CANCELLATION_POLICY_TEXT}', '{FAQ_CANCEL_ANSWER_BODY}'],
    'src/app/timeline/page.tsx': ['{CANCEL_BEFORE_DEPOSIT_TEXT}', '{CANCEL_AFTER_DEPOSIT_TEXT}', '{CANCEL_WINDOW_NAME}'],
    'src/app/about-heirloom/page.tsx': ['PRODUCT_NOTE_TEXT', 'orderGoesToBuilderText', 'CANCEL_WINDOW_NAME'],
    'src/app/shipping/page.tsx': ['{CANCEL_WINDOW_NAME}'],
    'src/components/checkout/TermsBlock.tsx': ['CANCELLATION_POLICY_TEXT', 'NO_RETURNS_TERMS_TEXT', 'REFUND_LINE_TEXT'],
  };
  for (const [file, needles] of Object.entries(uses)) {
    const src = read(file);
    assert.ok(src.includes('@/lib/return-policy-text'), file + ' does not import the shared policy text');
    for (const n of needles) assert.ok(src.includes(n), file + ' missing ' + n);
  }
  assert.match(read('src/app/terms/page.tsx'), /Last updated: December 2026/);
  assert.match(read('src/app/returns/page.tsx'), /Last updated: December 2026/);
});

test('HS #209 the FAQ schema carries the locked cancel answer', () => {
  const json = JSON.stringify(faqPageJsonLd([{ question: 'Can I cancel after I order?', answerText: T.FAQ_CANCEL_ANSWER_TEXT }]));
  assert.ok(json.includes('until the end of the next business day to cancel in writing'));
});

test('HS #209 the schema says NotPermitted with no return window; the description is the locked text', () => {
  const policy = merchantReturnPolicyJsonLd();
  assert.equal(policy.returnPolicyCategory, 'https://schema.org/MerchantReturnNotPermitted');
  assert.ok(!('merchantReturnDays' in policy));
  assert.ok(!('refundType' in policy));
  assert.ok(!('returnFees' in policy));
  assert.equal(policy.description, T.JSONLD_RETURN_DESCRIPTION);
});

test('HS #209 feed.xml marks every item final sale with 0 return days (Meta return_policy_info)', () => {
  assert.equal(RETURN_POLICY_INFO, '{"is_final_sale":"true","return_policy_days":"0"}');
  const xml = merchantFeedXml();
  const items = xml.split('<item>').length - 1;
  const infos = xml.split('<g:return_policy_info>{&quot;is_final_sale&quot;:&quot;true&quot;,&quot;return_policy_days&quot;:&quot;0&quot;}</g:return_policy_info>').length - 1;
  assert.ok(items > 0);
  assert.equal(infos, items);
});

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx?|md)$/.test(name)) out.push(p);
  }
  return out;
}

test('HS #209 no earlier cancellation, returns or build-start wording remains under src/', () => {
  const old: RegExp[] = [
    /cannot be cancelled/i,
    /Cancelling:/,
    /build starts when/i,
    /deposit is in\b/i,
    /Other product types/i,
    /After the cancel window ends/i,
    /Rates can change with fuel costs/i,
    /estimated at checkout and verified/i,
    /48-hour cancellation/i,
    /you have 1 day to cancel/i,
    /Made-to-order case goods cannot be returned/i,
    /A minimum 50% deposit begins production/i,
    /50% deposit begins production/i,
    /50% deposit starts production/i,
  ];
  for (const f of walk(resolve(root, 'src'))) {
    const text = readFileSync(f, 'utf8').replace(/\s+/g, ' ');
    for (const re of old) assert.doesNotMatch(text, re, f + ' still has ' + re);
  }
});

test('HS #209 the policy text has no contractions and uses US spelling', () => {
  const text = read('src/lib/return-policy-text.ts');
  assert.doesNotMatch(text, /\b(can't|cannot|won't|don't|doesn't|isn't|aren't|we'll|you'll|we're|you're|it's|that's|let's|we've|you've)\b/i);
  assert.doesNotMatch(text, /cancell(ed|ing)/i);
});
