import { describe, expect, it } from "vitest";
import { WorkloadLineSchema } from "./workload";

const VALID = {
  id: "line-1",
  modelId: "openai/some-model",
  requestsPerMonth: 40_000,
  avgInputTokens: 2_500,
  avgOutputTokens: 300,
  taskType: "chat",
  quality: "good-enough",
  cachedPrefixShare: 0.6,
  batchableShare: 0,
};

describe("WorkloadLineSchema", () => {
  it("accepts a well-formed line", () => {
    expect(WorkloadLineSchema.safeParse(VALID).success).toBe(true);
  });

  it("defaults 'already caching' and 'already batching' to false when omitted", () => {
    const parsed = WorkloadLineSchema.parse(VALID);
    expect(parsed.alreadyCaching).toBe(false);
    expect(parsed.alreadyBatching).toBe(false);
  });

  it.each([
    ["share above 1", { cachedPrefixShare: 1.2 }],
    ["negative requests", { requestsPerMonth: -5 }],
    ["fractional requests", { requestsPerMonth: 10.5 }],
    ["unknown task type", { taskType: "poetry" }],
    ["unknown quality level", { quality: "best" }],
    ["tokens as a string", { avgInputTokens: "2500" }],
  ])("rejects %s", (_, patch) => {
    expect(WorkloadLineSchema.safeParse({ ...VALID, ...patch }).success).toBe(false);
  });
});
