# Unit economics

<!-- DRAFT: the assumptions in the first table drive everything. Replace them with what you learn in your customer conversations (especially monthly spend and how much of it must stay on frontier models), and re-run the math. Be ready to defend each one in the interview. -->

## Assumptions

| # | Assumption | Value | Why |
|---|---|---|---|
| A1 | Meterline's discount to the customer | 20% off list | Given in the brief |
| A2 | Meterline's own buying price | ~32% off list | Assumed volume deal with providers |
| A3 | Gross margin on spend through Meterline | (0.80 − 0.68) / 0.80 = **15%** | From A1 and A2 |
| A4 | Target customer's bill before the tool | $20,000/month | Middle of the GTM target range |
| A5 | Spend left after our free recommendations | 50%, so **$10,000/month at list** | Frontier-bound and agentic work rarely drops much |
| A6 | Revenue per customer through Meterline | $10,000 × 0.80 = **$8,000/month = $96,000/year** | |
| A7 | Gross profit per customer | 15% × $8,000 = **$1,200/month** | |
| A8 | Customer lifetime | 24 months | Conservative; ~3% monthly churn |
| A9 | Sales cost per closed customer | $1,500 | ~5 calls per close, plus a proposal |

Note: **the tool shrinks the bill Meterline earns on.** That's fine. Meterline earns on the spend that must stay on large models, and an honest tool earns trust for that pitch.

## What a converted customer is worth

LTV (gross profit) = $1,200 × 24 = **$28,800**. Net of sales cost (A9): **$27,300**.

At a 3:1 LTV-to-CAC ratio, Meterline can spend up to **~$9,600 to acquire one paying customer**, sales included.

## The funnel

| Step | Rate | Source |
|---|---|---|
| Report → over $1,000/month of savings | 25% | Assumption |
| Big verdict → call booked | 6% | Assumption |
| Call → paying customer | 20% | Assumption |
| **Report → paying customer** | 0.25 × 0.06 × 0.20 = **0.3%** | |

So each finished report is worth 0.003 × $27,300 ≈ **$82** of gross profit. The intake's LLM cost (~$0.02) is a rounding error.

## CAC per channel

Time is costed at $60/hour (no paid budget).

| Channel (from GTM.md) | Cost | Reports (30 days, assumed) | Cost per report | CAC (÷ 0.3%) |
|---|---|---|---|---|
| Teardown post + Show HN | 10 h = $600 | 600 | $1.00 | **$333** |
| Replying to bill complaints | 30 h = $1,800 | 150 | $12 | **$4,000** |
| Price-change posts | 6 h = $360 | 200 | $1.80 | **$600** |
| Gateway-traffic reports (Meterline only) | 40 h one-off = $2,400 | 300/month at **2× the call rate** | $8, then ~0 | **$1,330, then falling** |

Every channel is under the ~$9,600 ceiling. **Profitability per customer isn't the risk; volume is.**

## Conversion rates needed to break even

Costliest channel (replies, $12 a report): break-even needs report → paid ≥ $12 / $27,300 = **0.044%**, 7× below the assumed 0.3%. Even a 1% call rate (not 6%) still pays back.

## What would have to be true for $1M ARR in 18 months

**Counting ARR as revenue billed through Meterline** (A6):

- $1,000,000 / $96,000 ≈ **11 active customers** at month 18; with churn and a ~3-month sales cycle, ~14 closes.
- 14 / 0.003 ≈ **4,700 reports**: ~310 a month, or **~1,000 visitors a month** at 30% completion. Achievable.

**Counting ARR as gross profit** (stricter, $14,400 per customer per year):

- ~70 customers → ~23,000 reports → **~5,000 visitors a month**. That needs the share-page loop and the gateway channel, not just launches.

What has to be true, in order of risk:

1. **Spend after optimisation stays near $10,000 a month per customer.** If the tool's advice cuts bills 90%, as in its demos, the revenue target needs ~55 customers. I'd test this first with real bills.
2. **6% of big-savings reports book a call.** Unmeasured.
3. **Meterline closes 1 in 5 calls.**
4. **300+ reports a month by month 3**, so share pages must bring new visitors.
