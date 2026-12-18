import type { QualityRequirement } from "./workload";

/**
 * Quality tiers per task type. See MODEL_TIERS.md for definitions and sources.
 * "none" means not recommended for that task.
 */
export const TIERS = ["T1", "T2", "T3", "none"] as const;
export type Tier = (typeof TIERS)[number];

/** Higher is better. */
export const TIER_RANK: Record<Tier, number> = { T1: 3, T2: 2, T3: 1, none: 0 };

/** The lowest tier each quality requirement accepts. */
const MINIMUM_TIER: Record<QualityRequirement, Exclude<Tier, "none">> = {
  frontier: "T1",
  "good-enough": "T2",
  cheapest: "T3",
};

export function meetsRequirement(tier: Tier, quality: QualityRequirement): boolean {
  return TIER_RANK[tier] >= TIER_RANK[MINIMUM_TIER[quality]];
}
