import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { MemoryStore } = await import("./store");
const { checkRateLimit, reserveSpend, settleSpend } = await import("./limits");

const NOON = Date.UTC(2026, 11, 18, 12, 0, 0);

describe("checkRateLimit", () => {
  it("allows 5 requests a minute per IP and blocks the 6th with a retry time", async () => {
    const store = new MemoryStore(() => NOON);
    for (let i = 0; i < 5; i++) {
      expect(await checkRateLimit(store, "intake", "1.2.3.4", NOON)).toEqual({ ok: true });
    }
    expect(await checkRateLimit(store, "intake", "1.2.3.4", NOON)).toEqual({ ok: false, retryAfterSeconds: 60 });
    // Another IP is unaffected.
    expect(await checkRateLimit(store, "intake", "5.6.7.8", NOON)).toEqual({ ok: true });
  });

  it("enforces the daily limit across minutes", async () => {
    let now = NOON;
    const store = new MemoryStore(() => now);
    for (let i = 0; i < 20; i++) {
      now = NOON + i * 61_000; // one request a minute stays under the minute limit
      expect((await checkRateLimit(store, "intake", "ip", now)).ok).toBe(true);
    }
    now += 61_000;
    expect((await checkRateLimit(store, "intake", "ip", now)).ok).toBe(false);
  });
});

describe("daily spend cap", () => {
  it("refuses a reservation that would exceed the cap and rolls it back", async () => {
    const store = new MemoryStore(() => NOON);
    expect(await reserveSpend(store, "intake", 3, 4, NOON)).not.toBeNull();
    expect(await reserveSpend(store, "intake", 1.5, 4, NOON)).toBeNull();
    // The refused 1.5 was rolled back, so 1.0 still fits exactly.
    expect(await reserveSpend(store, "intake", 1, 4, NOON)).not.toBeNull();
  });

  it("settles the reservation to the real cost, freeing the difference", async () => {
    const store = new MemoryStore(() => NOON);
    const r = await reserveSpend(store, "intake", 3.9, 4, NOON);
    expect(await reserveSpend(store, "intake", 0.5, 4, NOON)).toBeNull();
    await settleSpend(store, r!, 0.1);
    expect(await reserveSpend(store, "intake", 0.5, 4, NOON)).not.toBeNull();
  });

  it("starts a fresh budget on the next UTC day", async () => {
    const store = new MemoryStore(() => NOON);
    await reserveSpend(store, "intake", 4, 4, NOON);
    const tomorrow = NOON + 86_400_000;
    expect(await reserveSpend(store, "intake", 1, 4, tomorrow)).not.toBeNull();
  });
});
