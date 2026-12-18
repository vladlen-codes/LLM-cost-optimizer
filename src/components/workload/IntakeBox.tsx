"use client";

import { useRef, useState, type FormEvent } from "react";
import { INTAKE_ERRORS, type IntakeErrorCode } from "@/intake/messages";
import { IntakeResponseSchema, MAX_DESCRIPTION_CHARS } from "@/intake/schema";
import type { DraftLine } from "./draft";
import { draftsFromIntake } from "./fromIntake";
import { useWorkloadDraft } from "./useWorkloadDraft";

/** Client-side ceiling; the server gives up at 15s, so this only catches a hung connection. */
const CLIENT_TIMEOUT_MS = 25_000;

const EXAMPLE =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "filled"; count: number; guessed: number; missing: number; previous: readonly DraftLine[] }
  | { kind: "error"; message: string };

function makeId() {
  return crypto.randomUUID();
}

export function IntakeBox({ onFilled }: { onFilled: () => void }) {
  const { lines, updateLines } = useWorkloadDraft();
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const inFlight = useRef<AbortController | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;
    const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
    setStatus({ kind: "loading" });

    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        signal: controller.signal,
      });
      const body: unknown = await res.json().catch(() => null);

      if (!res.ok) {
        const code = (body as { error?: string } | null)?.error as IntakeErrorCode | undefined;
        setStatus({ kind: "error", message: (code && INTAKE_ERRORS[code]) ?? INTAKE_ERRORS.upstream_error });
        return;
      }

      // Validate our own server's response too: the form must never receive junk.
      const parsed = IntakeResponseSchema.safeParse(body);
      if (!parsed.success) {
        setStatus({ kind: "error", message: INTAKE_ERRORS.invalid_output });
        return;
      }

      const drafts = draftsFromIntake(parsed.data.lines, makeId);
      const flags = drafts.flatMap((d) => Object.values(d.aiFlags));
      const previous = lines;
      updateLines(() => drafts);
      onFilled();
      setStatus({
        kind: "filled",
        count: drafts.length,
        guessed: flags.filter((f) => f === "guessed").length,
        missing: flags.filter((f) => f === "missing").length,
        previous,
      });
    } catch {
      const timedOut = controller.signal.aborted;
      setStatus({ kind: "error", message: timedOut ? INTAKE_ERRORS.timeout : INTAKE_ERRORS.upstream_error });
    } finally {
      clearTimeout(timer);
    }
  }

  function undo() {
    if (status.kind !== "filled") return;
    const previous = status.previous;
    updateLines(() => previous);
    onFilled();
    setStatus({ kind: "idle" });
  }

  const loading = status.kind === "loading";
  const tooShort = text.trim().length < 10;

  return (
    <section aria-labelledby="intake-heading" className="scroll-mt-24 rounded-3xl border border-line bg-white p-5 shadow-[0_20px_50px_-35px_rgb(0_0_0_/_0.35)] sm:p-8">
      <h2 id="intake-heading" className="text-3xl font-light tracking-[-0.02em] text-ink">
        Describe it in your own words
      </h2>
      <p className="mt-1 text-sm text-ink-soft">
        We&apos;ll fill in the form for you to check. Prefer to type numbers yourself? Skip to the form below.
      </p>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
        <label htmlFor="intake-text" className="sr-only">
          Describe your LLM workloads
        </label>
        <textarea
          id="intake-text"
          rows={4}
          maxLength={MAX_DESCRIPTION_CHARS}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={EXAMPLE}
          aria-describedby="intake-count intake-privacy"
          className="w-full rounded-xl border border-line-strong bg-white px-3 py-2 text-ink focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
        />
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
          <span id="intake-count">
            {text.length.toLocaleString("en-US")} / {MAX_DESCRIPTION_CHARS.toLocaleString("en-US")} characters
          </span>
          <span id="intake-privacy">Sent to an AI model to extract numbers; not stored.</span>
          <button
            type="submit"
            disabled={loading || tooShort}
            className="ml-auto rounded-full bg-accent-strong shadow-[0_10px_24px_-10px_rgb(254_79_2_/_0.7)] px-4 py-2 text-sm font-semibold text-white hover:bg-accent-deep disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Reading…" : "Fill in the form for me"}
          </button>
        </div>
      </form>

      <div aria-live="polite" className="mt-3 text-sm">
        {status.kind === "filled" && (
          <p className="text-ink-soft">
            Filled {status.count} workload{status.count === 1 ? "" : "s"}.{" "}
            {status.guessed > 0 && <>Check the {status.guessed} values marked <strong>AI guess</strong>. </>}
            {status.missing > 0 && <>Fill in the {status.missing} marked <strong>Needs your input</strong>. </>}
            Nothing is calculated until you press <strong>Show my savings</strong>.{" "}
            <button type="button" onClick={undo} className="underline">
              Undo
            </button>
          </p>
        )}
        {status.kind === "error" && (
          <p role="alert" className="font-medium text-red-800">
            {status.message}
          </p>
        )}
      </div>
    </section>
  );
}
