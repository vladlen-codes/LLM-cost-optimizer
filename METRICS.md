# Metrics

<!-- DRAFT: check the thresholds against UNIT_ECONOMICS.md if you change its assumptions. -->

## North Star: qualified leads per week

**A qualified lead is a finished report with over $1,000 a month of identified savings whose owner left an email.**

Why this and not traffic or reports:

- It's the point where the free tool turns into value for Meterline: a named person with a measurably expensive, fixable bill.
- It needs both halves of the product to work. The tool must be useful enough to finish, and honest enough to trust with an email.
- People use this a few times a year, when the bill hurts. Daily or weekly actives would punish the tool for doing its job in one visit.
- Weekly, not daily, because volume is low and spiky around launches and price changes.

## Three input metrics

1. **Report completion rate**: visitors who see results ÷ visitors who land. Measures whether input is easy enough (the plain-English intake exists to move this). Target: 30%+.
2. **Share-page visits per report**: visits to `/r/[id]` pages ÷ reports created. Measures the growth loop: every share page is a landing page with the "Check your own bill" button. Target: 0.3+.
3. **Email rate on big-savings reports**: emails left ÷ reports with over $1,000 a month of savings. Measures whether the verdict and the Meterline pitch earn trust. Target: 10%+.

Qualified leads ≈ visitors × (1) × share of big reports × (3), with (2) feeding visitors back in.

## What I'd instrument first

The server already logs `report.saved` (with verdict), `lead.saved` (with intent) and `intake.done` (outcome and cost), without personal data. Next, in order:

1. `results_shown` in the browser, with verdict and a savings band (not the amounts per workload). Without this, completion rate is unknowable, because the engine runs client-side and nothing reaches the server.
2. `share_page_viewed`, and a `ref` parameter on the "Check your own bill" button, so a report started from a share page can be attributed to the loop.
3. `intake_used` vs `form_only`, with intake failure reasons, to see whether the AI feature lifts completion or just costs money.
4. `call_booked` from Meterline's calendar tool, joined to the lead, to close the loop to revenue.

I'd use a privacy-friendly event tool (no cookies, no cross-site tracking), so no consent banner gets in front of the form.

## What would make me change direction

- **Under 2% of big-savings reports leave an email after 500 such reports.** The tool is used but not trusted, or the pitch is wrong. I'd test a softer ask (the full report by email) before the call.
- **Completion under 15% after the first 1,000 visitors.** Input is too hard. I'd put the plain-English intake (or CSV usage import) first and the form second.
- **Under 10% of reports show over $1,000 a month of savings.** The tool is reaching the wrong people (hobbyists, small bills). That's a distribution problem: I'd move effort from broad launches to the gateway channel and engineering-manager communities.
