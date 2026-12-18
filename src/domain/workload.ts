import { z } from "zod";

/**
 * Domain schemas. These are the single source of truth for a workload line:
 * the manual form, the LLM intake output and the API inputs all validate
 * against them, and the TypeScript types are derived from them.
 */

export const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
] as const;
export const TaskTypeSchema = z.enum(TASK_TYPES);
export type TaskType = z.infer<typeof TaskTypeSchema>;

export const QUALITY_REQUIREMENTS = ["frontier", "good-enough", "cheapest"] as const;
export const QualityRequirementSchema = z.enum(QUALITY_REQUIREMENTS);
export type QualityRequirement = z.infer<typeof QualityRequirementSchema>;

/** A share of something, expressed as a fraction between 0 and 1. */
const Share = z.number().min(0).max(1);

export const WorkloadLineSchema = z.object({
  id: z.string().min(1),
  label: z.string().max(80).optional(),
  modelId: z.string().min(1),
  requestsPerMonth: z.number().int().min(0).max(10_000_000_000),
  avgInputTokens: z.number().int().min(0).max(2_000_000),
  avgOutputTokens: z.number().int().min(0).max(200_000),
  taskType: TaskTypeSchema,
  quality: QualityRequirementSchema,
  /** Fraction of input tokens that are a repeated prefix (system prompt, shared context). */
  cachedPrefixShare: Share,
  /** Fraction of requests that can wait up to 24h (eligible for batch pricing). */
  batchableShare: Share,
  /** The team already uses prompt caching for this line, so it is in today's cost. */
  alreadyCaching: z.boolean().default(false),
  /** The team already sends the batchable share through a batch API. */
  alreadyBatching: z.boolean().default(false),
});
export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;

/** Most workload lines one report can hold. */
export const MAX_LINES = 20;

export const WorkloadSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(MAX_LINES),
});
export type Workload = z.infer<typeof WorkloadSchema>;
