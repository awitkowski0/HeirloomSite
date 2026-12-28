/*
 * Checkout guardrails (Phil t3304u, HPA #666): per-line quantity caps and the
 * review hold. Run with npm test.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enforceLineQuantityCaps, lineCapFor, reviewHoldFor, GuardrailError } from '../src/lib/order-guardrails';
import { GUARDRAIL_CONTACT_MESSAGE } from '../src/lib/order-guardrails-config';
import robots from '../src/app/robots';
import { checkVelocity, recordOrder, normalizeEmail, normalizeAddress, resetVelocityForTests } from '../src/lib/order-velocity';

const crib = { productName: 'Addison Crib', wood: 'Natural', stainName: 'Natural' };
const dresser = { productName: 'Addison 6 Drawer Dresser', wood: 'Default Title', stainName: 'Default' };
const rail = { productName: 'Addison Full Bed Rail Kit', wood: 'Default Title', stainName: 'Default' };

test('caps: crib 2, case piece 2, add-on or rail kit 4', () => {
  assert.equal(lineCapFor(crib.productName, crib.wood), 2);
  assert.equal(lineCapFor(dresser.productName, dresser.wood), 2);
  assert.equal(lineCapFor(rail.productName, rail.wood), 4);
  assert.equal(lineCapFor('Crib Mattress', 'Default Title'), 4);
});

test('caps: at the cap passes, over the cap returns the contact-us message', () => {
  enforceLineQuantityCaps([{ ...crib, quantity: 2 }, { ...dresser, quantity: 2 }, { ...rail, quantity: 4 }]);
  for (const line of [{ ...crib, quantity: 3 }, { ...dresser, quantity: 3 }, { ...rail, quantity: 5 }]) {
    assert.throws(() => enforceLineQuantityCaps([line]), (e: unknown) => {
      assert.ok(e instanceof GuardrailError);
      assert.equal((e as Error).message, GUARDRAIL_CONTACT_MESSAGE);
      return true;
    });
  }
});

test('caps: the same product on separate lines is added together', () => {
  assert.throws(() => enforceLineQuantityCaps([{ ...crib, quantity: 1 }, { ...crib, quantity: 2 }]), GuardrailError);
});

test('contact-us message has no contractions and no blunt "cannot"', () => {
  assert.doesNotMatch(GUARDRAIL_CONTACT_MESSAGE, /\b\w+'(s|t|re|ll|ve|d)\b|cannot|can not/i);
  assert.match(GUARDRAIL_CONTACT_MESSAGE, /contact us/);
});

test('review hold: total above $6,000 or more than 6 lines', () => {
  const lines = (n: number) => Array.from({ length: n }, () => ({})) as never[];
  assert.equal(reviewHoldFor({ totalCents: 600000, lines: lines(6) }).hold, false);
  assert.equal(reviewHoldFor({ totalCents: 600001, lines: lines(1) }).hold, true);
  assert.equal(reviewHoldFor({ totalCents: 100000, lines: lines(7) }).hold, true);
});

test('robots: checkout open to every agent, search and api stay disallowed', () => {
  const r = robots();
  const rules = Array.isArray(r.rules) ? r.rules : [r.rules];
  for (const rule of rules) {
    const dis = ([] as string[]).concat(rule.disallow ?? []);
    assert.ok(!dis.some(d => d.startsWith('/checkout')), String(rule.userAgent) + ' disallows checkout');
    assert.ok(dis.includes('/search') && dis.includes('/api/'));
  }
  const star = rules.find(rule => rule.userAgent === '*');
  assert.ok(star, 'wildcard group');
});

test('velocity: a third order in 24 hours from the same email or address is blocked', () => {
  resetVelocityForTests();
  const t0 = Date.UTC(2026, 11, 21, 12);
  const email = 'email:' + normalizeEmail(' Parent@Example.com ');
  const addr = 'address:' + normalizeAddress(['12 Main St.', 'Lancaster', 'PA', '17601']);
  assert.equal(addr, 'address:12 main st lancaster pa 17601');
  checkVelocity([email, addr], t0); recordOrder([email, addr], t0);
  checkVelocity([email, addr], t0 + 1000); recordOrder([email, addr], t0 + 1000);
  assert.throws(() => checkVelocity([email, 'address:other'], t0 + 2000), (e: unknown) => {
    assert.equal((e as Error).message, GUARDRAIL_CONTACT_MESSAGE); return true;
  });
  assert.throws(() => checkVelocity(['email:other', addr], t0 + 2000), GuardrailError);
  checkVelocity(['email:other', 'address:other'], t0 + 2000);
  // After 24 hours the earlier orders no longer count.
  checkVelocity([email, addr], t0 + 24 * 60 * 60 * 1000 + 1);
});
