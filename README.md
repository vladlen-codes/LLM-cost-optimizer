# LLM Cost Optimizer

<!-- TODO (you): replace the working name everywhere once you pick one; see LANDING_COPY.md. -->

A free tool for engineers and founders paying for LLM APIs. Describe your workloads in plain English or in a form. It shows what you spend today, which cheaper models still meet your quality bar for each task, and how much prompt caching, batch pricing and routing would save, with every price and quality tier traced to a public source. Built as a Round 1 take-home for Meterline (a fictional company): teams with big, inefficient bills are offered a call; everyone gets an honest answer and a shareable report.

**Live:** <!-- TODO: deployed URL -->
**Demo video:** <!-- TODO: link -->

## Screenshots

<!-- TODO: add after deploying. Suggested: docs/screenshots/intake.png (plain-English intake with AI-guess badges),
     results.png (headline + lever chart), line-card.png (per-line comparison), share-card.png (OG image). -->

## Quick start

Requires Node 22.

```bash
npm ci
cp .env.example .env.local   # every variable is optional locally
npm run dev                  # http://localhost:3000
```

Without any environment variables the app runs fully: the manual form, results, sharing and lead capture use in-memory storage, and the AI intake says it is switched off.

| Variable | Needed for | Notes |
|---|---|---|
| `ANTHROPIC_API_KEY` | AI intake | Without it the intake is off and the form still works |
| `INTAKE_MODEL` | AI intake | Default `claude-opus-5-5`; must have a price in `src/data/models.ts` |
| `INTAKE_DAILY_CAP_USD` | AI intake | Default 4, clamped to at most 5 in code |
| `INTAKE_ENABLED` | AI intake | `false` switches the intake off without removing the key |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Production | Rate limits and the spend cap; without them in production the APIs fail closed |
| `DATABASE_URL` | Production | Neon Postgres; run `db/schema.sql` once |
| `RESEND_API_KEY`, `EMAIL_FROM` | Confirmation email | Without them leads are saved and the visitor is told no email was sent |
| `SITE_URL` | Production | Public origin for email links and social cards; on Vercel falls back to the production domain |

Checks (the same ones CI runs on every push to `main`):

```bash
npm run lint
npm run typecheck   # generates Next's route types first
npm test            # see TESTS.md
```

### Deploy (Vercel)

1. Create a Neon database and run `db/schema.sql` in its SQL editor.
2. Create an Upstash Redis database (free tier).
3. Create a Resend API key and verify a sending domain.
4. Import the repo in Vercel, set the variables above, and deploy.

## Decisions

1. **The LLM only fills the form; it never prices anything.** Extraction from free text is what an LLM is good at. Picking a model, applying discounts and adding up savings must be reproducible and testable, so it's plain TypeScript with 150+ tests. The LLM's output passes the same schema as the manual form, and the user reviews it (guesses are badged) before anything is calculated. *Cost:* the intake can't answer "is my workload a good fit for Haiku?"; that's the engine's job, from published benchmarks.

2. **Levers in a fixed order, each starting from what the last one left.** Downgrade → routing → caching → batch → commit. Downgrade goes first because caching savings on a model you're replacing aren't real. Telescoping makes the lever bars add up exactly to the total. *Cost:* a lever's number depends on the order. "Caching saves $17" means "after switching models", which the results page explains in the Method section.

3. **Pick models by cost after all levers, not by list price.** A model with expensive input but cheap cache reads can be the cheapest option for a long-prefix workload. Ranking by list price would hide it. Ties to the cent go to the higher quality tier. *Cost:* the comparison table is harder to sanity-check by eye, so every row shows tier and trade-off.

4. **Meterline's 20% discount is never in the headline savings.** The headline counts only what a team can do on its own. Meterline is shown as a separate tile and bar, and pitched only above $1,000/month of savings. Under 5% of the bill or under $50 the page says there's little to gain and offers a price-drop alert instead. *Cost:* smaller headline numbers for Meterline's own lead magnet. I think trust is the product here; a tool that inflates savings gets screenshotted for the wrong reasons.

5. **A strong intake model with a hard dollar cap, not a cheap model with no cap.** Intake runs on Claude Opus 5.5 at low effort because a bad extraction wastes the user's time and they have to fix every field. Each call reserves its worst-case cost against a daily cap (≤ $5, enforced in code) before running. Without a shared counter store in production the endpoint refuses to run. *Cost:* only ~240 typical intakes a day fit in $4. The model is one env var away from Haiku if traffic grows (see ARCHITECTURE.md).

6. **Shared reports are server-computed snapshots, with leads kept in a separate table.** The browser sends only the workload; the server re-runs the engine, so nobody can publish a "Meterline says I'll save $1B" page. The report table has no email or company column at all, so the public page has nothing to leak. *Cost:* snapshots go stale when prices change, so each page shows the date the prices were checked.

## Repository map

| Path | What |
|---|---|
| `src/engine/` | Pricing and the optimiser (pure functions) |
| `src/data/` | Model catalogue with prices and quality tiers (mirrors `PRICING_SOURCES.md` and `MODEL_TIERS.md`) |
| `src/intake/` | Intake prompt, output schema, validation and the API call |
| `src/components/` | Form, results, share link and lead form |
| `src/app/` | Pages, API routes, the share page and its OG image |
| `src/server/` | Rate limits, spend cap, database and email (server-only) |
| `db/schema.sql` | Postgres schema |

## Docs

[ARCHITECTURE](ARCHITECTURE.md) · [DEVLOG](DEVLOG.md) · [BUILD_LOG](BUILD_LOG.md) · [RETRO](RETRO.md) · [TESTS](TESTS.md) · [PRICING_SOURCES](PRICING_SOURCES.md) · [MODEL_TIERS](MODEL_TIERS.md) · [PROMPTS](PROMPTS.md) · [GTM](GTM.md) · [UNIT_ECONOMICS](UNIT_ECONOMICS.md) · [CUSTOMER_CONVERSATIONS](CUSTOMER_CONVERSATIONS.md) · [LANDING_COPY](LANDING_COPY.md) · [METRICS](METRICS.md)

## AI tools

Built with help from Claude Code. How I used it, and where I didn't trust it, is in RETRO.md.
