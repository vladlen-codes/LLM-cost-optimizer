import { describe, expect, it } from "vitest";
import { MODELS } from "@/data/models";
import type { CheckedLine } from "@/intake/schema";
import { toWorkload } from "./draft";
import { draftsFromIntake } from "./fromIntake";

const LINE: CheckedLine = {
  label: "Nightly ticket tagging", modelId: "openai/gpt-6.3-astra", requestsPerMonth: 6_000_000,
  avgInputTokens: 600, avgOutputTokens: null, taskType: "classification", quality: "cheapest",
  cachedPrefixPct: 40, batchablePct: 100, alreadyCaching: false, alreadyBatching: false,
  inferred: ["avgInputTokens", "cachedPrefixPct"], missing: ["avgOutputTokens"],
};

describe("draftsFromIntake", () => {
  it("fills form fields and marks guessed and missing ones", () => {
    const [draft] = draftsFromIntake([LINE], () => "id-1");
    expect(draft).toMatchObject({
      id: "id-1", requestsPerMonth: "6000000", avgOutputTokens: "", batchablePct: "100",
      aiFlags: { avgInputTokens: "guessed", cachedPrefixPct: "guessed", avgOutputTokens: "missing" },
    });
  });

  it("never lets a line with missing values through to the engine", () => {
    const drafts = draftsFromIntake([LINE], () => "id-1");
    const result = toWorkload(drafts, new Set(MODELS.map((m) => m.id)));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors["id-1"])).toEqual(["avgOutputTokens"]);
  });
});
