import { describe, expect, it } from "vitest";
import { MODELS } from "@/data/models";
import { tierOf as realTierOf } from "@/data/tiers";
import type { Model } from "@/domain/model";
import { meetsRequirement, type Tier } from "@/domain/tier";
import { QUALITY_REQUIREMENTS, TASK_TYPES, type WorkloadLine } from "@/domain/workload";
import {
  COMMIT_DISCOUNT,
  ROUTING_SHARE,
  optimizeLine,
  optimizeWorkload,
  type EngineContext,
  type LineResult,
} from "./optimize";
import { LIST_PRICE, monthlyCost } from "./pricing";

// ── Fixtures: fictional models with round prices ───────────────────────────
const URL = "https://example.com";
const BATCH = { discount: 0.5, stacksWithCache: true, sourceUrl: URL };

function model(id: string, provider: Model["provider"], input: number, output: number, extra: Partial<Model> = {}): Model {
  return {
    id, provider, name: id, sizeClass: "mid", inputPerM: input, outputPerM: output,
    cache: null, batch: null, sourceUrl: URL, checkedOn: "2026-01-01", ...extra,
  };
}

const BIG = model("big", "anthropic", 10, 30, {
  cache: { readPerM: 1, writePerM: 12.5, minCacheableTokens: 0, sourceUrl: URL },
  batch: BATCH,
});
const SMALL_SAME_PROVIDER = model("small", "anthropic", 1, 3, {
  cache: { readPerM: 0.1, writePerM: 1.25, minCacheableTokens: 0, sourceUrl: URL },
  batch: BATCH,
});
const MID_NO_DISCOUNTS = model("mid", "google", 3, 9);
const CACHE_STAR = model("cache-star", "openai", 4, 12, {
  cache: { readPerM: 0.04, writePerM: 4, minCacheableTokens: 0, sourceUrl: URL },
});

function ctx(models: Model[], tiers: Record<string, Tier>): EngineContext {
  return { models, tierOf: (id) => tiers[id] ?? "none" };
}

function line(patch: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "l1", modelId: "big", requestsPerMonth: 100_000, avgInputTokens: 1_000,
    avgOutputTokens: 100, taskType: "chat", quality: "good-enough",
    cachedPrefixShare: 0, batchableShare: 0, alreadyCaching: false, alreadyBatching: false,
    ...patch,
  };
}

const step = (r: LineResult, lever: string) => r.steps.find((s) => s.lever === lever)!;
const mainModel = (r: LineResult) => r.allocation[0].model.id;

