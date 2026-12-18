"use client";

import { useEffect, useState, type FormEvent } from "react";
import { MODELS } from "@/data/models";
import type { Workload } from "@/domain/workload";
import {
  MAX_LINES,
  newDraftLine,
  toWorkload,
  type DraftField,
  type DraftLine,
  type LineErrors,
} from "./draft";
import { LineFields, fieldId } from "./LineFields";
import { useWorkloadDraft } from "./useWorkloadDraft";

const MODEL_IDS: ReadonlySet<string> = new Set(MODELS.map((m) => m.id));

const FIELD_LABELS: Partial<Record<DraftField, string>> = {
  label: "Name",
  modelId: "Current model",
  requestsPerMonth: "Requests per month",
  avgInputTokens: "Avg input tokens",
  avgOutputTokens: "Avg output tokens",
  cachedPrefixPct: "Repeated prefix",
  batchablePct: "Can wait up to 24h",
};

function makeId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `line-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function WorkloadForm({ onSubmit }: { onSubmit: (workload: Workload) => void }) {
  const { lines, updateLines, reset } = useWorkloadDraft();
  const [errors, setErrors] = useState<Record<string, LineErrors>>({});
  const [showSummary, setShowSummary] = useState(false);
  // A new object per request, so asking to focus the same element twice still works.
  const [focusRequest, setFocusRequest] = useState<{ id: string } | null>(null);

  // Move focus after the DOM has the element: a newly added line, or the error summary.
  useEffect(() => {
    if (focusRequest) document.getElementById(focusRequest.id)?.focus();
  }, [focusRequest]);

  function change(lineId: string, patch: Partial<DraftLine>) {
    const touched = Object.keys(patch) as DraftField[];
    updateLines((current) =>
      current.map((l) => {
        if (l.id !== lineId) return l;
        // Once the user edits a value, it is theirs: drop the AI flag.
        const aiFlags = { ...l.aiFlags };
        for (const field of touched) delete aiFlags[field];
        return { ...l, ...patch, aiFlags };
      }),
    );
    // Editing a field clears its error; the summary stays until the next submit.
    setErrors((prev) => {
      if (!prev[lineId]) return prev;
      const remaining = { ...prev[lineId] };
      for (const field of touched) delete remaining[field];
      return { ...prev, [lineId]: remaining };
    });
  }

  function addLine(template?: DraftLine) {
    const line = template
      ? { ...template, id: makeId(), label: template.label ? `${template.label} (copy)` : "" }
      : newDraftLine(makeId());
    updateLines((current) => (current.length >= MAX_LINES ? current : [...current, line]));
    setFocusRequest({ id: fieldId(line.id, "label") });
  }

  function removeLine(lineId: string) {
    updateLines((current) => (current.length > 1 ? current.filter((l) => l.id !== lineId) : current));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[lineId];
      return next;
    });
  }

  function startOver() {
    reset();
    setErrors({});
    setShowSummary(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = toWorkload(lines, MODEL_IDS);
    if (result.ok) {
      setErrors({});
      setShowSummary(false);
      onSubmit(result.workload);
      return;
    }
    setErrors(result.errors);
    setShowSummary(true);
    setFocusRequest({ id: "workload-errors" });
  }

  const errorList = lines.flatMap((line, index) =>
    Object.entries(errors[line.id] ?? {}).map(([field, message]) => ({
      href: `#${fieldId(line.id, field as DraftField)}`,
      text: `${line.label.trim() || `Workload ${index + 1}`}, ${FIELD_LABELS[field as DraftField] ?? field}: ${message}`,
    })),
  );

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      {showSummary && errorList.length > 0 && (
        <div
          id="workload-errors"
          tabIndex={-1}
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-900"
        >
          <p className="font-semibold">Fix {errorList.length === 1 ? "this" : "these"} to see your savings:</p>
          <ul className="mt-2 list-disc pl-5">
            {errorList.map((e) => (
              <li key={e.href}>
                <a href={e.href} className="underline">
                  {e.text}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {lines.map((line, index) => (
        <LineFields
          key={line.id}
          line={line}
          index={index}
          errors={errors[line.id]}
          canRemove={lines.length > 1}
          onChange={(patch) => change(line.id, patch)}
          onRemove={() => removeLine(line.id)}
          onDuplicate={() => addLine(line)}
        />
      ))}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => addLine()}
          disabled={lines.length >= MAX_LINES}
          className="rounded-full border border-line-strong bg-white px-4 py-2 text-sm font-medium text-ink-soft hover:bg-canvas disabled:opacity-50"
        >
          + Add another workload
        </button>
        <button
          type="button"
          onClick={startOver}
          className="px-2 py-2 text-sm text-muted underline hover:text-ink"
        >
          Start over
        </button>
        <button
          type="submit"
          className="ml-auto rounded-full bg-accent-strong shadow-[0_10px_24px_-10px_rgb(254_79_2_/_0.7)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-deep focus:outline-none focus:ring-2 focus:ring-accent-strong focus:ring-offset-2"
        >
          Show my savings
        </button>
      </div>
      <p className="text-xs text-muted">Your inputs are saved in this browser only.</p>
    </form>
  );
}
