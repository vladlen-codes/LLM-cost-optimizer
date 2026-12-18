# Landing copy

<!-- DRAFT: the hero and CTA below are live on the home page (src/app/page.tsx). If you change them here, change them there. -->

## Hero

**Headline** (7 words):
> What should your LLM bill actually be?

**Subheadline** (22 words):
> Describe your workload in plain English. Get cheaper models that meet your quality bar, plus the caching and batch discounts you're missing.

## Primary CTA

> **Check my bill: free, no signup**

The button jumps to the plain-English box. The form's own submit button says **"Show my savings"**. We ask for an email only after the results are on screen.

## Social proof (MOCKED: placeholder quotes, not real customers)

> **[MOCKED]** "We'd been sending ticket tagging to our most expensive model for a year. Switched in an afternoon; the bill dropped by two thirds." — Engineering lead, Series A support-software company

> **[MOCKED]** "The first calculator that told me my setup was already fine instead of inventing a number." — Founder, seed-stage legal-tech startup

> **[MOCKED]** 1,200+ workloads priced · 6 providers · 17 models · every price linked to its source

Before launch, replace these with real quotes (with permission) from the people in CUSTOMER_CONVERSATIONS.md, or remove the block.

## FAQ

**Is my data stored?**
Not unless you choose. Your workload stays in your browser (so a reload doesn't lose it) and the costs are calculated there. If you use the plain-English box, your description is sent to Anthropic's API to fill in the form; we don't store or log the text. We save a report only when you create a share link or leave your email. The shared page shows models, volumes, workload names and savings, never your email or company. Your email is used to send the report and, if you asked, to follow up. Nothing else.

**How accurate is this?**
The prices are exact: every one comes from the provider's official pricing page, with the date we checked it (see PRICING_SOURCES.md). The savings are estimates, as good as the numbers you put in. Token counts are usually the biggest source of error, so take them from your provider's usage dashboard if you can. The quality tiers come from public benchmarks, which measure general ability, not your prompts. Test a recommended model on a sample of your own traffic before switching.

**How do you decide a cheaper model is "good enough"?**
For each task type (chat, classification, summarisation, code, RAG, agentic), every model is placed in a quality tier using public benchmarks and provider documentation, with links in MODEL_TIERS.md. We only recommend models whose tier meets the requirement you picked. If you choose "must stay frontier", we never suggest a smaller model.

**You're built by Meterline. Aren't you just steering me to them?**
The headline savings only count changes you can make yourself, for free: switching models, routing, caching and batch. Meterline's discount is shown separately. If your setup is already efficient, we say so, and we only mention Meterline when there's over $1,000 a month to save.

**Do I have to change providers?**
No. Each workload shows the top three options with their trade-offs. Often the best option is the same provider's smaller model, or turning on caching and batch for the model you already use.
