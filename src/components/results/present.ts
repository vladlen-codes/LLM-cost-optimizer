import type { Model } from "@/domain/model";
import { TIER_RANK, type Tier } from "@/domain/tier";
import type { TaskType } from "@/domain/workload";
import { ROUTING_SHARE, type Lever, type LineResult, type WorkloadResult } from "@/engine/optimize";
import { PROVIDER_LABELS, QUALITY_LABELS, TASK_LABELS } from "@/components/workload/labels";

/**
 * Turns an engine result into what the results page shows. Pure and deterministic:
 * every sentence is a template filled from the numbers, never generated text.
 *
 * Headline savings count only the levers a team can pull on its own (model choice,
 * routing, caching, batch). Meterline's committed-use discount is shown separately,
 * so the free tool never inflates "your savings" with a product you'd have to buy.
 */

export const BIG_SAVINGS_USD = 1_000;
export const SMALL_SAVINGS_USD = 50;
/** Below this share of today's bill, the setup counts as already efficient. */
export const EFFICIENT_SHARE = 0.05;

export const SELF_SERVE_LEVERS = ["downgrade", "routing", "caching", "batch"] as const satisfies readonly Lever[];

export const LEVER_LABELS: Record<Lever, string> = {
  downgrade: "Cheaper model",
  routing: "Routing easy requests",
  caching: "Prompt caching",
  batch: "Batch API",
  commit: "Meterline committed capacity",
};

export const TIER_LABELS: Record<Tier, string> = {
  T1: "Frontier",
  T2: "Strong",
  T3: "Basic",
  none: "Not recommended",
};

const TASK_NOUNS: Record<TaskType, string> = {
  chat: "chat",
  classification: "classification and extraction",
  summarisation: "summarisation",
  code: "code generation",
  rag: "RAG / Q&A",
  agentic: "agentic work",
};

/** How we talk about a tier in a sentence: "is rated Strong for chat". */
function rated(tier: Tier, task: TaskType) {
  return `is rated ${TIER_LABELS[tier]} for ${TASK_NOUNS[task]} on public benchmarks`;
}

/** big: pitch Meterline. efficient: little to gain relative to the bill. small: a real cut, but few dollars. */
export type Verdict = "big" | "normal" | "small" | "efficient";

export interface LeverBar {
  lever: Lever;
  label: string;
  monthly: number;
  selfServe: boolean;
}

export interface OptionView {
  modelId: string;
  modelName: string;
  providerLabel: string;
  tierLabel: string;
  monthlyCost: number;
  savingsVsToday: number;
  tradeoff: string;
  recommended: boolean;
}

export interface LineView {
  id: string;
  title: string;
  taskLabel: string;
  qualityLabel: string;
  currentModelName: string;
  currentTierLabel: string;
  currentCost: number;
  recommendation: string;
  optimisedCost: number;
  savings: number;
  reason: string;
  options: OptionView[];
}

export interface ReportView {
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  savingsShare: number;
  /** Extra monthly saving from Meterline's discount, on top of `optimisedMonthly`. */
  meterlineMonthly: number;
  withMeterlineMonthly: number;
  levers: LeverBar[];
  lines: LineView[];
  verdict: Verdict;
}

function step(line: LineResult, lever: Lever) {
  return line.steps.find((s) => s.lever === lever)!;
}

/** Cost after the self-serve levers, before Meterline's discount. */
function selfServeCost(line: LineResult): number {
  return step(line, "commit").costBefore;
}

function percentOff(before: number, after: number): number {
  return before > 0 ? Math.round((1 - after / before) * 100) : 0;
}

