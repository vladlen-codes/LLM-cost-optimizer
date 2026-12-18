import type { Model } from "@/domain/model";
import type { WorkloadLine } from "@/domain/workload";

/**
 * Pure pricing functions: given a workload line and a model, what does a month cost?
 * No I/O and no AI. Every lever in the optimiser is expressed as a call to
 * `monthlyCost` with different options, so all money math lives here.
 */

/**
 * Assumed steady-state cache hit rate for a repeated prefix. Real hit rates depend
 * on traffic shape and cache TTL; 0.9 assumes steady traffic that keeps the cache
 * warm. Documented in ARCHITECTURE.md.
 */
export const CACHE_HIT_RATE = 0.9;

export type LineVolume = Pick<
  WorkloadLine,
  "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens" | "cachedPrefixShare"
>;

export interface CostOptions {
  /** Price the repeated prefix with the model's cache pricing. */
  applyCaching: boolean;
  /** Fraction of requests sent through the batch API (0..1). */
  batchShare: number;
}

export const LIST_PRICE: CostOptions = { applyCaching: false, batchShare: 0 };

const PER_MILLION = 1_000_000;

/** Input cost of one request in USD, with or without prompt caching. */
function inputCostPerRequest(
  line: LineVolume,
  model: Model,
  cached: boolean,
): number {
  const fullPrice = (line.avgInputTokens * model.inputPerM) / PER_MILLION;
  if (!cached || !model.cache) return fullPrice;

  const prefixTokens = line.avgInputTokens * line.cachedPrefixShare;
  if (prefixTokens < model.cache.minCacheableTokens) return fullPrice;

  const { readPerM, writePerM } = model.cache;
  const prefixPricePerM =
    CACHE_HIT_RATE * readPerM + (1 - CACHE_HIT_RATE) * writePerM;
  const suffixTokens = line.avgInputTokens - prefixTokens;

  return (
    (prefixTokens * prefixPricePerM + suffixTokens * model.inputPerM) /
    PER_MILLION
  );
}

function outputCostPerRequest(line: LineVolume, model: Model): number {
  return (line.avgOutputTokens * model.outputPerM) / PER_MILLION;
}

/** Monthly cost in USD of running `line` entirely on `model`. */
export function monthlyCost(
  line: LineVolume,
  model: Model,
  options: CostOptions = LIST_PRICE,
): number {
  const { applyCaching } = options;
  const batchShare = model.batch ? clampShare(options.batchShare) : 0;

  const output = outputCostPerRequest(line, model);
  const realtimePerRequest =
    inputCostPerRequest(line, model, applyCaching) + output;

  let batchPerRequest = 0;
  if (model.batch && batchShare > 0) {
    const cachedInBatch = applyCaching && model.batch.stacksWithCache;
    batchPerRequest =
      (inputCostPerRequest(line, model, cachedInBatch) + output) *
      (1 - model.batch.discount);
  }

  const batchRequests = line.requestsPerMonth * batchShare;
  const realtimeRequests = line.requestsPerMonth - batchRequests;

  return realtimeRequests * realtimePerRequest + batchRequests * batchPerRequest;
}

function clampShare(share: number): number {
  return Math.min(1, Math.max(0, share));
}
