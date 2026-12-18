"use client";

import type { ReactNode } from "react";
import { MODELS } from "@/data/models";
import { PROVIDERS } from "@/domain/model";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "@/domain/workload";
import { parseAmount, type AiFlag, type DraftField, type DraftLine, type LineErrors } from "./draft";
import { PROVIDER_LABELS, QUALITY_LABELS, TASK_LABELS } from "./labels";

/** Rough English average; good enough to help people sanity-check token counts. */
const WORDS_PER_TOKEN = 0.75;

interface LineFieldsProps {
  line: DraftLine;
  index: number;
  errors: LineErrors | undefined;
  canRemove: boolean;
  onChange: (patch: Partial<DraftLine>) => void;
  onRemove: () => void;
  onDuplicate: () => void;
}

export function fieldId(lineId: string, field: DraftField) {
  return `${lineId}-${field}`;
}

const inputClass =
  "w-full rounded-xl border border-line-strong bg-white px-3 py-2 text-ink " +
  "focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 " +
  "aria-[invalid=true]:border-red-600";

function Field(props: {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  flag?: AiFlag;
  children: (describedBy: string | undefined) => ReactNode;
}) {
  const { id, label, hint, error, flag, children } = props;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-medium text-ink-soft">
        {label}
        {flag && <AiBadge flag={flag} />}
      </label>
      {children(describedBy)}
      {hint && (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-xs font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

/** Marks a value the AI intake filled in. The text is part of the label, so screen readers hear it too. */
function AiBadge({ flag }: { flag: AiFlag }) {
  return flag === "guessed" ? (
    <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900">AI guess</span>
  ) : (
    <span className="rounded-full bg-red-100 px-1.5 py-0.5 text-xs font-medium text-red-800">Needs your input</span>
  );
}

function wordsHint(tokens: string): string | undefined {
  const n = parseAmount(tokens);
  if (!Number.isFinite(n) || n === 0) return undefined;
  return `≈ ${Math.round(n * WORDS_PER_TOKEN).toLocaleString("en-US")} words`;
}

export function LineFields({
  line,
  index,
  errors,
  canRemove,
  onChange,
  onRemove,
  onDuplicate,
}: LineFieldsProps) {
  const id = (field: DraftField) => fieldId(line.id, field);
  const text = (field: DraftField, value: string) => onChange({ [field]: value });
  const title = line.label.trim() || `Workload ${index + 1}`;

  return (
    <fieldset className="rounded-3xl border border-line bg-white p-4 shadow-sm sm:p-6">
      <legend className="sr-only">{title}</legend>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h3 className="text-xl font-light tracking-[-0.01em] text-ink" aria-hidden="true">
          {title}
        </h3>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onDuplicate}
            className="rounded-full px-3 py-1 text-sm text-ink-soft hover:bg-canvas"
          >
            Duplicate<span className="sr-only"> {title}</span>
          </button>
          {canRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="rounded-full px-3 py-1 text-sm text-red-700 hover:bg-red-50"
            >
              Remove<span className="sr-only"> {title}</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id={id("label")} flag={line.aiFlags["label"]} label="Name (optional)" error={errors?.label}>
          {(describedBy) => (
            <input
              id={id("label")}
              className={inputClass}
              value={line.label}
              placeholder="e.g. Support bot"
              maxLength={80}
              aria-invalid={!!errors?.label}
              aria-describedby={describedBy}
              onChange={(e) => text("label", e.target.value)}
            />
          )}
        </Field>

        <Field id={id("modelId")} flag={line.aiFlags["modelId"]} label="Current model" error={errors?.modelId}>
          {(describedBy) => (
            <select
              id={id("modelId")}
              className={inputClass}
              value={line.modelId}
              aria-invalid={!!errors?.modelId}
              aria-describedby={describedBy}
              onChange={(e) => text("modelId", e.target.value)}
            >
              <option value="">Choose a model…</option>
              {PROVIDERS.map((provider) => (
                <optgroup key={provider} label={PROVIDER_LABELS[provider]}>
                  {MODELS.filter((m) => m.provider === provider).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          )}
        </Field>

        <Field id={id("taskType")} flag={line.aiFlags["taskType"]} label="Task type">
          {(describedBy) => (
            <select
              id={id("taskType")}
              className={inputClass}
              value={line.taskType}
              aria-describedby={describedBy}
              onChange={(e) => onChange({ taskType: e.target.value as DraftLine["taskType"] })}
            >
              {TASK_TYPES.map((t) => (
                <option key={t} value={t}>
                  {TASK_LABELS[t]}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field
          id={id("quality")}
          flag={line.aiFlags["quality"]}
          label="Quality requirement"
          hint="How much quality you'd trade for a lower bill on this workload."
        >
          {(describedBy) => (
            <select
              id={id("quality")}
              className={inputClass}
              value={line.quality}
              aria-describedby={describedBy}
              onChange={(e) => onChange({ quality: e.target.value as DraftLine["quality"] })}
            >
              {QUALITY_REQUIREMENTS.map((q) => (
                <option key={q} value={q}>
                  {QUALITY_LABELS[q]}
                </option>
              ))}
            </select>
          )}
        </Field>

        <Field
          id={id("requestsPerMonth")}
          flag={line.aiFlags["requestsPerMonth"]}
          label="Requests per month"
          hint="You can type 40k or 1.5M."
          error={errors?.requestsPerMonth}
        >
          {(describedBy) => (
            <input
              id={id("requestsPerMonth")}
              className={inputClass}
              inputMode="decimal"
              autoComplete="off"
              placeholder="e.g. 40k"
              value={line.requestsPerMonth}
              aria-invalid={!!errors?.requestsPerMonth}
              aria-describedby={describedBy}
              onChange={(e) => text("requestsPerMonth", e.target.value)}
            />
          )}
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field
            id={id("avgInputTokens")}
            flag={line.aiFlags["avgInputTokens"]}
            label="Avg input tokens"
            hint={wordsHint(line.avgInputTokens)}
            error={errors?.avgInputTokens}
          >
            {(describedBy) => (
              <input
                id={id("avgInputTokens")}
                className={inputClass}
                inputMode="decimal"
                autoComplete="off"
                placeholder="e.g. 1500"
                value={line.avgInputTokens}
                aria-invalid={!!errors?.avgInputTokens}
                aria-describedby={describedBy}
                onChange={(e) => text("avgInputTokens", e.target.value)}
              />
            )}
          </Field>
          <Field
            id={id("avgOutputTokens")}
            flag={line.aiFlags["avgOutputTokens"]}
            label="Avg output tokens"
            hint={wordsHint(line.avgOutputTokens)}
            error={errors?.avgOutputTokens}
          >
            {(describedBy) => (
              <input
                id={id("avgOutputTokens")}
                className={inputClass}
                inputMode="decimal"
                autoComplete="off"
                placeholder="e.g. 300"
                value={line.avgOutputTokens}
                aria-invalid={!!errors?.avgOutputTokens}
                aria-describedby={describedBy}
                onChange={(e) => text("avgOutputTokens", e.target.value)}
              />
            )}
          </Field>
        </div>

        <div className="flex flex-col gap-2">
          <Field
            id={id("cachedPrefixPct")}
            flag={line.aiFlags["cachedPrefixPct"]}
            label="Repeated prefix (% of input)"
            hint="System prompt and shared context sent with every request."
            error={errors?.cachedPrefixPct}
          >
            {(describedBy) => (
              <PercentInput
                id={id("cachedPrefixPct")}
                value={line.cachedPrefixPct}
                invalid={!!errors?.cachedPrefixPct}
                describedBy={describedBy}
                onChange={(v) => text("cachedPrefixPct", v)}
              />
            )}
          </Field>
          <Checkbox
            id={id("alreadyCaching")}
            checked={line.alreadyCaching}
            onChange={(checked) => onChange({ alreadyCaching: checked })}
          >
            We already use prompt caching
          </Checkbox>
        </div>

        <div className="flex flex-col gap-2">
          <Field
            id={id("batchablePct")}
            flag={line.aiFlags["batchablePct"]}
            label="Can wait up to 24h (% of requests)"
            hint="Nightly jobs, backfills, evals: anything nobody is waiting on."
            error={errors?.batchablePct}
          >
            {(describedBy) => (
              <PercentInput
                id={id("batchablePct")}
                value={line.batchablePct}
                invalid={!!errors?.batchablePct}
                describedBy={describedBy}
                onChange={(v) => text("batchablePct", v)}
              />
            )}
          </Field>
          <Checkbox
            id={id("alreadyBatching")}
            checked={line.alreadyBatching}
            onChange={(checked) => onChange({ alreadyBatching: checked })}
          >
            We already use a batch API for these
          </Checkbox>
        </div>
      </div>
    </fieldset>
  );
}

function PercentInput(props: {
  id: string;
  value: string;
  invalid: boolean;
  describedBy: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <input
        id={props.id}
        className={`${inputClass} pr-8 placeholder:text-muted`}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0"
        value={props.value}
        aria-invalid={props.invalid}
        aria-describedby={props.describedBy}
        onChange={(e) => props.onChange(e.target.value)}
      />
      <span
        className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted"
        aria-hidden="true"
      >
        %
      </span>
    </div>
  );
}

function Checkbox(props: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-2">
      <input
        id={props.id}
        type="checkbox"
        className="h-4 w-4 rounded border-line-strong accent-accent-strong"
        checked={props.checked}
        onChange={(e) => props.onChange(e.target.checked)}
      />
      <label htmlFor={props.id} className="text-sm text-ink-soft">
        {props.children}
      </label>
    </div>
  );
}
