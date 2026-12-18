# Model quality tiers

The cost engine only recommends a model if its tier for the line's **task type** meets the user's **quality requirement**. This file is the reasoning behind every placement. Prices live in `PRICING_SOURCES.md`.

## How tiers map to quality requirements

| Tier | Meaning | Allowed for "must stay frontier" | "Good enough is fine" | "Cheapest that works" |
|---|---|---|---|---|
| **T1 Frontier** | Top of public leaderboards for this kind of work | ✅ | ✅ | ✅ |
| **T2 Strong** | Clearly capable, measurably behind the frontier | — | ✅ | ✅ |
| **T3 Basic** | Fine for simple or tolerant workloads | — | — | ✅ |
| **✗ Not recommended** | Evidence of poor results for this task | — | — | — |

The engine never recommends a model in a *lower* tier than the user asked for. It may recommend a model in a *higher* tier if that model is cheaper.

## Sources

| Key | Benchmark | What it measures | URL | Data as of |
|---|---|---|---|---|
| **AA** | Artificial Analysis Intelligence Index | Composite of reasoning, knowledge, math and coding evals (0–100) | https://artificialanalysis.ai/leaderboards/models | no date shown; read 2026-12-18 |
| **Arena** | LMArena Text (Overall) | Human preference in blind chat comparisons (Elo), 430 models | https://arena.ai/leaderboard/text | 2026-12-15 |
| **HHEM** | Vectara Hallucination Leaderboard | Hallucination rate when summarising a given document (lower is better) | https://github.com/vectara/hallucination-leaderboard | 2026-11-30 |
| SWE | SWE-bench Verified | Resolving real GitHub issues | https://www.swebench.com/verified.html | **TO READ** |
| TB | Terminal-Bench 4.1 | Multi-step agentic tasks in a terminal | https://www.tbench.ai/leaderboard | **TO READ** |
| BFCL | Berkeley Function Calling Leaderboard V4 | Tool calling / structured output | https://gorilla.cs.berkeley.edu/leaderboard.html | **TO READ** |

## Evidence per model

AA scores are at the effort level named on the leaderboard. "—" means not listed.

| Model | AA | Arena | HHEM hallucination rate |
|---|---|---|---|
| GPT-6.3 Astra | 64 (Max) | 1549, rank 1 | 8.7%¹ |
| Gemini 4 Carbon | 60 (High) | 1528, rank 2 | — |
| Claude Opus 5.5 | 59 (Max) | 1504, rank 7 | 9.9% |
| GPT-6.2 Sol | 57 (Max) | listed, score not read | 6.5%¹ |
| Claude Sonnet 5.5 | 55 (Max) | listed, score not read | — |
| Gemini 3.8 Flash | — | 1496, rank 14 | — |
| DeepSeek V4.1 Flash | 41 (Max) | — | 4.2% |
| Claude Haiku 5.5 | 37 (Max) | listed, score not read | — |
| GPT-6 Luna | 28 (Max) | listed, score not read | — |
| Mistral Large 4 | 26 (High) | listed, score not read | — |
| DeepSeek V4 Pro | 23 (Max)² | 1458 | 8.6% |
| Qwen 3.8 27B | — | 1435, rank 116 | — |
| Gemini 3.5 Flash-Lite | 12 | listed, score not read | — |
| Mistral Small 4 | 4 (Reasoning)² | — | 9.5%³ |
| gpt-oss-120b | 4 (High)² | — | 14.2% |
| gpt-oss-20b | — | — | — |
| Ministral 3 (3B) | — | — | 24.2% (answer rate 74%) |

¹ HHEM lists `gpt-6-astra` / `gpt-6-sol`, an earlier version than the one priced. Used as a proxy.
² Looks inconsistent with the model's price or other boards. **Re-check on the AA page before relying on it.**
³ HHEM lists `mistral-small-2603`. Mistral's docs page for Small 4 has the slug `mistral-small-4-0-26-03`, so this is very likely the same model.

## Default rule

Unless a task-specific rule below says otherwise, the tier comes from the AA index:

- **T1:** AA ≥ 55
- **T2:** AA 25–54
- **T3:** AA < 25, or not on AA but present on another board

The cut-offs are judgement (see below).

## Tiers per task type

### Chat
Primary source: **Arena**, because it directly measures what chat users prefer. AA is the fallback.

- **T1:** GPT-6.3 Astra, Gemini 4 Carbon, Claude Opus 5.5, GPT-6.2 Sol, Claude Sonnet 5.5, Gemini 3.8 Flash (Arena rank 14 of 430)
- **T2:** DeepSeek V4.1 Flash, Claude Haiku 5.5, GPT-6 Luna, Mistral Large 4, DeepSeek V4 Pro (Arena 1458), Qwen 3.8 27B (Arena 1435)
- **T3:** Gemini 3.5 Flash-Lite, Mistral Small 4, gpt-oss-120b, gpt-oss-20b, Ministral 3 (3B)

