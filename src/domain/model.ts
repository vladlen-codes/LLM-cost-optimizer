import { z } from "zod";

export const PROVIDERS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
] as const;
export const ProviderSchema = z.enum(PROVIDERS);
export type Provider = z.infer<typeof ProviderSchema>;

/** Where the model sits in its provider's lineup. The brief requires all three per provider. */
export const SIZE_CLASSES = ["flagship", "mid", "small"] as const;
export type SizeClass = (typeof SIZE_CLASSES)[number];

const UsdPerMillion = z.number().min(0);
const IsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "expected YYYY-MM-DD");

export const CachePricingSchema = z.object({
  /** Price per 1M tokens read from cache. */
  readPerM: UsdPerMillion,
  /**
   * Price per 1M tokens written to cache. Providers with automatic caching and no
   * write premium (write billed as normal input) set this equal to the input price.
   */
  writePerM: UsdPerMillion,
  /** Prefixes shorter than this are not cached by the provider. */
  minCacheableTokens: z.number().int().min(0),
  sourceUrl: z.url(),
});
export type CachePricing = z.infer<typeof CachePricingSchema>;

export const BatchPricingSchema = z.object({
  /** Fractional discount on list price for batched requests, e.g. 0.5 for 50% off. */
  discount: z.number().gt(0).lt(1),
  /** Whether cache discounts still apply to batched requests. */
  stacksWithCache: z.boolean(),
  sourceUrl: z.url(),
});
export type BatchPricing = z.infer<typeof BatchPricingSchema>;

export const ModelSchema = z.object({
  id: z.string().min(1),
  provider: ProviderSchema,
  name: z.string().min(1),
  sizeClass: z.enum(SIZE_CLASSES),
  inputPerM: UsdPerMillion,
  outputPerM: UsdPerMillion,
  /** null when the provider offers no prompt caching for this model. */
  cache: CachePricingSchema.nullable(),
  /** null when the provider offers no batch API for this model. */
  batch: BatchPricingSchema.nullable(),
  sourceUrl: z.url(),
  checkedOn: IsoDate,
});
export type Model = z.infer<typeof ModelSchema>;
