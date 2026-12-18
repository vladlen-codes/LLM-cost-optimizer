import Anthropic from "@anthropic-ai/sdk";
import { getModel } from "@/data/models";
import { extractWorkload, worstCaseCostUsd } from "@/intake/extract";
import { INTAKE_ERRORS, type IntakeErrorCode } from "@/intake/messages";
import { IntakeRequestSchema } from "@/intake/schema";
import { checkRateLimit, reserveSpend, settleSpend } from "@/server/limits";
import { clientIp } from "@/server/request";
import { getCounterStore } from "@/server/store";

/**
 * POST /api/intake  { text }  ->  200 { lines }  |  4xx/5xx { error, message }
 *
 * Order of checks, cheapest first: feature switch -> body validation -> per-IP rate
 * limit -> daily spend reservation -> LLM call -> settle actual cost. Every failure
 * returns a code the UI turns into "use the form below"; the manual form never
 * depends on this endpoint.
 */

/** Hard ceiling from the brief: a visitor must not be able to run up more than $5/day. */
const ABSOLUTE_CAP_USD = 5;
const DEFAULT_CAP_USD = 4;

function config() {
  const model = process.env.INTAKE_MODEL ?? "claude-opus-5-5";
  const capFromEnv = Number(process.env.INTAKE_DAILY_CAP_USD ?? DEFAULT_CAP_USD);
  return {
    enabled: process.env.INTAKE_ENABLED !== "false" && Boolean(process.env.ANTHROPIC_API_KEY),
    model,
    // Without a price for the model we can't bound spend, so the endpoint stays off.
    pricing: getModel(`anthropic/${model}`),
    capUsd: Math.min(Number.isFinite(capFromEnv) ? capFromEnv : DEFAULT_CAP_USD, ABSOLUTE_CAP_USD),
  };
}

function fail(status: number, error: IntakeErrorCode, headers?: HeadersInit) {
  return Response.json({ error, message: INTAKE_ERRORS[error] }, { status, headers });
}

export async function POST(request: Request) {
  const { enabled, model, pricing, capUsd } = config();
  if (!enabled || !pricing) return fail(503, "disabled");

  const body = IntakeRequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return fail(400, "invalid_request");
  const { text } = body.data;

  const store = getCounterStore();
  if (!store) return fail(503, "unavailable"); // production without a shared store: fail closed

  let reservation;
  try {
    const rate = await checkRateLimit(store, "intake", clientIp(request));
    if (!rate.ok) return fail(429, "rate_limited", { "Retry-After": String(rate.retryAfterSeconds) });

    reservation = await reserveSpend(store, "intake", worstCaseCostUsd(text, pricing), capUsd);
    if (!reservation) {
      console.warn(JSON.stringify({ event: "intake.daily_cap_hit", capUsd }));
      return fail(503, "daily_cap");
    }
  } catch (error) {
    console.error("intake: counter store error", error);
    return fail(503, "unavailable");
  }

  const result = await extractWorkload(new Anthropic(), model, pricing, text);

  try {
    await settleSpend(store, reservation, result.costUsd);
  } catch (error) {
    // The worst case stays reserved, which only errs on the safe side.
    console.error("intake: failed to settle spend", error);
  }

  // Log the outcome and cost, never the user's text.
  console.info(JSON.stringify({
    event: "intake.done",
    outcome: result.ok ? "ok" : result.reason,
    lines: result.ok ? result.lines.length : 0,
    costUsd: Number(result.costUsd.toFixed(6)),
  }));

  if (!result.ok) {
    const status = result.reason === "no_workload" ? 422 : result.reason === "timeout" ? 504 : 502;
    return fail(status, result.reason);
  }
  return Response.json({ lines: result.lines });
}
