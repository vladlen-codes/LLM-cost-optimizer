import { MAX_LINES } from "@/domain/workload";
import { UNKNOWN_MODEL, type CheckedLine, type InferableField, type IntakeOutput } from "./schema";

export type { CheckedLine };

export type SanitizeResult =
  | { ok: true; lines: CheckedLine[] }
  | { ok: false; reason: "no_workload" };

/** Accept a whole number in [min, max], or null. Rounds sensible fractional values. */
function wholeInRange(value: number | null, min: number, max: number): number | null {
  if (value === null || !Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  return rounded >= min && rounded <= max ? rounded : null;
}

function percent(value: number | null): number | null {
  if (value === null || !Number.isFinite(value) || value < 0 || value > 100) return null;
  return Math.round(value);
}

export function sanitizeIntake(output: IntakeOutput): SanitizeResult {
  if (output.lines.length === 0) return { ok: false, reason: "no_workload" };

  const lines = output.lines.slice(0, MAX_LINES).map((line): CheckedLine => {
    const checked = {
      ...line,
      label: line.label.trim().slice(0, 80),
      modelId: line.modelId === UNKNOWN_MODEL ? null : line.modelId,
      requestsPerMonth: wholeInRange(line.requestsPerMonth, 1, 10_000_000_000),
      avgInputTokens: wholeInRange(line.avgInputTokens, 1, 2_000_000),
      avgOutputTokens: wholeInRange(line.avgOutputTokens, 1, 200_000),
      cachedPrefixPct: percent(line.cachedPrefixPct),
      batchablePct: percent(line.batchablePct),
    };
    const nullable = ["modelId", "requestsPerMonth", "avgInputTokens", "avgOutputTokens", "cachedPrefixPct", "batchablePct"] as const;
    const missing: InferableField[] = nullable.filter((field) => checked[field] === null);
    const inferred = [...new Set(line.inferred)].filter((f) => !missing.includes(f));
    return { ...checked, inferred, missing };
  });

  return { ok: true, lines };
}
