import type { Model } from "@/domain/model";
import { TIER_RANK, meetsRequirement, type Tier } from "@/domain/tier";
import type { TaskType, WorkloadLine } from "@/domain/workload";
import { LIST_PRICE, monthlyCost, type CostOptions } from "./pricing";

/**
 * The optimiser: deterministic, no AI.
 *
 * Levers are applied in a fixed order, and each one starts from the cost the
 * previous one left. A lever's saving is (cost before it) - (cost after it), so
 * the savings add up exactly to current - optimised and nothing is counted twice.
 *
 *   1. downgrade  - which model? Every later lever depends on this answer, so it
 *                   goes first. Caching savings on a model we are replacing are
 *                   never counted.
 *   2. routing    - only when we keep the current model: send an assumed share of
 *                   easy requests to the same provider's cheaper model.
 *   3. caching    - the repeated prefix, priced on the final model(s).
 *   4. batch      - the deferrable share, on what is left after caching.
 *   5. commit     - Meterline's committed-use discount on whatever remains.
 *
 * Today's cost includes caching and batch only if the user says they already use
 * them (`alreadyCaching` / `alreadyBatching`). Every comparison before the caching
 * and batch steps is made under those same current practices, so a lever the team
 * already pulls shows zero savings instead of being credited again.
 */

export const LEVERS = ["downgrade", "routing", "caching", "batch", "commit"] as const;
export type Lever = (typeof LEVERS)[number];

/** Meterline's committed-capacity discount: an assumed flat 20% off list price. */
export const COMMIT_DISCOUNT = 0.2;

/**
 * Assumed share of requests that are "easy" enough for a smaller model, per task.
 * These are assumptions, not measurements, and are stated in ARCHITECTURE.md.
 * - classification: most items are unambiguous; the hard ones stay put.
 * - chat / summarisation: a long tail of short or routine requests.
 * - rag / code: fewer easy cases; wrong answers are costly.
 * - agentic: 0. Switching models mid-loop breaks tool-use consistency.
 */
export const ROUTING_SHARE: Record<TaskType, number> = {
  classification: 0.5,
  chat: 0.3,
  summarisation: 0.3,
  rag: 0.2,
  code: 0.15,
  agentic: 0,
};

export interface EngineContext {
  models: readonly Model[];
  tierOf: (modelId: string, task: TaskType) => Tier;
}

/** A slice of the line's traffic sent to one model. Shares sum to 1. */
export interface Allocation {
  model: Model;
  share: number;
}

export interface LeverStep {
  lever: Lever;
  applied: boolean;
  costBefore: number;
  costAfter: number;
  savings: number;
}

export interface ModelOption {
  model: Model;
  tier: Tier;
  /** Cost at list price, no caching or batch. */
  listCost: number;
  /** Cost after downgrade/routing, caching and batch (before Meterline's discount). */
  optimisedCost: number;
}

export interface LineResult {
  line: WorkloadLine;
  currentModel: Model;
  currentTier: Tier;
  currentCost: number;
  allocation: Allocation[];
  steps: LeverStep[];
  optimisedCost: number;
  savings: number;
  /** Up to three cheapest qualifying options, cheapest first. */
  options: ModelOption[];
}

export interface WorkloadResult {
  lines: LineResult[];
  currentCost: number;
  optimisedCost: number;
  savings: number;
  savingsByLever: Record<Lever, number>;
}

function allocationCost(
  line: WorkloadLine,
  allocation: readonly Allocation[],
  options: CostOptions,
): number {
  return allocation.reduce(
    (sum, { model, share }) => sum + share * monthlyCost(line, model, options),
    0,
  );
}

/** Pricing options matching what the team does today. */
function currentPractice(line: WorkloadLine): CostOptions {
  return {
    applyCaching: line.alreadyCaching,
    batchShare: line.alreadyBatching ? line.batchableShare : 0,
  };
}

/** The cheaper same-provider model easy requests would be routed to, if any. */
function routingTarget(line: WorkloadLine, current: Model, ctx: EngineContext): Model | undefined {
  if (ROUTING_SHARE[line.taskType] === 0) return undefined;
  const practice = currentPractice(line);
  const costNow = monthlyCost(line, current, practice);
  return ctx.models
    .filter(
      (m) =>
        m.provider === current.provider &&
        m.id !== current.id &&
        ctx.tierOf(m.id, line.taskType) !== "none" &&
        monthlyCost(line, m, practice) < costNow,
    )
    .sort((a, b) => monthlyCost(line, a, practice) - monthlyCost(line, b, practice))[0];
}

