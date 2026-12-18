import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { Model } from "@/domain/model";
import { INTAKE_SYSTEM_PROMPT, intakeUserMessage } from "./prompt";
import { sanitizeIntake, type CheckedLine } from "./sanitize";
import { IntakeOutputSchema } from "./schema";

/**
 * One LLM call: description in, checked workload lines out. Never throws for an
 * expected failure; every failure is a typed result the route maps to a message,
 * and the UI then falls back to the manual form.
 */

export const INTAKE_MAX_OUTPUT_TOKENS = 4_000; // thinking + JSON for up to 20 lines
export const INTAKE_TIMEOUT_MS = 15_000;

export type IntakeFailure =
  | "timeout"
  | "invalid_output"
  | "refusal"
  | "no_workload"
  | "upstream_error";

export type ExtractResult =
  | { ok: true; lines: CheckedLine[]; costUsd: number }
  | { ok: false; reason: IntakeFailure; costUsd: number };

type Usage = Pick<
  Anthropic.Usage,
  "input_tokens" | "output_tokens" | "cache_creation_input_tokens" | "cache_read_input_tokens"
>;

/** What a call cost, from the API's usage numbers and our own price catalogue. */
export function usageCostUsd(usage: Usage, pricing: Model): number {
  const cacheWrite = pricing.cache?.writePerM ?? pricing.inputPerM;
  const cacheRead = pricing.cache?.readPerM ?? pricing.inputPerM;
  return (
    ((usage.input_tokens ?? 0) * pricing.inputPerM +
      (usage.cache_creation_input_tokens ?? 0) * cacheWrite +
      (usage.cache_read_input_tokens ?? 0) * cacheRead +
      usage.output_tokens * pricing.outputPerM) /
    1_000_000
  );
}

/**
 * Upper bound on one call's cost, reserved against the daily cap before calling.
 * Assumes ~2 characters per token (real English is ~4) and that every input token
 * is a cache write, the most expensive input rate.
 */
export function worstCaseCostUsd(description: string, pricing: Model): number {
  const inputTokens = Math.ceil((INTAKE_SYSTEM_PROMPT.length + description.length + 200) / 2);
  const inputRate = Math.max(pricing.inputPerM, pricing.cache?.writePerM ?? 0);
  return (inputTokens * inputRate + INTAKE_MAX_OUTPUT_TOKENS * pricing.outputPerM) / 1_000_000;
}

export async function extractWorkload(
  client: Pick<Anthropic, "messages">,
  model: string,
  pricing: Model,
  description: string,
): Promise<ExtractResult> {
  let response;
  try {
    response = await client.messages.parse(
      {
        model,
        max_tokens: INTAKE_MAX_OUTPUT_TOKENS,
        // Extraction is simple work: low effort keeps thinking (and cost) small.
        output_config: { effort: "low", format: zodOutputFormat(IntakeOutputSchema) },
        system: [
          { type: "text", text: INTAKE_SYSTEM_PROMPT, cache_control: { type: "ephemeral" } },
        ],
        messages: [{ role: "user", content: intakeUserMessage(description) }],
      },
      { timeout: INTAKE_TIMEOUT_MS, maxRetries: 0 },
    );
  } catch (error) {
    if (error instanceof Anthropic.APIConnectionTimeoutError) return { ok: false, reason: "timeout", costUsd: 0 };
    // A schema-invalid response can surface as a parse error from the SDK helper.
    if (!(error instanceof Anthropic.APIError)) {
      console.error("intake: unexpected error", error);
      return { ok: false, reason: "invalid_output", costUsd: 0 };
    }
    console.error(`intake: API error ${error.status}`, error.message);
    return { ok: false, reason: "upstream_error", costUsd: 0 };
  }

  const costUsd = usageCostUsd(response.usage, pricing);
  if (response.stop_reason === "refusal") return { ok: false, reason: "refusal", costUsd };
  if (response.stop_reason === "max_tokens" || !response.parsed_output) {
    return { ok: false, reason: "invalid_output", costUsd };
  }

  // Belt and braces: re-validate the shape ourselves rather than trusting the helper.
  const shape = IntakeOutputSchema.safeParse(response.parsed_output);
  if (!shape.success) return { ok: false, reason: "invalid_output", costUsd };

  const checked = sanitizeIntake(shape.data);
  if (!checked.ok) return { ok: false, reason: checked.reason, costUsd };
  return { ok: true, lines: checked.lines, costUsd };
}
