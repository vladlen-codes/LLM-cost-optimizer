import { describe, expect, it } from "vitest";
import type { Model } from "@/domain/model";
import type { Tier } from "@/domain/tier";
import type { WorkloadLine } from "@/domain/workload";
import { optimizeWorkload, type EngineContext } from "@/engine/optimize";
import { presentReport, verdictFor } from "./present";

const URL = "https://example.com";
const BATCH = { discount: 0.5, stacksWithCache: true, sourceUrl: URL };
const CACHE = (input: number) => ({ readPerM: input / 10, writePerM: input * 1.25, minCacheableTokens: 0, sourceUrl: URL });

function model(id: string, name: string, provider: Model["provider"], input: number, output: number): Model {
  return {
    id, name, provider, sizeClass: "mid", inputPerM: input, outputPerM: output,
    cache: CACHE(input), batch: BATCH, sourceUrl: URL, checkedOn: "2026-01-01",
  };
}

const BIG = model("big", "Big Model", "openai", 10, 30);
const SMALL = model("small", "Small Model", "openai", 1, 3);
const OTHER = model("other", "Other Model", "google", 2, 6);
const TIERS: Record<string, Tier> = { big: "T1", small: "T3", other: "T2" };
const tierOf = (id: string) => TIERS[id] ?? "none";
const CTX: EngineContext = { models: [BIG, SMALL, OTHER], tierOf };

function line(patch: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "l1", modelId: "big", requestsPerMonth: 1_000_000, avgInputTokens: 2_000, avgOutputTokens: 300,
    taskType: "chat", quality: "good-enough", cachedPrefixShare: 0, batchableShare: 0,
    alreadyCaching: false, alreadyBatching: false, ...patch,
  };
}

const report = (lines: WorkloadLine[]) => presentReport(optimizeWorkload(lines, CTX), tierOf);

describe("presentReport", () => {
  it("keeps Meterline's discount out of the headline savings", () => {
    const r = report([line({ cachedPrefixShare: 0.5 })]);
    const selfServe = r.levers.filter((l) => l.selfServe).reduce((s, l) => s + l.monthly, 0);
    expect(r.monthlySavings).toBeCloseTo(selfServe, 6);
    expect(r.annualSavings).toBeCloseTo(r.monthlySavings * 12, 6);
    expect(r.withMeterlineMonthly).toBeCloseTo(r.optimisedMonthly - r.meterlineMonthly, 6);
    expect(r.meterlineMonthly).toBeGreaterThan(0);
  });

  it("explains a model switch with its tier, the saving and the extra levers", () => {
    const [l] = report([line({ cachedPrefixShare: 0.5 })]).lines;
    expect(l.recommendation).toBe("Switch to Other Model, turn on prompt caching");
    expect(l.reason).toMatch(/^Other Model is rated Strong for chat on public benchmarks and costs \d+% less than Big Model at your volume; caching the 50% repeated prefix saves more on top\.$/);
  });

  it("explains routing when the quality bar keeps the current model", () => {
    const [l] = report([line({ quality: "frontier" })]).lines;
    expect(l.recommendation).toBe("Keep Big Model, route 30% to Small Model");
    expect(l.reason).toContain("Your quality bar keeps Big Model");
  });

  it("says so honestly when there is nothing to change", () => {
    const [l] = report([line({ modelId: "other" })]).lines;
    expect(l.recommendation).toBe("No change needed");
    expect(l.savings).toBe(0);
    expect(l.reason).toMatch(/already the cheapest model/);
  });

  it("describes each option's trade-off against today's model", () => {
    const [l] = report([line()]).lines;
    const other = l.options.find((o) => o.modelId === "other")!;
    expect(other.recommended).toBe(true);
    expect(other.tradeoff).toBe("Lower tier than today but meets your bar; test on your own prompts first; means moving to Google.");
    const big = l.options.find((o) => o.modelId === "big");
    if (big) expect(big.tradeoff).toMatch(/^No migration/);
  });
});

describe("verdictFor", () => {
  it.each([
    [1_500, 10_000, "big"],
    [40, 100, "small"], // a 40% cut, but under $50 a month
    [400, 10_000, "efficient"], // under 5% of the bill
    [2, 100, "efficient"],
    [300, 1_000, "normal"],
  ] as const)("%d saved of %d a month is %s", (saved, current, verdict) => {
    expect(verdictFor(saved, current)).toBe(verdict);
  });
});
