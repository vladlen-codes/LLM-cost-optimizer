# Dev log

Technical log of what was built, in the order the system depends on it, and why. The day-by-day account (hours, blockers) is in [BUILD_LOG.md](BUILD_LOG.md); reflections are in [RETRO.md](RETRO.md).

<!-- TODO (you): add dates and commit hashes to each entry from your own history. Git currently has two commits (2026-12-18: "Initial commit", "Final files"). -->

## 1. Domain model and catalogue

- `src/domain/workload.ts`: one Zod `WorkloadSchema` for a workload line (model, requests/month, input/output tokens, task type, quality bar, cached-prefix share, batchable share, "already caching/batching"). Every input path (manual form, AI intake, API bodies) goes through it.
- `src/data/models.ts`: price catalogue for OpenAI, Anthropic, Google, Mistral and Groq, with cache read/write rates, minimum cacheable prefix and batch rules. Each price is traced in [PRICING_SOURCES.md](PRICING_SOURCES.md).
- `src/data/tiers.ts`: one quality tier per model per task type, sourced in [MODEL_TIERS.md](MODEL_TIERS.md).
- Tests check that catalogue entries match the schema, ids are unique, cache reads are cheaper than input, and every model has a tier for every task.

## 2. Cost engine

- `src/engine/pricing.ts`: list-price cost per line, plus caching (applied to the prefix only, respecting each provider's minimum) and batch (applied to the batchable share only, with each provider's rule on whether it stacks with caching).
- `src/engine/optimize.ts`: levers in a fixed order: downgrade → routing → caching → batch → commit. Each lever starts from the cost the previous one left, so the per-lever savings add up exactly to the total.
- Decision: candidate models are ranked by cost *after* caching and batch, not list price. Otherwise a model with dear input but cheap cache reads loses on long-prefix workloads it should win.
- Decision: the 20% commit discount is shown separately and never counted in the headline savings.
- Invariant test runs every real model × task × quality × current-practice combination (1,224 cases) and checks that savings never double-count.

## 3. Form and results

- `src/components/workload/`: form with friendly number parsing ("40k", "1.5M"), percent → fraction conversion, errors keyed by line and field, and the draft saved in localStorage (versioned; corrupt or old drafts are ignored).
- The engine runs in the browser, so estimates are instant and cost nothing to serve.
- `src/components/results/present.ts`: turns numbers into template sentences and a verdict (Meterline pitch above $1,000/mo saving; "already efficient" under 5% of the bill; "small savings" under $50). No results text is written by an LLM.
- Lever chart is plain HTML bars: no chart library, to keep the JavaScript small.

## 4. AI intake

- `POST /api/intake`: plain-English description (≤ 2,000 chars) → structured workload lines via Claude structured output (`src/intake/schema.ts`, prompt in `src/intake/prompt.ts`, documented in [PROMPTS.md](PROMPTS.md)).
- The model list in the prompt is generated from the catalogue, so the LLM can't name a model the engine can't price.
- `sanitizeIntake` range-checks every value; anything out of range or unknown becomes "Needs your input". Guessed fields come back as "AI guess" badges. Nothing is priced until the user submits the form.
- Failures (timeout, refusal, truncated output, schema failure, no workload, cap hit, switched off) each return a typed error, and the manual form keeps working.

## 5. Cost and abuse controls

- `src/server/limits.ts`: per-IP limits (intake 5/min and 20/day; leads 3/min and 10/day; reports 10/min and 60/day).
- Daily spend cap for the intake: each call reserves its worst-case cost before running and settles to the real cost from `usage` afterwards. The cap defaults to $4 and is clamped to at most $5 in code.
- In production without Upstash the endpoints fail closed, because per-instance memory can't bound total spend.
- Lead form has a honeypot and a per-address email limit (3/day, keyed by a hash).

## 6. Shareable reports and lead capture

- `POST /api/reports`: the server re-runs the engine on the submitted workload and stores the result under a random 12-character base-62 id. Numbers sent by the browser are ignored.
- `/r/[id]`: renders the stored snapshot with the same `ResultsView`, plus Open Graph / X cards and a generated 1200×630 image. Reports never change, so the read is cached (`"use cache"`, `cacheLife("max")`).
- `POST /api/leads`: email and optional fields go in a separate table that points to the report. The reports table has no email or company column, so a public page can't leak them. Confirmation email goes out via Resend.
- `db/schema.sql`: Postgres schema for Neon.

## 7. Docs and go-to-market

- Engineering: [ARCHITECTURE.md](ARCHITECTURE.md), [TESTS.md](TESTS.md), [PRICING_SOURCES.md](PRICING_SOURCES.md), [MODEL_TIERS.md](MODEL_TIERS.md), [PROMPTS.md](PROMPTS.md).
- Business: [GTM.md](GTM.md), [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md), [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md), [LANDING_COPY.md](LANDING_COPY.md), [METRICS.md](METRICS.md).

## Open items

- [ ] Fill in BUILD_LOG.md, RETRO.md and PROMPTS.md → "What I tried that didn't work" from your own week.
- [ ] Add the deployed URL, demo video and screenshots to README.md.
- [ ] Verify the gemini-3.5-flash-lite price by hand (marked TO VERIFY in PRICING_SOURCES.md).
- [ ] Add `.gitignore` and untrack `node_modules/`.
- [ ] Add `.env.example` (README's quick start copies it).
- [ ] Add `.github/workflows/ci.yml` (TESTS.md says CI runs lint, type-check and tests on every push).
