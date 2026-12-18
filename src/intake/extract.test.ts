import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";
import { getModel } from "@/data/models";
import { extractWorkload, INTAKE_MAX_OUTPUT_TOKENS, usageCostUsd, worstCaseCostUsd } from "./extract";
import { INTAKE_SYSTEM_PROMPT } from "./prompt";
import type { IntakeOutput } from "./schema";

const PRICING = getModel("anthropic/claude-opus-5-5")!;
const MODEL = "claude-opus-5-5";
const USAGE = { input_tokens: 100, output_tokens: 500, cache_creation_input_tokens: 0, cache_read_input_tokens: 1_500 };

const GOOD: IntakeOutput = {
  lines: [{
    label: "Support bot", modelId: "openai/gpt-6.3-astra", requestsPerMonth: 40_000,
    avgInputTokens: 3_000, avgOutputTokens: 300, taskType: "chat", quality: "good-enough",
    cachedPrefixPct: 70, batchablePct: 0, alreadyCaching: false, alreadyBatching: false,
    inferred: ["avgInputTokens", "avgOutputTokens", "cachedPrefixPct"],
  }],
};

/** A stand-in for the SDK client: `parse` resolves or rejects as told. */
function fakeClient(result: unknown | Error) {
  return {
    messages: {
      parse: async () => {
        if (result instanceof Error) throw result;
        return result;
      },
    },
  } as unknown as Pick<Anthropic, "messages">;
}

const reply = (patch: Record<string, unknown>) => ({
  stop_reason: "end_turn", usage: USAGE, parsed_output: GOOD, ...patch,
});

describe("extractWorkload", () => {
  it("returns checked lines and the call's cost on success", async () => {
    const result = await extractWorkload(fakeClient(reply({})), MODEL, PRICING, "a description");
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines[0]).toMatchObject({ label: "Support bot", requestsPerMonth: 40_000 });
    expect(result.costUsd).toBeCloseTo(usageCostUsd(USAGE, PRICING), 12);
  });

  it("falls back on a timeout", async () => {
    const result = await extractWorkload(fakeClient(new Anthropic.APIConnectionTimeoutError()), MODEL, PRICING, "x");
    expect(result).toEqual({ ok: false, reason: "timeout", costUsd: 0 });
  });

  it("falls back when the response did not parse", async () => {
    const result = await extractWorkload(fakeClient(reply({ parsed_output: null })), MODEL, PRICING, "x");
    expect(result).toMatchObject({ ok: false, reason: "invalid_output" });
  });

  it("rejects parsed output that fails our own schema check", async () => {
    const broken = { lines: [{ ...GOOD.lines[0], taskType: "poetry" }] };
    const result = await extractWorkload(fakeClient(reply({ parsed_output: broken })), MODEL, PRICING, "x");
    expect(result).toMatchObject({ ok: false, reason: "invalid_output" });
  });

  it("treats a truncated response as invalid even if something parsed", async () => {
    const result = await extractWorkload(fakeClient(reply({ stop_reason: "max_tokens" })), MODEL, PRICING, "x");
    expect(result).toMatchObject({ ok: false, reason: "invalid_output" });
  });

  it("reports a refusal, and still counts what it cost", async () => {
    const result = await extractWorkload(fakeClient(reply({ stop_reason: "refusal", parsed_output: null })), MODEL, PRICING, "x");
    expect(result).toMatchObject({ ok: false, reason: "refusal" });
    expect(result.costUsd).toBeGreaterThan(0);
  });

  it("reports 'no workload' when nothing was extracted", async () => {
    const result = await extractWorkload(fakeClient(reply({ parsed_output: { lines: [] } })), MODEL, PRICING, "hello");
    expect(result).toMatchObject({ ok: false, reason: "no_workload" });
  });
});

describe("worstCaseCostUsd", () => {
  it("is never below the cost of a maximal call", () => {
    const description = "x".repeat(2_000);
    const maximal = {
      input_tokens: 0, cache_read_input_tokens: 0,
      // All input written to cache at a pessimistic 3 characters per token, plus a full output.
      cache_creation_input_tokens: Math.ceil((INTAKE_SYSTEM_PROMPT.length + description.length) / 3),
      output_tokens: INTAKE_MAX_OUTPUT_TOKENS,
    };
    expect(worstCaseCostUsd(description, PRICING)).toBeGreaterThanOrEqual(usageCostUsd(maximal, PRICING));
  });
});
