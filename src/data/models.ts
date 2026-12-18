import type { Model, Provider, SizeClass } from "@/domain/model";

/**
 * The model catalogue the engine prices against.
 *
 * Every entry comes from the provider's official pricing page and has a matching
 * line in PRICING_SOURCES.md. `src/data/models.test.ts` validates every entry
 * against ModelSchema and checks provider/size coverage.
 *
 * Conventions:
 * - Prices are USD per 1M tokens, list price, standard (synchronous) tier.
 * - `cache.writePerM` is the total price of writing a token to cache. Providers
 *   with no write surcharge use the normal input price.
 * - Where the docs give a shortest-TTL and a longer-TTL write price, we use the
 *   shortest (Anthropic 5m, OpenAI 30m).
 * - `cache: null` / `batch: null` means the provider does not offer it for this
 *   model, or does not publish a price for it. We never assume a discount.
 */

export const PRICES_CHECKED_ON = "2026-12-18";

const OPENAI_PRICING = "https://developers.openai.com/api/docs/pricing";
const OPENAI_CACHING = "https://developers.openai.com/api/docs/guides/prompt-caching";
const OPENAI_BATCH = "https://developers.openai.com/api/docs/guides/batch";

const ANTHROPIC_PRICING = "https://platform.claude.com/docs/en/about-claude/pricing";
const ANTHROPIC_CACHING =
  "https://platform.claude.com/docs/en/build-with-claude/prompt-caching";

const GOOGLE_PRICING = "https://aistudio.google.com/docs/pricing";
const GOOGLE_CACHING = "https://aistudio.google.com/docs/caching";
const GOOGLE_BATCH = "https://aistudio.google.com/docs/batch-api";

const MISTRAL_PRICING = "https://docs.mistral.ai/inference/pricing";
const MISTRAL_CACHING =
  "https://docs.mistral.ai/inference/conversations/advanced/prompt-caching";
const MISTRAL_BATCH = "https://docs.mistral.ai/capabilities/batch/";

const DEEPSEEK_PRICING = "https://api-docs.deepseek.com/quick_start/pricing";
const DEEPSEEK_CACHING = "https://api-docs.deepseek.com/guides/kv_cache";

const GROQ_PRICING = "https://console.groq.com/docs/models";
const GROQ_CACHING = "https://console.groq.com/docs/prompt-caching";
const GROQ_BATCH = "https://console.groq.com/docs/batch";

const OPENAI_BATCH_TERMS = { discount: 0.5, stacksWithCache: true, sourceUrl: OPENAI_BATCH };
const ANTHROPIC_BATCH_TERMS = { discount: 0.5, stacksWithCache: true, sourceUrl: ANTHROPIC_PRICING };
const GOOGLE_BATCH_TERMS = { discount: 0.5, stacksWithCache: true, sourceUrl: GOOGLE_BATCH };
// Mistral does not say whether cache discounts apply to batch: assume they don't.
const MISTRAL_BATCH_TERMS = { discount: 0.5, stacksWithCache: false, sourceUrl: MISTRAL_BATCH };
// "The batch discount does not stack with prompt caching discounts."
const GROQ_BATCH_TERMS = { discount: 0.5, stacksWithCache: false, sourceUrl: GROQ_BATCH };