// ── Tests ──────────────────────────────────────────────────────────────────
describe("optimizeLine", () => {
  it("does not double-count: lever savings add up exactly to current minus optimised", () => {
    const c = ctx([BIG, SMALL_SAME_PROVIDER], { big: "T1", small: "T3" });
    const r = optimizeLine(
      line({ quality: "frontier", cachedPrefixShare: 0.6, batchableShare: 0.4 }),
      c,
    );
    // Every lever fires in this scenario.
    expect(r.steps.filter((s) => s.applied).map((s) => s.lever)).toEqual([
      "routing", "caching", "batch", "commit",
    ]);
    const sum = r.steps.reduce((s, x) => s + x.savings, 0);
    expect(sum).toBeCloseTo(r.currentCost - r.optimisedCost, 9);
    // And each lever starts where the previous one stopped.
    for (let i = 1; i < r.steps.length; i++) {
      expect(r.steps[i].costBefore).toBe(r.steps[i - 1].costAfter);
    }
  });

  it("does not count caching savings on a model it recommends replacing", () => {
    // BIG has caching, MID has none. Moving to MID is cheaper even after BIG's caching.
    const c = ctx([BIG, MID_NO_DISCOUNTS], { big: "T1", mid: "T2" });
    const r = optimizeLine(line({ cachedPrefixShare: 0.5 }), c);
    expect(mainModel(r)).toBe("mid");
    expect(step(r, "caching").savings).toBe(0);
  });

  it("never moves a 'must stay frontier' line to a lower tier", () => {
    const c = ctx([BIG, MID_NO_DISCOUNTS], { big: "T1", mid: "T2" });
    const r = optimizeLine(line({ quality: "frontier" }), c);
    expect(mainModel(r)).toBe("big");
    expect(step(r, "downgrade").applied).toBe(false);
  });

  it("routes the assumed easy share to the same provider's small model when keeping the current model", () => {
    const c = ctx([BIG, SMALL_SAME_PROVIDER], { big: "T1", small: "T3" });
    const l = line({ quality: "frontier" });
    const r = optimizeLine(l, c);
    const share = ROUTING_SHARE.chat;
    expect(r.allocation.map((a) => [a.model.id, a.share])).toEqual([
      ["big", 1 - share],
      ["small", share],
    ]);
    const expected = share * (monthlyCost(l, BIG) - monthlyCost(l, SMALL_SAME_PROVIDER));
    expect(step(r, "routing").savings).toBeCloseTo(expected, 9);
  });

  it("does not route on top of a downgrade", () => {
    const c = ctx([BIG, SMALL_SAME_PROVIDER, MID_NO_DISCOUNTS], { big: "T1", small: "T3", mid: "T2" });
    const r = optimizeLine(line({ quality: "good-enough" }), c);
    expect(mainModel(r)).toBe("mid");
    expect(r.allocation).toHaveLength(1);
    expect(step(r, "routing").applied).toBe(false);
  });

  it("applies Meterline's commit discount to the cost left after batch", () => {
    const c = ctx([BIG], { big: "T1" });
    const r = optimizeLine(line({ batchableShare: 0.5 }), c);
    const afterBatch = step(r, "batch").costAfter;
    expect(step(r, "commit").savings).toBeCloseTo(afterBatch * COMMIT_DISCOUNT, 9);
  });

  it("picks the lowest cost after all levers, not the lowest list price", () => {
    // MID is cheaper at list price, but CACHE_STAR's cache pricing wins on a long shared prefix.
    const c = ctx([BIG, MID_NO_DISCOUNTS, CACHE_STAR], { big: "T1", mid: "T2", "cache-star": "T2" });
    const l = line({ avgInputTokens: 10_000, cachedPrefixShare: 0.9 });
    expect(monthlyCost(l, MID_NO_DISCOUNTS)).toBeLessThan(monthlyCost(l, CACHE_STAR));
    expect(mainModel(optimizeLine(l, c))).toBe("cache-star");
  });

  it("never recommends a model with a higher list price than the current one", () => {
    const c = ctx([MID_NO_DISCOUNTS, CACHE_STAR], { mid: "T2", "cache-star": "T2" });
    const l = line({ modelId: "mid", avgInputTokens: 10_000, cachedPrefixShare: 0.9 });
    expect(mainModel(optimizeLine(l, c))).toBe("mid");
  });

  it("finds nothing but the commit discount for an already-efficient line", () => {
    const c = ctx([BIG, MID_NO_DISCOUNTS], { big: "T1", mid: "T2" });
    const r = optimizeLine(line({ modelId: "mid" }), c);
    expect(r.steps.filter((s) => s.applied).map((s) => s.lever)).toEqual(["commit"]);
  });

  it("includes caching in today's cost and credits no caching savings when the team already caches", () => {
    const c = ctx([BIG], { big: "T1" });
    const l = line({ cachedPrefixShare: 0.6, alreadyCaching: true });
    const r = optimizeLine(l, c);
    expect(r.currentCost).toBeCloseTo(monthlyCost(l, BIG, { applyCaching: true, batchShare: 0 }), 9);
    expect(r.currentCost).toBeLessThan(monthlyCost(l, BIG, LIST_PRICE));
    expect(step(r, "caching").savings).toBe(0);
  });

  it("credits no batch savings when the team already batches", () => {
    const c = ctx([BIG], { big: "T1" });
    const r = optimizeLine(line({ batchableShare: 0.5, alreadyBatching: true }), c);
    expect(step(r, "batch").savings).toBe(0);
    expect(r.steps.filter((s) => s.applied).map((s) => s.lever)).toEqual(["commit"]);
  });

  it("compares models under the team's current practices, so a downgrade is not inflated", () => {
    // The team already caches on BIG. Moving to MID loses caching, so the downgrade
    // saving must be measured against BIG-with-caching, not BIG at list price.
    const c = ctx([BIG, MID_NO_DISCOUNTS], { big: "T1", mid: "T2" });
    const l = line({ cachedPrefixShare: 0.5, alreadyCaching: true });
    const r = optimizeLine(l, c);
    expect(mainModel(r)).toBe("mid");
    const bigCached = monthlyCost(l, BIG, { applyCaching: true, batchShare: 0 });
    expect(step(r, "downgrade").savings).toBeCloseTo(bigCached - monthlyCost(l, MID_NO_DISCOUNTS), 9);
  });

  it("throws on an unknown model id", () => {
    expect(() => optimizeLine(line({ modelId: "nope" }), ctx([BIG], {}))).toThrow(/Unknown model/);
  });
});

