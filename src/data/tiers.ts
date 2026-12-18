import type { Tier } from "@/domain/tier";
import type { TaskType } from "@/domain/workload";

/**
 * Code mirror of MODEL_TIERS.md. Every model in the catalogue must appear exactly
 * once per task type (enforced by tiers.test.ts). When you change a placement,
 * change MODEL_TIERS.md in the same commit.
 */

const ASTRA = "openai/gpt-6.3-astra";
const SOL = "openai/gpt-6.2-sol";
const LUNA = "openai/gpt-6-luna";
const OPUS = "anthropic/claude-opus-5-5";
const SONNET = "anthropic/claude-sonnet-5-5";
const HAIKU = "anthropic/claude-haiku-5-5";
const CARBON = "google/gemini-4-carbon";
const FLASH = "google/gemini-3.8-flash";
const FLASH_LITE = "google/gemini-3.5-flash-lite";
const LARGE = "mistral/mistral-large-4";
const SMALL = "mistral/mistral-small-4";
const MINISTRAL = "mistral/ministral-3-3b";
const DS_PRO = "deepseek/deepseek-v4-pro";
const DS_FLASH = "deepseek/deepseek-flash";
const QWEN = "groq/qwen/qwen3.8-27b";
const OSS_120 = "groq/openai/gpt-oss-120b";
const OSS_20 = "groq/openai/gpt-oss-20b";

type TierTable = Record<Tier, readonly string[]>;

const FRONTIER_GENERAL = [ASTRA, CARBON, OPUS, SOL, SONNET];

export const TIER_TABLES: Record<TaskType, TierTable> = {
  chat: {
    T1: [...FRONTIER_GENERAL, FLASH],
    T2: [DS_FLASH, HAIKU, LUNA, LARGE, DS_PRO, QWEN],
    T3: [FLASH_LITE, SMALL, OSS_120, OSS_20, MINISTRAL],
    none: [],
  },
  classification: {
    T1: [...FRONTIER_GENERAL, FLASH, DS_FLASH, HAIKU],
    T2: [LUNA, LARGE, DS_PRO, QWEN, FLASH_LITE],
    T3: [SMALL, OSS_120, OSS_20, MINISTRAL],
    none: [],
  },
  summarisation: {
    T1: [...FRONTIER_GENERAL, DS_FLASH],
    T2: [DS_PRO, SMALL, HAIKU, FLASH, LUNA, LARGE, QWEN],
    T3: [OSS_120, OSS_20, FLASH_LITE],
    none: [MINISTRAL],
  },
  rag: {
    T1: FRONTIER_GENERAL,
    T2: [DS_FLASH, HAIKU, FLASH, LUNA, LARGE, DS_PRO, QWEN],
    T3: [SMALL, FLASH_LITE, OSS_120, OSS_20],
    none: [MINISTRAL],
  },
  // PROVISIONAL until checked against SWE-bench Verified.
  code: {
    T1: FRONTIER_GENERAL,
    T2: [DS_FLASH, HAIKU, FLASH],
    T3: [LUNA, LARGE, DS_PRO, QWEN],
    none: [FLASH_LITE, SMALL, OSS_120, OSS_20, MINISTRAL],
  },
  // PROVISIONAL until checked against Terminal-Bench 4.1.
  agentic: {
    T1: FRONTIER_GENERAL,
    T2: [DS_FLASH, HAIKU, FLASH],
    T3: [LUNA, LARGE],
    none: [DS_PRO, QWEN, FLASH_LITE, SMALL, OSS_120, OSS_20, MINISTRAL],
  },
};

const LOOKUP: Record<TaskType, Map<string, Tier>> = Object.fromEntries(
  Object.entries(TIER_TABLES).map(([task, table]) => [
    task,
    new Map(
      (Object.entries(table) as [Tier, readonly string[]][]).flatMap(([tier, ids]) =>
        ids.map((id) => [id, tier] as const),
      ),
    ),
  ]),
) as Record<TaskType, Map<string, Tier>>;

/** Tier of a model for a task. Unknown models are treated as not recommended. */
export function tierOf(modelId: string, task: TaskType): Tier {
  return LOOKUP[task].get(modelId) ?? "none";
}