### Classification / extraction
No direct benchmark read yet (BFCL to read). These tasks have a narrow output space, so the bar is lower: T1 starts at AA ≥ 37.

- **T1:** Astra, Carbon, Opus 5.5, Sol, Sonnet 5.5, Gemini 3.8 Flash, DeepSeek V4.1 Flash (41), Haiku 5.5 (37)
- **T2:** GPT-6 Luna, Mistral Large 4, DeepSeek V4 Pro, Qwen 3.8 27B, Gemini 3.5 Flash-Lite
- **T3:** Mistral Small 4, gpt-oss-120b, gpt-oss-20b, Ministral 3 (3B)

### Summarisation
Primary source: **HHEM**, because summaries that invent facts are the main failure mode.

- **T1:** Astra (8.7%), Sol (6.5%), Opus 5.5 (9.9%), DeepSeek V4.1 Flash (4.2%, lowest of our models), Carbon and Sonnet 5.5 (no HHEM entry, AA ≥ 55)
- **T2:** DeepSeek V4 Pro (8.6%), Mistral Small 4 (9.5%), Haiku 5.5, Gemini 3.8 Flash, GPT-6 Luna, Mistral Large 4, Qwen 3.8 27B
- **T3:** gpt-oss-120b (14.2%), gpt-oss-20b, Gemini 3.5 Flash-Lite
- **✗:** Ministral 3 (3B): 24.2% hallucination rate and it answered only 74% of prompts

### RAG / Q&A
Needs both grounding (HHEM) and reasoning over the retrieved text (AA).

- **T1:** Astra, Carbon, Opus 5.5, Sol, Sonnet 5.5
- **T2:** DeepSeek V4.1 Flash, Haiku 5.5, Gemini 3.8 Flash, GPT-6 Luna, Mistral Large 4, DeepSeek V4 Pro, Qwen 3.8 27B
- **T3:** Mistral Small 4, Gemini 3.5 Flash-Lite, gpt-oss-120b, gpt-oss-20b
- **✗:** Ministral 3 (3B): same HHEM evidence as summarisation

### Code generation: PROVISIONAL
The tiers below use AA only. **Confirm against SWE-bench Verified before submitting.**

- **T1:** Astra, Carbon, Opus 5.5, Sol, Sonnet 5.5
- **T2:** DeepSeek V4.1 Flash, Haiku 5.5, Gemini 3.8 Flash
- **T3:** GPT-6 Luna, Mistral Large 4, DeepSeek V4 Pro, Qwen 3.8 27B
- **✗:** Gemini 3.5 Flash-Lite, Mistral Small 4, gpt-oss-120b, gpt-oss-20b, Ministral 3 (3B)

### Agentic / multi-step: PROVISIONAL
The tiers below use AA only. **Confirm against Terminal-Bench 4.1 before submitting.** Agent loops compound errors, so this is the strictest table.

- **T1:** Astra, Carbon, Opus 5.5, Sol, Sonnet 5.5
- **T2:** DeepSeek V4.1 Flash, Haiku 5.5, Gemini 3.8 Flash
- **T3:** GPT-6 Luna, Mistral Large 4
- **✗:** DeepSeek V4 Pro, Qwen 3.8 27B, Gemini 3.5 Flash-Lite, Mistral Small 4, gpt-oss-120b, gpt-oss-20b, Ministral 3 (3B)

## Where I had to use judgement

1. **The cut-offs (55 / 25) are mine.** I placed them at visible gaps in the AA scores: 55→41 and 26→23. Moving a cut-off by a few points would move one or two models. The tool says these are tiers, not exact rankings.
2. **Effort levels.** AA and Arena rank models at High or Max reasoning effort. Max effort produces many more output tokens than default settings, so a team running default effort gets lower quality *and* lower cost than the leaderboard implies. The engine prices tokens the user reports, so this affects the quality claim, not the price.
3. **Classification is easier than the benchmarks.** General indices overstate what you need to tag a support ticket. That's why the T1 bar is lower there. A real customer should still test on 50 of their own examples; the results page will say so.
4. **Missing models.** Gemini 3.8 Flash has no AA entry, so it's placed from Arena rank 14. Qwen 3.8 27B and gpt-oss-20b have thin evidence, so they're placed conservatively.
5. **Suspicious values** (footnote ²) are used as published but flagged. If a re-check changes them, the tiers change with them.
6. **No benchmark is a guarantee.** Leaderboards measure general ability. The results page links here and recommends a spot-check on the user's own prompts.
