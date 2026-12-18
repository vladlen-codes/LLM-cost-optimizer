import { describe, expect, it } from "vitest";
import {
  newDraftLine,
  parseAmount,
  parseDraft,
  serializeDraft,
  toWorkload,
  type DraftLine,
} from "./draft";

const MODELS = new Set(["openai/gpt-6.2-sol"]);

function filled(patch: Partial<DraftLine> = {}): DraftLine {
  return {
    ...newDraftLine("a"),
    modelId: "openai/gpt-6.2-sol",
    requestsPerMonth: "40k",
    avgInputTokens: "2,500",
    avgOutputTokens: "300",
    cachedPrefixPct: "60",
    batchablePct: "0",
    ...patch,
  };
}

describe("parseAmount", () => {
  it.each([
    ["40000", 40_000],
    ["40,000", 40_000],
    ["40 000", 40_000],
    ["40k", 40_000],
    ["1.5M", 1_500_000],
    ["1.1k", 1_100],
    ["0", 0],
  ])("parses %s", (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });

  it.each(["", "abc", "-5", "1e3", "12kk"])("rejects %j", (input) => {
    expect(parseAmount(input)).toBeNaN();
  });
});

describe("toWorkload", () => {
  it("treats a blank percentage as 0%, as its placeholder shows", () => {
    const result = toWorkload([filled({ cachedPrefixPct: "", batchablePct: "  " })], MODELS);
    expect(result.ok && result.workload.lines[0]).toMatchObject({ cachedPrefixShare: 0, batchableShare: 0 });
  });

  it("starts new lines with blank percentages that still submit", () => {
    const fresh = newDraftLine("n");
    expect([fresh.cachedPrefixPct, fresh.batchablePct]).toEqual(["", ""]);
  });

  it("keeps a blank percentage the AI intake marked as missing invalid", () => {
    const result = toWorkload([filled({ cachedPrefixPct: "", aiFlags: { cachedPrefixPct: "missing" } })], MODELS);
    expect(result.ok).toBe(false);
    expect(!result.ok && Object.keys(result.errors.a)).toEqual(["cachedPrefixPct"]);
  });

  it("converts typed values and percentages into a valid workload", () => {
    const result = toWorkload([filled({ alreadyCaching: true })], MODELS);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.workload.lines[0]).toMatchObject({
      requestsPerMonth: 40_000,
      avgInputTokens: 2_500,
      cachedPrefixShare: 0.6,
      batchableShare: 0,
      alreadyCaching: true,
      alreadyBatching: false,
    });
  });

  it("reports friendly errors keyed by line id and form field", () => {
    const result = toWorkload(
      [filled(), filled({ id: "b", modelId: "", requestsPerMonth: "lots", cachedPrefixPct: "150" })],
      MODELS,
    );
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(Object.keys(result.errors)).toEqual(["b"]);
    expect(Object.keys(result.errors.b).sort()).toEqual(
      ["cachedPrefixPct", "modelId", "requestsPerMonth"],
    );
    expect(result.errors.b.requestsPerMonth).toMatch(/whole number/);
  });

  it("rejects a model id that is not in the catalogue", () => {
    const result = toWorkload([filled({ modelId: "someone/else" })], MODELS);
    expect(result.ok).toBe(false);
  });
});

describe("draft persistence", () => {
  it("round-trips through serialisation", () => {
    const lines = [filled(), filled({ id: "b", alreadyBatching: true })];
    expect(parseDraft(serializeDraft(lines))).toEqual(lines);
  });

  it.each([
    ["nothing stored", null],
    ["broken JSON", "{not json"],
    ["an unknown version", JSON.stringify({ version: 2, lines: [filled()] })],
    ["a malformed line", JSON.stringify({ version: 1, lines: [{ id: "x" }] })],
  ])("ignores %s", (_, raw) => {
    expect(parseDraft(raw)).toBeNull();
  });
});