function joinAnd(parts: string[]): string {
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

function extrasClause(line: LineResult): string[] {
  const extras: string[] = [];
  if (step(line, "caching").applied) {
    extras.push(`caching the ${Math.round(line.line.cachedPrefixShare * 100)}% repeated prefix`);
  }
  if (step(line, "batch").applied) {
    extras.push(`batching the ${Math.round(line.line.batchableShare * 100)}% that can wait`);
  }
  return extras;
}

export function recommendationFor(line: LineResult): string {
  const current = line.currentModel;
  const [main, routed] = line.allocation;
  const extras: string[] = [];
  if (step(line, "caching").applied) extras.push("prompt caching");
  if (step(line, "batch").applied) extras.push("the batch API");
  const turnOn = extras.length ? `, turn on ${joinAnd(extras)}` : "";

  if (main.model.id !== current.id) return `Switch to ${main.model.name}${turnOn}`;
  if (routed) return `Keep ${current.name}, route ${Math.round(routed.share * 100)}% to ${routed.model.name}${turnOn}`;
  if (extras.length) return `Keep ${current.name}${turnOn}`;
  return "No change needed";
}

/** One sentence explaining the recommendation, built only from the numbers. */
export function reasonFor(line: LineResult, tierOf: (id: string, task: TaskType) => Tier): string {
  const task = line.line.taskType;
  const current = line.currentModel;
  const [main, routed] = line.allocation;
  const extras = extrasClause(line);
  const tail = extras.length ? `; ${joinAnd(extras)} saves more on top` : "";

  if (main.model.id !== current.id) {
    const off = percentOff(step(line, "downgrade").costBefore, step(line, "downgrade").costAfter);
    return `${main.model.name} ${rated(tierOf(main.model.id, task), task)} and costs ${off}% less than ${current.name} at your volume${tail}.`;
  }
  if (routed) {
    const share = Math.round(ROUTING_SHARE[task] * 100);
    return `Your quality bar keeps ${current.name}, but we assume about ${share}% of ${TASK_NOUNS[task]} requests are easy enough for ${routed.model.name}, which ${rated(tierOf(routed.model.id, task), task)}${tail}.`;
  }
  if (extras.length) {
    return `${current.name} is already the cheapest model that meets your quality bar, so the saving comes from ${joinAnd(extras)}.`;
  }
  return `${current.name} is already the cheapest model that meets your quality bar for ${TASK_NOUNS[task]}, and there is no caching or batch saving to find.`;
}

function tradeoffFor(model: Model, current: Model, task: TaskType, tierOf: (id: string, task: TaskType) => Tier): string {
  if (model.id === current.id) return "No migration: today's model, with caching and batch where they help.";
  const diff = TIER_RANK[tierOf(model.id, task)] - TIER_RANK[tierOf(current.id, task)];
  const quality =
    diff > 0 ? "Higher quality tier than today" : diff === 0 ? "Same quality tier as today" : "Lower tier than today but meets your bar; test on your own prompts first";
  const effort =
    model.provider === current.provider
      ? "same API, so switching is a model-name change"
      : `means moving to ${PROVIDER_LABELS[model.provider]}`;
  return `${quality}; ${effort}.`;
}

export function verdictFor(monthlySavings: number, currentMonthly: number): Verdict {
  if (monthlySavings > BIG_SAVINGS_USD) return "big";
  if (monthlySavings < currentMonthly * EFFICIENT_SHARE) return "efficient";
  if (monthlySavings < SMALL_SAVINGS_USD) return "small";
  return "normal";
}

export function presentReport(
  result: WorkloadResult,
  tierOf: (id: string, task: TaskType) => Tier,
): ReportView {
  const lines: LineView[] = result.lines.map((line, index) => {
    const task = line.line.taskType;
    const optimisedCost = selfServeCost(line);
    const main = line.allocation[0].model;
    return {
      id: line.line.id,
      title: line.line.label ?? `Workload ${index + 1}`,
      taskLabel: TASK_LABELS[task],
      qualityLabel: QUALITY_LABELS[line.line.quality],
      currentModelName: line.currentModel.name,
      currentTierLabel: TIER_LABELS[line.currentTier],
      currentCost: line.currentCost,
      recommendation: recommendationFor(line),
      optimisedCost,
      savings: line.currentCost - optimisedCost,
      reason: reasonFor(line, tierOf),
      options: line.options.map((o) => ({
        modelId: o.model.id,
        modelName: o.model.name,
        providerLabel: PROVIDER_LABELS[o.model.provider],
        tierLabel: TIER_LABELS[o.tier],
        monthlyCost: o.optimisedCost,
        savingsVsToday: line.currentCost - o.optimisedCost,
        tradeoff: tradeoffFor(o.model, line.currentModel, task, tierOf),
        recommended: o.model.id === main.id,
      })),
    };
  });

  const currentMonthly = result.currentCost;
  const optimisedMonthly = lines.reduce((s, l) => s + l.optimisedCost, 0);
  const monthlySavings = currentMonthly - optimisedMonthly;

  return {
    currentMonthly,
    optimisedMonthly,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    savingsShare: currentMonthly > 0 ? monthlySavings / currentMonthly : 0,
    meterlineMonthly: result.savingsByLever.commit,
    withMeterlineMonthly: result.optimisedCost,
    levers: (["downgrade", "routing", "caching", "batch", "commit"] as const).map((lever) => ({
      lever,
      label: LEVER_LABELS[lever],
      monthly: result.savingsByLever[lever],
      selfServe: lever !== "commit",
    })),
    lines,
    verdict: verdictFor(monthlySavings, currentMonthly),
  };
}
