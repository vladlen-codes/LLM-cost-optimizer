# Pricing sources

Every price used by the cost engine (`src/data/models.ts`), with the official URL and the date it was checked.
All prices are USD per 1M tokens, list price, standard (synchronous) tier, unless stated.

## OpenAI
Short-context rates (≤272K input tokens).
- gpt-6.3-astra: input $8.00 / output $40.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- gpt-6.2-sol: input $2.00 / output $10.00 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- gpt-6-luna: input $0.10 / output $0.50 per 1M tokens — https://developers.openai.com/api/docs/pricing — checked 2026-12-18
- Prompt caching (30-minute write / read): gpt-6.3-astra $10.00 / $0.40; gpt-6.2-sol $2.50 / $0.10; gpt-6-luna $0.125 / $0.01 per 1M tokens. Minimum cacheable prefix 1,024 tokens — https://developers.openai.com/api/docs/guides/prompt-caching — checked 2026-12-18
- Batch API: 50% off input and output; the batch price table includes cached-input rates at 50% off, so caching and batch stack — https://developers.openai.com/api/docs/guides/batch — checked 2026-12-18

## Anthropic
- claude-opus-5-5: input $4.00 / output $20.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- claude-sonnet-5-5: input $2.00 / output $10.00 per 1M tokens — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- claude-haiku-5-5: input $0.10 / output $0.50 per 1M tokens (prompts ≤100K tokens; above that $0.50 / $2.50, not modelled) — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18
- Prompt caching (5-minute write / read): Opus 5.5 $5.00 / $0.20; Sonnet 5.5 $2.50 / $0.10; Haiku 5.5 $0.125 / $0.01 per 1M tokens. Minimum cacheable prompt 512 tokens — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — checked 2026-12-18
- Batch API: 50% off input and output; "Batch API and prompt caching discounts can be combined" — https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-18

## Google (Gemini)
Paid tier, prices valid through 2026-12-31. Gemini 3.8 Flash doubles on 2027-01-01 ($1.50 / $7.50, cache read $0.15).
- gemini-4-carbon: input $4.00 / output $20.00 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-18
- gemini-3.8-flash: input $0.75 / output $3.75 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-18
- gemini-3.5-flash-lite: input $0.30 / output $2.50 per 1M tokens — https://aistudio.google.com/docs/pricing — checked 2026-12-18 (TO VERIFY by hand)
- Prompt caching (implicit; write / read): no write surcharge today, so write = input price. Reads: gemini-4-carbon $0.20, gemini-3.8-flash $0.075, gemini-3.5-flash-lite $0.03 per 1M tokens. Minimum 4,096 input tokens. Gemini 4 writes become 1.25× input from 2027-01-12 — https://aistudio.google.com/docs/caching — checked 2026-12-18
- Batch API: 50% of standard cost; batch tables list discounted cache rates — https://aistudio.google.com/docs/batch-api — checked 2026-12-18

## Mistral
- mistral-large-4: input $0.70 / output $2.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
- mistral-small-4: input $0.15 / output $0.60 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
- ministral-3-3b: input $0.10 / output $0.10 per 1M tokens — https://docs.mistral.ai/inference/pricing — checked 2026-12-18
- Prompt caching (write / read): Mistral Large 4 $0.70 / $0.07 per 1M tokens (no write charge stated). No cached price listed for Small 4 or Ministral 3, so no caching savings are claimed for them — https://docs.mistral.ai/inference/conversations/advanced/prompt-caching — checked 2026-12-18
- Batch API: 50% off; stacking with caching not stated, so assumed not to stack — https://docs.mistral.ai/capabilities/batch/ — checked 2026-12-18

## DeepSeek
Peak-hour rates. Off-peak (all hours except 01:00–04:00 and 06:00–10:00 UTC on weekdays) is half price.
- deepseek-v4-pro: input $1.32 (cache miss) / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
- deepseek-flash (DeepSeek-V4.1-Flash): input $0.30 (cache miss) / output $1.20 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-18
- Prompt caching (write / read): automatic, no write or storage charge, so write = cache-miss price. Reads: deepseek-v4-pro $0.044, deepseek-flash $0.006 per 1M tokens — https://api-docs.deepseek.com/guides/kv_cache — checked 2026-12-18
- Batch API: none offered.

## Groq (hosted open-weight)
- qwen/qwen3.8-27b: input $0.80 / output $4.00 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-18
- openai/gpt-oss-120b: input $0.33 / output $0.71 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-18
- openai/gpt-oss-20b: input $0.17 / output $0.36 per 1M tokens — https://console.groq.com/docs/models — checked 2026-12-18
- Prompt caching (write / read): gpt-oss models only. No write charge; 50% off cache hits: gpt-oss-120b $0.33 / $0.165, gpt-oss-20b $0.17 / $0.085 per 1M tokens (read prices derived from the 50% rule) — https://console.groq.com/docs/prompt-caching — checked 2026-12-18
- Batch API: 50% off; does not stack with caching. Not available for qwen3.8-27b — https://console.groq.com/docs/batch — checked 2026-12-18
- Llama 3.3 70B and Llama 3.1 8B are "Contact Sales" on Groq (no public price), so they are not in the catalogue.
