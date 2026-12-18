import type { CounterStore } from "./store";

/**
 * Abuse protection for the LLM endpoint. Choices (documented in ARCHITECTURE.md):
 * - Per IP: 5 requests a minute (a person retrying) and 20 a day (nobody needs more
 *   to describe their workload; a script does).
 * - Whole site: a hard daily dollar cap on LLM spend, kept under the brief's $5.
 *   Each call reserves its worst-case cost BEFORE running and settles to the real
 *   cost after, so concurrent requests can't overshoot the cap.
 */

export interface RateLimit {
  name: string;
  windowSeconds: number;
  max: number;
}

export const RATE_LIMITS: readonly RateLimit[] = [
  { name: "minute", windowSeconds: 60, max: 5 },
  { name: "day", windowSeconds: 86_400, max: 20 },
];

/** Saving a report is cheap and people re-run the estimate, so this is looser. */
export const REPORT_LIMITS: readonly RateLimit[] = [
  { name: "minute", windowSeconds: 60, max: 10 },
  { name: "day", windowSeconds: 86_400, max: 60 },
];

/** Each lead can send an email, so this is the tightest per IP. */
export const LEAD_LIMITS: readonly RateLimit[] = [
  { name: "minute", windowSeconds: 60, max: 3 },
  { name: "day", windowSeconds: 86_400, max: 10 },
];

/**
 * Per recipient address, so nobody can use the form to flood someone else's inbox
 * from many IPs. Keyed by a hash of the address, never the address itself.
 */
export const EMAIL_RECIPIENT_LIMITS: readonly RateLimit[] = [
  { name: "day", windowSeconds: 86_400, max: 3 },
];

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSeconds: number };

export async function checkRateLimit(
  store: CounterStore,
  scope: string,
  ip: string,
  now: number = Date.now(),
  limits: readonly RateLimit[] = RATE_LIMITS,
): Promise<RateLimitResult> {
  for (const limit of limits) {
    const windowMs = limit.windowSeconds * 1000;
    const bucket = Math.floor(now / windowMs);
    const count = await store.incr(`rl:${scope}:${limit.name}:${ip}:${bucket}`, limit.windowSeconds * 2);
    if (count > limit.max) {
      const retryAfterSeconds = Math.ceil(((bucket + 1) * windowMs - now) / 1000);
      return { ok: false, retryAfterSeconds };
    }
  }
  return { ok: true };
}

function spendKey(scope: string, now: number): string {
  return `spend:${scope}:${new Date(now).toISOString().slice(0, 10)}`; // UTC day
}

const TWO_DAYS = 172_800;

export interface SpendReservation {
  key: string;
  amount: number;
}

/**
 * Reserve `amount` USD of today's budget. Returns null if that would take the day
 * over `capUsd` (the reservation is rolled back).
 */
export async function reserveSpend(
  store: CounterStore,
  scope: string,
  amount: number,
  capUsd: number,
  now: number = Date.now(),
): Promise<SpendReservation | null> {
  const key = spendKey(scope, now);
  const total = await store.incrByFloat(key, amount, TWO_DAYS);
  if (total > capUsd) {
    await store.incrByFloat(key, -amount, TWO_DAYS);
    return null;
  }
  return { key, amount };
}

/** Replace the reserved worst case with what the call actually cost. */
export async function settleSpend(
  store: CounterStore,
  reservation: SpendReservation,
  actualUsd: number,
): Promise<void> {
  await store.incrByFloat(reservation.key, actualUsd - reservation.amount, TWO_DAYS);
}
