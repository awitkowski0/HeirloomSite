import 'server-only';

import { GUARDRAIL_CONTACT_MESSAGE, VELOCITY_LIMIT } from './order-guardrails-config';
import { GuardrailError } from './order-guardrails';

/**
 * Velocity limit (Phil t3304u): at most 2 orders in 24 hours per email or
 * shipping address. Card fingerprint is not available: checkout takes no card
 * (the 50% deposit is invoiced after review), so no fingerprint exists here.
 *
 * The record is held in this server instance's memory. Serverless instances do
 * not share memory and may restart, so this limits repeats that reach the same
 * warm instance only. A shared store would need new infrastructure or env.
 */
const WINDOW_MS = VELOCITY_LIMIT.windowHours * 60 * 60 * 1000;
const seen = new Map<string, number[]>();

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeAddress(parts: Array<string | null | undefined>): string {
  return parts
    .map(p => (p ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim())
    .filter(Boolean)
    .join(' ');
}

function recent(key: string, now: number): number[] {
  const list = (seen.get(key) ?? []).filter(t => now - t < WINDOW_MS);
  if (list.length === 0) seen.delete(key);
  else seen.set(key, list);
  return list;
}

/** Throws GuardrailError when this email or address already has 2 orders in 24 hours. */
export function checkVelocity(keys: string[], now = Date.now()): void {
  for (const key of keys) {
    if (key && recent(key, now).length >= VELOCITY_LIMIT.maxOrders) {
      throw new GuardrailError(GUARDRAIL_CONTACT_MESSAGE);
    }
  }
}

/** Records a placed order against each key. */
export function recordOrder(keys: string[], now = Date.now()): void {
  for (const key of keys) {
    if (!key) continue;
    const list = recent(key, now);
    list.push(now);
    seen.set(key, list);
  }
}

export function resetVelocityForTests(): void {
  seen.clear();
}
