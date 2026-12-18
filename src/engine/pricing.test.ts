import { describe, expect, it } from "vitest";
import type { Model } from "@/domain/model";
import { CACHE_HIT_RATE, LIST_PRICE, monthlyCost, type LineVolume } from "./pricing";

/**
 * Fictional fixture models with round prices, so these tests check the math and
 * keep passing when real catalogue prices change.
 */
const FIXTURE_MODEL: Model = {
  id: "fixture/big",
  provider: "anthropic",
  name: "Fixture Big",
  sizeClass: "flagship",
  inputPerM: 2,
  outputPerM: 8,
  cache: {
    readPerM: 0.2,
    writePerM: 2.5,
    minCacheableTokens: 1000,
    sourceUrl: "https://example.com/cache",
  },
  batch: { discount: 0.5, stacksWithCache: true, sourceUrl: "https://example.com/batch" },
  sourceUrl: "https://example.com/pricing",
  checkedOn: "2026-01-01",
};

const NO_DISCOUNTS: Model = { ...FIXTURE_MODEL, id: "fixture/plain", cache: null, batch: null };

const LINE: LineVolume = {
  requestsPerMonth: 1_000,
  avgInputTokens: 1_000,
  avgOutputTokens: 500,
  cachedPrefixShare: 0,
};

describe("monthlyCost", () => {
  it("prices input and output at list price", () => {
    // 1M input tokens at $2/M + 0.5M output tokens at $8/M = $2 + $4
    expect(monthlyCost(LINE, FIXTURE_MODEL)).toBeCloseTo(6, 10);
  });

  it("is zero when there are no requests", () => {
    expect(monthlyCost({ ...LINE, requestsPerMonth: 0 }, FIXTURE_MODEL)).toBe(0);
  });

  it("scales linearly with request volume", () => {
    const one = monthlyCost(LINE, FIXTURE_MODEL);
    const ten = monthlyCost({ ...LINE, requestsPerMonth: 10_000 }, FIXTURE_MODEL);
    expect(ten).toBeCloseTo(one * 10, 10);
  });

  it("applies cache read/write pricing to the repeated prefix only", () => {
    const line = { ...LINE, avgInputTokens: 4_000, cachedPrefixShare: 0.5 };
    const prefixPerM = CACHE_HIT_RATE * 0.2 + (1 - CACHE_HIT_RATE) * 2.5;
    // per request: 2000 prefix tokens at blended cache price, 2000 at $2/M, 500 out at $8/M
    const perRequest = (2_000 * prefixPerM + 2_000 * 2 + 500 * 8) / 1_000_000;
    const cost = monthlyCost(line, FIXTURE_MODEL, { applyCaching: true, batchShare: 0 });
    expect(cost).toBeCloseTo(perRequest * 1_000, 10);
    expect(cost).toBeLessThan(monthlyCost(line, FIXTURE_MODEL));
  });

  it("does not cache prefixes shorter than the provider minimum", () => {
    const line = { ...LINE, avgInputTokens: 1_000, cachedPrefixShare: 0.5 }; // 500-token prefix
    const withCaching = monthlyCost(line, FIXTURE_MODEL, { applyCaching: true, batchShare: 0 });
    expect(withCaching).toBe(monthlyCost(line, FIXTURE_MODEL));
  });

  it("discounts only the batched share of requests", () => {
    const half = monthlyCost(LINE, FIXTURE_MODEL, { applyCaching: false, batchShare: 0.5 });
    // half the traffic at full price, half at 50% off => 75% of list
    expect(half).toBeCloseTo(6 * 0.75, 10);
  });

  it("ignores caching and batch options for models that offer neither", () => {
    const line = { ...LINE, avgInputTokens: 4_000, cachedPrefixShare: 0.9 };
    expect(monthlyCost(line, NO_DISCOUNTS, { applyCaching: true, batchShare: 1 })).toBe(
      monthlyCost(line, NO_DISCOUNTS, LIST_PRICE),
    );
  });

  it("drops the cache discount on batched requests when the two do not stack", () => {
    const nonStacking: Model = {
      ...FIXTURE_MODEL,
      batch: { ...FIXTURE_MODEL.batch!, stacksWithCache: false },
    };
    const line = { ...LINE, avgInputTokens: 4_000, cachedPrefixShare: 0.5 };
    const allBatched = { applyCaching: true, batchShare: 1 };
    expect(monthlyCost(line, nonStacking, allBatched)).toBeCloseTo(
      monthlyCost(line, FIXTURE_MODEL, { applyCaching: false, batchShare: 1 }),
      10,
    );
    expect(monthlyCost(line, FIXTURE_MODEL, allBatched)).toBeLessThan(
      monthlyCost(line, nonStacking, allBatched),
    );
  });
});