describe("optimizeWorkload", () => {
  it("totals lines and attributes savings per lever", () => {
    const c = ctx([BIG, SMALL_SAME_PROVIDER, MID_NO_DISCOUNTS], { big: "T1", small: "T3", mid: "T2" });
    const r = optimizeWorkload(
      [line({ quality: "frontier", cachedPrefixShare: 0.5 }), line({ id: "l2", batchableShare: 1 })],
      c,
    );
    expect(r.currentCost).toBeCloseTo(r.lines[0].currentCost + r.lines[1].currentCost, 9);
    const byLever = Object.values(r.savingsByLever).reduce((a, b) => a + b, 0);
    expect(byLever).toBeCloseTo(r.savings, 9);
  });
});

describe("optimizeLine against the real catalogue", () => {
  const real: EngineContext = { models: MODELS, tierOf: realTierOf };

  const practices = [
    { alreadyCaching: false, alreadyBatching: false },
    { alreadyCaching: true, alreadyBatching: false },
    { alreadyCaching: false, alreadyBatching: true },
    { alreadyCaching: true, alreadyBatching: true },
  ];
  const cases = MODELS.flatMap((current) =>
    TASK_TYPES.flatMap((taskType) =>
      QUALITY_REQUIREMENTS.flatMap((quality) =>
        practices.map((practice) => ({ current, taskType, quality, practice })),
      ),
    ),
  );

  it(`holds its invariants for every model × task × quality × current practice (${cases.length} cases)`, () => {
    for (const { current, taskType, quality, practice } of cases) {
      const l = line({
        modelId: current.id, taskType, quality, avgInputTokens: 3_000,
        cachedPrefixShare: 0.5, batchableShare: 0.3, ...practice,
      });
      const r = optimizeLine(l, real);
      const label = `${current.id} / ${taskType} / ${quality} / ${JSON.stringify(practice)}`;

      expect(r.optimisedCost, label).toBeLessThanOrEqual(r.currentCost);
      for (const s of r.steps) expect(s.savings, label).toBeGreaterThanOrEqual(0);
      expect(r.steps.reduce((a, s) => a + s.savings, 0), label).toBeCloseTo(r.savings, 6);

      if (practice.alreadyCaching) expect(step(r, "caching").savings, label).toBe(0);
      if (practice.alreadyBatching) expect(step(r, "batch").savings, label).toBe(0);

      const main = r.allocation[0].model;
      if (main.id !== current.id) {
        expect(meetsRequirement(realTierOf(main.id, taskType), quality), label).toBe(true);
      }
    }
  });
});

describe("ranking ties", () => {
  it("prefers the higher quality tier when two options cost the same", () => {
    const twinLow = model("twin-low", "google", 3, 9);
    const twinHigh = model("twin-high", "mistral", 3, 9);
    const c = ctx([BIG, twinLow, twinHigh], { big: "T1", "twin-low": "T3", "twin-high": "T2" });
    const r = optimizeLine(line({ quality: "cheapest" }), c);
    expect(r.options.map((o) => o.model.id).slice(0, 2)).toEqual(["twin-high", "twin-low"]);
    expect(r.allocation[0].model.id).toBe("twin-high");
  });
});