export const MODELS: readonly Model[] = [
  // ── OpenAI ─────────────────────────────────────────────────────────────
  // Short-context (≤272K input) rates. Cache write = 30-minute lifetime (1.25×).
  {
    id: "openai/gpt-6.3-astra",
    provider: "openai",
    name: "GPT-6.3 Astra",
    sizeClass: "flagship",
    inputPerM: 8,
    outputPerM: 40,
    cache: { readPerM: 0.4, writePerM: 10, minCacheableTokens: 1024, sourceUrl: OPENAI_CACHING },
    batch: OPENAI_BATCH_TERMS,
    sourceUrl: OPENAI_PRICING,
    checkedOn: PRICES_CHECKED_ON,
  },
  {
    id: "openai/gpt-6.2-sol",
    provider: "openai",
    name: "GPT-6.2 Sol",
    sizeClass: "mid",
    inputPerM: 2,
    outputPerM: 10,
    cache: { readPerM: 0.1, writePerM: 2.5, minCacheableTokens: 1024, sourceUrl: OPENAI_CACHING },
    batch: OPENAI_BATCH_TERMS,
    sourceUrl: OPENAI_PRICING,
    checkedOn: PRICES_CHECKED_ON,
  },
  {
    id: "openai/gpt-6-luna",
    provider: "openai",
    name: "GPT-6 Luna",
    sizeClass: "small",
    inputPerM: 0.1,
    outputPerM: 0.5,
    cache: { readPerM: 0.01, writePerM: 0.125, minCacheableTokens: 1024, sourceUrl: OPENAI_CACHING },
    batch: OPENAI_BATCH_TERMS,
    sourceUrl: OPENAI_PRICING,
    checkedOn: PRICES_CHECKED_ON,
  },

  // ── Anthropic ──────────────────────────────────────────────────────────
  // Cache write = 5-minute TTL (1.25×). Minimum cacheable prompt: 512 tokens.
  {
    id: "anthropic/claude-opus-5-5",
    provider: "anthropic",
    name: "Claude Opus 5.5",
    sizeClass: "flagship",
    inputPerM: 4,
    outputPerM: 20,
    cache: { readPerM: 0.2, writePerM: 5, minCacheableTokens: 512, sourceUrl: ANTHROPIC_CACHING },
    batch: ANTHROPIC_BATCH_TERMS,
    sourceUrl: ANTHROPIC_PRICING,
    checkedOn: PRICES_CHECKED_ON,
  },
  {
    id: "anthropic/claude-sonnet-5-5",
    provider: "anthropic",
    name: "Claude Sonnet 5.5",
    sizeClass: "mid",
    inputPerM: 2,
    outputPerM: 10,
    cache: { readPerM: 0.1, writePerM: 2.5, minCacheableTokens: 512, sourceUrl: ANTHROPIC_CACHING },
    batch: ANTHROPIC_BATCH_TERMS,
    sourceUrl: ANTHROPIC_PRICING,
    checkedOn: PRICES_CHECKED_ON,
  },
  {
    // Prompts over 100K tokens are billed at 5× these rates. Not modelled yet.
    id: "anthropic/claude-haiku-5-5",
    provider: "anthropic",
    name: "Claude Haiku 5.5",
    sizeClass: "small",
    inputPerM: 0.1,
    outputPerM: 0.5,
    cache: { readPerM: 0.01, writePerM: 0.125, minCacheableTokens: 512, sourceUrl: ANTHROPIC_CACHING },
    batch: ANTHROPIC_BATCH_TERMS,
    sourceUrl: ANTHROPIC_PRICING,
    checkedOn: PRICES_CHECKED_ON,
  },

  // ── Google (Gemini) ────────────────────────────────────────────────────
  // Implicit caching: automatic, no write surcharge (until 2027-01-12 for Gemini 4),
  // no storage fee. Prices current through 2026-12-31; Flash prices double on 2027-01-01.
  {
    id: "google/gemini-4-carbon",
    provider: "google",
    name: "Gemini 4 Carbon",
    sizeClass: "flagship",
    inputPerM: 4,
    outputPerM: 20,
    cache: { readPerM: 0.2, writePerM: 4, minCacheableTokens: 4096, sourceUrl: GOOGLE_CACHING },
    batch: GOOGLE_BATCH_TERMS,
    sourceUrl: GOOGLE_PRICING,
    checkedOn: PRICES_CHECKED_ON,
  },
  {
    id: "google/gemini-3.8-flash",
    provider: "google",
    name: "Gemini 3.8 Flash",
    sizeClass: "mid",
    inputPerM: 0.75,
    outputPerM: 3.75,
    cache: { readPerM: 0.075, writePerM: 0.75, minCacheableTokens: 4096, sourceUrl: GOOGLE_CACHING },
    batch: GOOGLE_BATCH_TERMS,
    sourceUrl: GOOGLE_PRICING,
    checkedOn: PRICES_CHECKED_ON,
  },
  {
    // VERIFY: read from a summary of the page, not verbatim. Minimum cacheable
    // tokens not stated for this model; 4096 (the Gemini 3.x value) is assumed.
    id: "google/gemini-3.5-flash-lite",
    provider: "google",
    name: "Gemini 3.5 Flash-Lite",
    sizeClass: "small",
    inputPerM: 0.3,
    outputPerM: 2.5,
    cache: { readPerM: 0.03, writePerM: 0.3, minCacheableTokens: 4096, sourceUrl: GOOGLE_CACHING },
    batch: GOOGLE_BATCH_TERMS,
    sourceUrl: GOOGLE_PRICING,
    checkedOn: PRICES_CHECKED_ON,
  },

  // ── Mistral ────────────────────────────────────────────────────────────
  // Caching is opt-in (prompt_cache_key), 64-token blocks, no write charge stated.
  // Only models with a cached price on the pricing table get cache pricing.
  {
    id: "mistral/mistral-large-4",
    provider: "mistral",
    name: "Mistral Large 4",
    sizeClass: "flagship",
    inputPerM: 0.7,
    outputPerM: 2.1,
    cache: { readPerM: 0.07, writePerM: 0.7, minCacheableTokens: 64, sourceUrl: MISTRAL_CACHING },
    batch: MISTRAL_BATCH_TERMS,
    sourceUrl: MISTRAL_PRICING,
    checkedOn: PRICES_CHECKED_ON,
  },
  {
    id: "mistral/mistral-small-4",
    provider: "mistral",
    name: "Mistral Small 4",
    sizeClass: "mid",
    inputPerM: 0.15,
    outputPerM: 0.6,
    cache: null,
    batch: MISTRAL_BATCH_TERMS,
    sourceUrl: MISTRAL_PRICING,
    checkedOn: PRICES_CHECKED_ON,
  },
  {
    id: "mistral/ministral-3-3b",
    provider: "mistral",
    name: "Ministral 3 (3B)",
    sizeClass: "small",
    inputPerM: 0.1,
    outputPerM: 0.1,
    cache: null,
    batch: MISTRAL_BATCH_TERMS,
    sourceUrl: MISTRAL_PRICING,
    checkedOn: PRICES_CHECKED_ON,
  },

  // ── DeepSeek ───────────────────────────────────────────────────────────
  // Peak-hour rates (off-peak is half). Peak never overstates savings from moving
  // TO DeepSeek, but overstates current spend for users already ON it (they then
  // see no recommendation to switch away, which is the safe failure). Caching is automatic, no write
  // or storage charge, so a cache write costs the cache-miss input price.
  // Only two models are offered, so there is no mid-tier (see KNOWN_GAPS).
  {
    id: "deepseek/deepseek-v4-pro",
    provider: "deepseek",
    name: "DeepSeek V4 Pro",
    sizeClass: "flagship",
    inputPerM: 1.32,
    outputPerM: 3.96,
    cache: { readPerM: 0.044, writePerM: 1.32, minCacheableTokens: 0, sourceUrl: DEEPSEEK_CACHING },
    batch: null,
    sourceUrl: DEEPSEEK_PRICING,
    checkedOn: PRICES_CHECKED_ON,
  },
  {
    id: "deepseek/deepseek-flash",
    provider: "deepseek",
    name: "DeepSeek V4.1 Flash",
    sizeClass: "small",
    inputPerM: 0.3,
    outputPerM: 1.2,
    cache: { readPerM: 0.006, writePerM: 0.3, minCacheableTokens: 0, sourceUrl: DEEPSEEK_CACHING },
    batch: null,
    sourceUrl: DEEPSEEK_PRICING,
    checkedOn: PRICES_CHECKED_ON,
  },

  // ── Groq (hosted open-weight) ──────────────────────────────────────────
  // Caching only on gpt-oss models: 50% off cache hits, no write charge.
  // Minimum cacheable length is "128 to 1024 depending on model"; 1024 assumed.
  // Llama models on Groq are "Contact Sales" (no public price), so they are excluded.
  {
    id: "groq/qwen/qwen3.8-27b",
    provider: "groq",
    name: "Qwen 3.8 27B (Groq)",
    sizeClass: "flagship",
    inputPerM: 0.8,
    outputPerM: 4,
    cache: null,
    batch: null, // not on Groq's batch-eligible model list
    sourceUrl: GROQ_PRICING,
    checkedOn: PRICES_CHECKED_ON,
  },
  {
    id: "groq/openai/gpt-oss-120b",
    provider: "groq",
    name: "gpt-oss-120b (Groq)",
    sizeClass: "mid",
    inputPerM: 0.33,
    outputPerM: 0.71,
    cache: { readPerM: 0.165, writePerM: 0.33, minCacheableTokens: 1024, sourceUrl: GROQ_CACHING },
    batch: GROQ_BATCH_TERMS,
    sourceUrl: GROQ_PRICING,
    checkedOn: PRICES_CHECKED_ON,
  },
  {
    id: "groq/openai/gpt-oss-20b",
    provider: "groq",
    name: "gpt-oss-20b (Groq)",
    sizeClass: "small",
    inputPerM: 0.17,
    outputPerM: 0.36,
    cache: { readPerM: 0.085, writePerM: 0.17, minCacheableTokens: 1024, sourceUrl: GROQ_CACHING },
    batch: GROQ_BATCH_TERMS,
    sourceUrl: GROQ_PRICING,
    checkedOn: PRICES_CHECKED_ON,
  },
];

/**
 * Size classes a provider does not offer, with the reason. The coverage test
 * accepts these gaps instead of failing, so each one is a documented decision.
 */
export const KNOWN_GAPS: Partial<Record<Provider, Partial<Record<SizeClass, string>>>> = {
  deepseek: {
    mid: "DeepSeek's pricing page lists only two models (V4 Pro and V4.1 Flash) as of 2026-12-18.",
  },
};

export function getModel(id: string): Model | undefined {
  return MODELS.find((m) => m.id === id);
}
