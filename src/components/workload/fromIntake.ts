import type { CheckedLine } from "@/intake/schema";
import type { AiFlag, DraftLine } from "./draft";

/** Intake result -> editable form lines, keeping track of what the AI guessed or left blank. */
export function draftsFromIntake(lines: readonly CheckedLine[], makeId: () => string): DraftLine[] {
  return lines.map((line) => {
    const aiFlags: Record<string, AiFlag> = {};
    for (const field of line.inferred) aiFlags[field] = "guessed";
    for (const field of line.missing) aiFlags[field] = "missing";
    const text = (n: number | null) => (n === null ? "" : String(n));
    return {
      id: makeId(),
      label: line.label,
      modelId: line.modelId ?? "",
      requestsPerMonth: text(line.requestsPerMonth),
      avgInputTokens: text(line.avgInputTokens),
      avgOutputTokens: text(line.avgOutputTokens),
      taskType: line.taskType,
      quality: line.quality,
      cachedPrefixPct: text(line.cachedPrefixPct),
      batchablePct: text(line.batchablePct),
      alreadyCaching: line.alreadyCaching,
      alreadyBatching: line.alreadyBatching,
      aiFlags,
    };
  });
}
