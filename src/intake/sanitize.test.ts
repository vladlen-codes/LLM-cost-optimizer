import { describe, expect, it } from "vitest";
import { IntakeOutputSchema, type IntakeLine } from "./schema";
import { sanitizeIntake } from "./sanitize";

function line(patch: Partial<IntakeLine> = {}): IntakeLine {
  return {
    label: "Support bot",
    modelId: "openai/gpt-6.2-sol",
    requestsPerMonth: 40_000,
    avgInputTokens: 3_000,
    avgOutputTokens: 300,
    taskType: "chat",
    quality: "good-enough",
    cachedPrefixPct: 70,
    batchablePct: 0,
    alreadyCaching: false,
    alreadyBatching: false,
    inferred: ["avgInputTokens", "avgOutputTokens"],
    ...patch,
  };
}

describe("IntakeOutputSchema (shape check on raw LLM output)", () => {
  it("accepts a well-formed response", () => {
    expect(IntakeOutputSchema.safeParse({ lines: [line()] }).success).toBe(true);
  });

  it.each([
    ["a model outside the catalogue", { modelId: "gpt-4" }],
    ["an unknown task type", { taskType: "poetry" }],
    ["a number sent as a string", { requestsPerMonth: "40k" }],
    ["a missing required field", { alreadyCaching: undefined }],
    ["an unknown inferred field", { inferred: ["price"] }],
  ])("rejects %s", (_, patch) => {
    expect(IntakeOutputSchema.safeParse({ lines: [{ ...line(), ...patch }] }).success).toBe(false);
  });
});

describe("sanitizeIntake (value check in code)", () => {
  it("passes plausible values through and keeps the inferred flags", () => {
    const result = sanitizeIntake({ lines: [line()] });
    expect(result).toEqual({
      ok: true,
      lines: [expect.objectContaining({ requestsPerMonth: 40_000, inferred: ["avgInputTokens", "avgOutputTokens"], missing: [] })],
    });
  });

  it("turns out-of-range or impossible numbers into 'needs your input'", () => {
    const result = sanitizeIntake({
      lines: [line({ requestsPerMonth: -5, avgInputTokens: 9e12, cachedPrefixPct: 140, batchablePct: Number.NaN })],
    });
    if (!result.ok) throw new Error("expected ok");
    const [l] = result.lines;
    expect(l.requestsPerMonth).toBeNull();
    expect(l.avgInputTokens).toBeNull();
    expect(l.cachedPrefixPct).toBeNull();
    expect(l.batchablePct).toBeNull();
    expect(l.missing).toEqual(["requestsPerMonth", "avgInputTokens", "cachedPrefixPct", "batchablePct"]);
    // A field can't be both "guessed" and "missing".
    expect(l.inferred).toEqual(["avgOutputTokens"]);
  });

  it("marks an unknown model as missing instead of guessing one", () => {
    const result = sanitizeIntake({ lines: [line({ modelId: "unknown" })] });
    if (!result.ok) throw new Error("expected ok");
    expect(result.lines[0].modelId).toBeNull();
    expect(result.lines[0].missing).toContain("modelId");
  });

  it("rounds fractional counts", () => {
    const result = sanitizeIntake({ lines: [line({ requestsPerMonth: 6_451_612.9 })] });
    if (!result.ok) throw new Error("expected ok");
    expect(result.lines[0].requestsPerMonth).toBe(6_451_613);
  });

  it("reports 'no workload' when the description contained none", () => {
    expect(sanitizeIntake({ lines: [] })).toEqual({ ok: false, reason: "no_workload" });
  });

  it("caps the number of lines", () => {
    const result = sanitizeIntake({ lines: Array.from({ length: 30 }, () => line()) });
    if (!result.ok) throw new Error("expected ok");
    expect(result.lines).toHaveLength(20);
  });
});
