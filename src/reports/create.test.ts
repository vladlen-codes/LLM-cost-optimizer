import { describe, expect, it } from "vitest";
import { ENGINE_CONTEXT } from "@/data";
import { PRICES_CHECKED_ON } from "@/data/models";
import { tierOf } from "@/data/tiers";
import type { WorkloadLine } from "@/domain/workload";
import { optimizeWorkload } from "@/engine/optimize";
import { presentReport } from "@/components/results/present";
import { buildStoredReport, newReportId } from "./create";
import { REPORT_ID_PATTERN } from "./schema";

const SAMPLE_LINE: WorkloadLine = {
  id: "line-1", label: "Support bot", modelId: "openai/gpt-6.3-astra", requestsPerMonth: 40_000,
  avgInputTokens: 3_000, avgOutputTokens: 400, taskType: "chat", quality: "good-enough",
  cachedPrefixShare: 0.6, batchableShare: 0, alreadyCaching: false, alreadyBatching: false,
};

describe("newReportId", () => {
  it("makes 12 base-62 characters", () => {
    for (let i = 0; i < 200; i++) expect(newReportId()).toMatch(REPORT_ID_PATTERN);
  });

  it("redraws bytes that would bias the alphabet", () => {
    // 248..255 would map onto the first 8 characters twice as often; they must be skipped.
    const bytes = [255, 248, 0, 61, 62, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    expect(newReportId(() => Uint8Array.from(bytes))).toBe("A9ABCDEFGHIJ");
  });
});

describe("buildStoredReport", () => {
  it("stores exactly what the engine produces, with the catalogue date", () => {
    const now = new Date("2026-12-18T10:00:00Z");
    const stored = buildStoredReport([SAMPLE_LINE], "abcDEF123456", now);
    expect(stored).toEqual({
      id: "abcDEF123456",
      createdAt: "2026-12-18T10:00:00.000Z",
      pricesCheckedOn: PRICES_CHECKED_ON,
      report: presentReport(optimizeWorkload([SAMPLE_LINE], ENGINE_CONTEXT), tierOf),
    });
  });
});
