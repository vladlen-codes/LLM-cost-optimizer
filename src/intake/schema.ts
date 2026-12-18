import { z } from "zod";
import { MODELS } from "@/data/models";
import { QualityRequirementSchema, TaskTypeSchema } from "@/domain/workload";

/**
 * What the LLM must return. Two layers of validation:
 *   1. The API's structured output enforces this JSON shape (types, enums, required keys).
 *   2. `sanitizeIntake` then checks the values (ranges, integers) in code, because a
 *      well-formed number can still be nonsense. Bad values become `null` and are
 *      shown to the user as "needs your input"; nothing invalid reaches the engine.
 *
 * Kept free of min/max constraints on purpose: range checks live in code, where
 * they are tested, instead of depending on what the JSON schema dialect supports.
 */

export const UNKNOWN_MODEL = "unknown";

const MODEL_IDS = MODELS.map((m) => m.id) as [string, ...string[]];

export const INFERABLE_FIELDS = [
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "quality",
  "cachedPrefixPct",
  "batchablePct",
] as const;
export type InferableField = (typeof INFERABLE_FIELDS)[number];

export const IntakeLineSchema = z.object({
  label: z.string().describe("Short name for this workload, e.g. 'Support bot'"),
  modelId: z.enum([...MODEL_IDS, UNKNOWN_MODEL]),
  requestsPerMonth: z.number().nullable(),
  avgInputTokens: z.number().nullable(),
  avgOutputTokens: z.number().nullable(),
  taskType: TaskTypeSchema,
  quality: QualityRequirementSchema,
  cachedPrefixPct: z.number().nullable().describe("0-100"),
  batchablePct: z.number().nullable().describe("0-100"),
  alreadyCaching: z.boolean(),
  alreadyBatching: z.boolean(),
  inferred: z
    .array(z.enum(INFERABLE_FIELDS))
    .describe("Fields estimated rather than stated by the user"),
});
export type IntakeLine = z.infer<typeof IntakeLineSchema>;

/** A line after `sanitizeIntake`: numbers are in range or null, and missing fields are listed. */
export const CheckedLineSchema = IntakeLineSchema.extend({
  modelId: z.string().nullable(),
  missing: z.array(z.enum(INFERABLE_FIELDS)),
});
export type CheckedLine = z.infer<typeof CheckedLineSchema>;

/** Response body of POST /api/intake on success. */
export const IntakeResponseSchema = z.object({ lines: z.array(CheckedLineSchema).min(1) });

export const IntakeOutputSchema = z.object({
  lines: z.array(IntakeLineSchema),
});
export type IntakeOutput = z.infer<typeof IntakeOutputSchema>;

/** Request body for POST /api/intake. */
export const MAX_DESCRIPTION_CHARS = 2_000;
export const IntakeRequestSchema = z.object({
  text: z.string().trim().min(10).max(MAX_DESCRIPTION_CHARS),
});
