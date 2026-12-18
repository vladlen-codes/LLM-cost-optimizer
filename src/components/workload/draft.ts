import { z } from "zod";
import {
  MAX_LINES,
  QualityRequirementSchema,
  TaskTypeSchema,
  WorkloadLineSchema,
  type Workload,
  type WorkloadLine,
} from "@/domain/workload";

/**
 * The form's editable state. Numbers are kept as the strings the user typed, so a
 * half-typed value ("4", "40k", "") is never rejected mid-edit. Shares are percents
 * in the UI and fractions in the domain. `toWorkload` is the only way out of here.
 */

export { MAX_LINES } from "@/domain/workload";

export const DraftLineSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  modelId: z.string(),
  requestsPerMonth: z.string(),
  avgInputTokens: z.string(),
  avgOutputTokens: z.string(),
  taskType: TaskTypeSchema,
  quality: QualityRequirementSchema,
  cachedPrefixPct: z.string(),
  batchablePct: z.string(),
  alreadyCaching: z.boolean(),
  alreadyBatching: z.boolean(),
  /** Fields filled by the AI intake: "guessed" (inferred) or "missing" (needs the user). */
  aiFlags: z.record(z.string(), z.enum(["guessed", "missing"])).default({}),
});
export type DraftLine = z.infer<typeof DraftLineSchema>;
export type DraftField = Exclude<keyof DraftLine, "id" | "aiFlags">;
export type AiFlag = "guessed" | "missing";

/** What is stored in localStorage. Versioned so a future shape change can't crash the page. */
const StoredDraftSchema = z.object({
  version: z.literal(1),
  lines: z.array(DraftLineSchema).min(1).max(MAX_LINES),
});

export function newDraftLine(id: string): DraftLine {
  return {
    id,
    label: "",
    modelId: "",
    requestsPerMonth: "",
    avgInputTokens: "",
    avgOutputTokens: "",
    taskType: "chat",
    quality: "good-enough",
    // Empty with a "0" placeholder: a blank share means 0% (see percentShare).
    cachedPrefixPct: "",
    batchablePct: "",
    alreadyCaching: false,
    alreadyBatching: false,
    aiFlags: {},
  };
}

/** The first line has a fixed id so the server-rendered HTML is deterministic. */
export const INITIAL_DRAFT: readonly DraftLine[] = [newDraftLine("line-1")];

export function serializeDraft(lines: readonly DraftLine[]): string {
  return JSON.stringify({ version: 1, lines });
}

/** Parse stored state; anything unreadable or from another version is ignored. */
export function parseDraft(raw: string | null): DraftLine[] | null {
  if (!raw) return null;
  try {
    const parsed = StoredDraftSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data.lines : null;
  } catch {
    return null;
  }
}

const SUFFIX: Record<string, number> = { k: 1e3, m: 1e6, b: 1e9 };

/**
 * Parse a human-typed number: "40000", "40,000", "40 000", "40k", "1.5M".
 * Returns NaN for anything else (including empty input).
 */
export function parseAmount(input: string): number {
  const cleaned = input.trim().toLowerCase().replace(/[,_\s]/g, "");
  const match = /^(\d+(?:\.\d+)?)([kmb])?$/.exec(cleaned);
  if (!match) return NaN;
  const value = Number(match[1]) * (match[2] ? SUFFIX[match[2]] : 1);
  return Math.round(value * 1e6) / 1e6; // drop float noise from "1.1k" etc.
}

const MESSAGES: Partial<Record<DraftField, string>> = {
  modelId: "Choose the model this line runs on.",
  requestsPerMonth: "Enter requests per month as a whole number, e.g. 40000 or 40k.",
  avgInputTokens: "Enter average input tokens per request, e.g. 1500.",
  avgOutputTokens: "Enter average output tokens per request, e.g. 300.",
  cachedPrefixPct: "Enter a percentage from 0 to 100.",
  batchablePct: "Enter a percentage from 0 to 100.",
  label: "Keep the name under 80 characters.",
};

/** Domain field name -> form field name, for mapping schema errors back to inputs. */
const FIELD_FOR: Record<string, DraftField> = {
  cachedPrefixShare: "cachedPrefixPct",
  batchableShare: "batchablePct",
};

export type LineErrors = Partial<Record<DraftField, string>>;

export type ToWorkloadResult =
  | { ok: true; workload: Workload }
  | { ok: false; errors: Record<string, LineErrors> };

/**
 * A percent field as a 0–1 share. Blank means 0%, which is what the placeholder
 * shows, unless the AI intake marked the field as missing: then the user has to
 * answer it, so blank stays invalid.
 */
function percentShare(draft: DraftLine, field: "cachedPrefixPct" | "batchablePct"): number {
  if (draft[field].trim() === "" && draft.aiFlags[field] !== "missing") return 0;
  return parseAmount(draft[field]) / 100;
}

function toLine(draft: DraftLine): unknown {
  return {
    id: draft.id,
    label: draft.label.trim() || undefined,
    modelId: draft.modelId,
    requestsPerMonth: parseAmount(draft.requestsPerMonth),
    avgInputTokens: parseAmount(draft.avgInputTokens),
    avgOutputTokens: parseAmount(draft.avgOutputTokens),
    taskType: draft.taskType,
    quality: draft.quality,
    cachedPrefixShare: percentShare(draft, "cachedPrefixPct"),
    batchableShare: percentShare(draft, "batchablePct"),
    alreadyCaching: draft.alreadyCaching,
    alreadyBatching: draft.alreadyBatching,
  };
}

/** Validate every line against the domain schema; errors are keyed by line id and form field. */
export function toWorkload(
  drafts: readonly DraftLine[],
  knownModelIds: ReadonlySet<string>,
): ToWorkloadResult {
  const lines: WorkloadLine[] = [];
  const errors: Record<string, LineErrors> = {};

  for (const draft of drafts) {
    const lineErrors: LineErrors = {};
    const parsed = WorkloadLineSchema.safeParse(toLine(draft));
    if (parsed.success) {
      lines.push(parsed.data);
    } else {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0]);
        const field = FIELD_FOR[key] ?? (key as DraftField);
        lineErrors[field] ??= MESSAGES[field] ?? issue.message;
      }
    }
    if (!lineErrors.modelId && !knownModelIds.has(draft.modelId)) {
      lineErrors.modelId = MESSAGES.modelId;
    }
    if (Object.keys(lineErrors).length > 0) errors[draft.id] = lineErrors;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, workload: { lines } };
}