/** How traffic would be split if `model` became the line's main model. */
function allocationFor(
  line: WorkloadLine,
  model: Model,
  current: Model,
  ctx: EngineContext,
): Allocation[] {
  if (model.id !== current.id) return [{ model, share: 1 }];
  const target = routingTarget(line, current, ctx);
  if (!target) return [{ model, share: 1 }];
  const share = ROUTING_SHARE[line.taskType];
  return [
    { model: current, share: 1 - share },
    { model: target, share },
  ];
}

function finalCost(line: WorkloadLine, allocation: readonly Allocation[]): number {
  return allocationCost(line, allocation, {
    applyCaching: true,
    batchShare: line.batchableShare,
  });
}

export function optimizeLine(line: WorkloadLine, ctx: EngineContext): LineResult {
  const current = ctx.models.find((m) => m.id === line.modelId);
  if (!current) throw new Error(`Unknown model: ${line.modelId}`);

  const practice = currentPractice(line);
  const currentCost = monthlyCost(line, current, practice);

  // Candidates: models that meet the quality bar and cost no more under the team's
  // current practices (so the downgrade step can never be a cost increase), plus
  // the current model. Choose the one with the lowest cost after every lever, so a
  // model with great cache pricing can beat one that is cheaper at list price.
  const candidates = ctx.models.filter(
    (m) =>
      m.id === current.id ||
      (meetsRequirement(ctx.tierOf(m.id, line.taskType), line.quality) &&
        monthlyCost(line, m, practice) <= currentCost),
  );

  const ranked = candidates
    .map((model) => {
      const allocation = allocationFor(line, model, current, ctx);
      return { model, allocation, optimisedCost: finalCost(line, allocation) };
    })
    // Cheapest first; at the same cost (to the cent), the higher quality tier wins.
    .sort(
      (a, b) =>
        Math.round(a.optimisedCost * 100) - Math.round(b.optimisedCost * 100) ||
        TIER_RANK[ctx.tierOf(b.model.id, line.taskType)] - TIER_RANK[ctx.tierOf(a.model.id, line.taskType)],
    );

  // Stay on the current model unless an alternative is strictly cheaper (ties
  // would otherwise recommend a pointless migration).
  const stay = ranked.find((r) => r.model.id === current.id)!;
  const best = ranked[0].optimisedCost < stay.optimisedCost ? ranked[0] : stay;

  const main = best.allocation[0].model;
  const costs: Record<Lever, number> = {
    downgrade: monthlyCost(line, main, practice),
    routing: allocationCost(line, best.allocation, practice),
    caching: allocationCost(line, best.allocation, { ...practice, applyCaching: true }),
    batch: finalCost(line, best.allocation),
    commit: 0,
  };
  costs.commit = costs.batch * (1 - COMMIT_DISCOUNT);

  const steps: LeverStep[] = [];
  let before = currentCost;
  for (const lever of LEVERS) {
    // A lever that would not lower the cost is reported as not applied.
    const after = Math.min(before, costs[lever]);
    steps.push({
      lever,
      applied: after < before,
      costBefore: before,
      costAfter: after,
      savings: before - after,
    });
    before = after;
  }

  const optimisedCost = before;
  return {
    line,
    currentModel: current,
    currentTier: ctx.tierOf(current.id, line.taskType),
    currentCost,
    allocation: best.allocation,
    steps,
    optimisedCost,
    savings: currentCost - optimisedCost,
    options: ranked.slice(0, 3).map(({ model, optimisedCost: cost }) => ({
      model,
      tier: ctx.tierOf(model.id, line.taskType),
      listCost: monthlyCost(line, model, LIST_PRICE),
      optimisedCost: cost,
    })),
  };
}

export function optimizeWorkload(
  lines: readonly WorkloadLine[],
  ctx: EngineContext,
): WorkloadResult {
  const results = lines.map((line) => optimizeLine(line, ctx));
  const savingsByLever = Object.fromEntries(LEVERS.map((l) => [l, 0])) as Record<Lever, number>;
  for (const result of results) {
    for (const step of result.steps) savingsByLever[step.lever] += step.savings;
  }
  const currentCost = results.reduce((s, r) => s + r.currentCost, 0);
  const optimisedCost = results.reduce((s, r) => s + r.optimisedCost, 0);
  return {
    lines: results,
    currentCost,
    optimisedCost,
    savings: currentCost - optimisedCost,
    savingsByLever,
  };
}
