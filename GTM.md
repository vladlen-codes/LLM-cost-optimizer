# Go-to-market

<!-- DRAFT: every claim marked (assumption) should be checked against CUSTOMER_CONVERSATIONS.md and rewritten in your own words before submitting. You will be asked to defend this in the interview. -->

## Target user

**The engineering lead or CTO at a seed-to-Series-A software company (10–60 people) that shipped an LLM feature 6–18 months ago and now spends $3,000–$30,000 a month on LLM APIs.**

They picked the newest frontier model at launch because the demo had to work, and never revisited it. Nobody owns the bill. They can change a model name in an afternoon, but don't have a day to benchmark six providers. Not the target: hobbyists (the honest answer is "you're fine") or enterprises with negotiated contracts.

## The moment they need it

Something made the bill visible:

- The monthly invoice jumped after a feature launch or a customer onboarding, and the CEO or finance asks why an AI provider is now the third-biggest vendor.
- A board or investor update asks for gross margin, and the LLM line is what's dragging it down.
- A provider launches a new model or cuts prices, and someone asks "should we switch?"

What they search for (assumption, to check with real queries): "reduce OpenAI API costs", "GPT vs Claude price per million tokens", "prompt caching pricing", "cheapest model for classification", "LLM cost calculator".

## Where they spend time

- **Hacker News**: Show HN, and threads on every provider pricing announcement.
- **X**: AI engineers who repost model launches and benchmark charts.
- **Reddit**: r/LocalLLaMA, r/OpenAI, r/ClaudeAI, r/SaaS.
- **Newsletters**: Latent Space, TLDR AI, Ben's Bites, The Pragmatic Engineer.
- **Communities**: Latent Space Discord, MLOps Community Slack, Indie Hackers.

## First 100 users in 30 days, no paid budget

A "user" here means someone who finished a report.

**Week 1: launch with a teardown, not a product announcement.** Run five realistic workloads through the tool (support bot, ticket tagging, RAG over docs, code review agent, nightly summaries) and publish the results as a post: "We priced five common LLM workloads across 6 providers. Here's where the money goes." Link each example to its share page. Post it as Show HN, in the newsletters' submission forms and in two communities. The data is the hook; the tool is the "try your own" link.

**Weeks 1–4: answer people who are already complaining.** Every day, search X and Reddit for "OpenAI bill", "API costs" and "switching from GPT". Reply to the 5–10 best posts with a short, specific answer and, where they've shared numbers, a pre-filled share link of *their* workload. This is slow and manual, and it's how the first users find out the tool is honest.

**Week 2: ride a price change.** Providers change prices or launch models every few weeks. Within a day of the next one, post "What [the change] means for typical workloads", with before/after share links. The price-drop alert list gets the same post.

**Week 3: ask the people I interviewed** who else in their network pays the bill, and send them their own report.

Rough funnel to hit 100: ~1,500 visitors → 30% finish a report (assumption) → ~450 reports. Even at half that completion rate, 100 is reachable.

## A channel only Meterline can use

**Reports generated from real gateway traffic.** Meterline's routing gateway already sees each customer's request shapes (model, token counts, volume) for teams on its free or trial tier. Meterline can send those teams a report pre-filled with *measured* numbers instead of estimates: "Based on last month's traffic through Meterline, you could save $X." No competitor or independent calculator has that data. It turns the tool from a guess into a diagnosis, and it lands with people who are already halfway into Meterline's product.

## Good week-1 numbers

| Metric | Good week 1 |
|---|---|
| Visitors | 1,000+ |
| Visitors who finish a report | 30–40% |
| Reports shared (link created) | 8–10% |
| Visits to share pages (the growth loop) | 1 for every 3 reports |
| Emails left | 5–8% of reports |
| Calls booked | 3+ (from reports with over $1,000/month of savings) |

Week 1 is launch traffic. The real health check is **week 2's reports from share pages and search**: does it spread without me posting?
