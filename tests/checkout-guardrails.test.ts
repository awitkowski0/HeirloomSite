/*
 * Checkout guardrails (Phil t3304u, HPA #666): per-line quantity caps and the
 * review hold. Run with npm test.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enforceLineQuantityCaps, lineCapFor, GuardrailError } from '../src/lib/order-guardrails';
import { GUARDRAIL_CONTACT_MESSAGE } from '../src/lib/order-guardrails-config';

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

