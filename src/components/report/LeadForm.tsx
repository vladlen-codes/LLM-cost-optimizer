"use client";

import { useId, useState, type FormEvent } from "react";
import {
  LeadRequestSchema,
  MAX_COMPANY_CHARS,
  MAX_EMAIL_CHARS,
  ROLE_LABELS,
  ROLES,
  SPEND_BAND_LABELS,
  SPEND_BANDS,
  type LeadIntent,
} from "@/leads/schema";

const inputClass =
  "w-full rounded-xl border border-line-strong bg-white px-3 py-2 text-ink " +
  "focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25";

const SUBMIT_LABEL: Record<LeadIntent, string> = {
  consultation: "Book a 20-minute call",
  price_alert: "Alert me to price drops",
  report: "Email me this report",
};

const ERRORS: Record<string, string> = {
  invalid_request: "Check the email address and try again.",
  rate_limited: "Too many tries from your network. Wait a minute and try again.",
  unavailable: "We couldn't save that just now. Try again in a minute.",
};

type State =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "done"; emailSent: boolean }
  | { kind: "error"; message: string };

export function LeadForm({ intent, getReportId }: { intent: LeadIntent; getReportId: () => Promise<string> }) {
  const id = useId();
  const [state, setState] = useState<State>({ kind: "idle" });
  const [emailError, setEmailError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const parsed = LeadRequestSchema.safeParse({ ...data, intent });
    if (!parsed.success) {
      setEmailError("Enter an email address like name@company.com.");
      document.getElementById(`${id}-email`)?.focus();
      return;
    }
    setEmailError(null);
    setState({ kind: "sending" });

    // Link the lead to a saved report so the email can include it. If saving the
    // report fails, still send the lead: the person matters more than the link.
    const reportId = await getReportId().catch(() => undefined);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, intent, reportId }),
      });
      const body = (await res.json().catch(() => null)) as { emailSent?: boolean; error?: string } | null;
      if (!res.ok) {
        setState({ kind: "error", message: ERRORS[body?.error ?? ""] ?? ERRORS.unavailable });
        return;
      }
      setState({ kind: "done", emailSent: Boolean(body?.emailSent) });
    } catch {
      setState({ kind: "error", message: ERRORS.unavailable });
    }
  }

  if (state.kind === "done") {
    return (
      <p role="status" className="rounded-lg bg-white p-4 font-medium text-ink">
        {state.emailSent
          ? "Thanks. We've sent a confirmation with a link to this report: check your inbox."
          : "Thanks, we have your details. Our confirmation email didn't go out, so we'll follow up by hand."}
      </p>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-email`} className="text-sm font-medium text-ink-soft">
          Work email
        </label>
        <input
          id={`${id}-email`}
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={MAX_EMAIL_CHARS}
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? `${id}-email-error` : undefined}
          className={inputClass}
        />
        {emailError && (
          <p id={`${id}-email-error`} className="text-xs font-medium text-red-700">
            {emailError}
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-company`} className="text-sm font-medium text-ink-soft">
            Company <span className="font-normal text-muted">(optional)</span>
          </label>
          <input id={`${id}-company`} name="company" autoComplete="organization" maxLength={MAX_COMPANY_CHARS} className={inputClass} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-role`} className="text-sm font-medium text-ink-soft">
            Role <span className="font-normal text-muted">(optional)</span>
          </label>
          <select id={`${id}-role`} name="role" defaultValue="" className={inputClass}>
            <option value="">Prefer not to say</option>
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABELS[role]}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-spend`} className="text-sm font-medium text-ink-soft">
            Total LLM spend <span className="font-normal text-muted">(optional)</span>
          </label>
          <select id={`${id}-spend`} name="spendBand" defaultValue="" className={inputClass}>
            <option value="">Prefer not to say</option>
            {SPEND_BANDS.map((band) => (
              <option key={band} value={band}>
                {SPEND_BAND_LABELS[band]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Honeypot: off-screen and hidden from assistive tech, so only bots fill it. */}
      <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-website`}>Website</label>
        <input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={state.kind === "sending"}
          className="rounded-full bg-accent-strong shadow-[0_10px_24px_-10px_rgb(254_79_2_/_0.7)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-deep focus:outline-none focus:ring-2 focus:ring-accent-strong focus:ring-offset-2 disabled:opacity-50"
        >
          {state.kind === "sending" ? "Sending…" : SUBMIT_LABEL[intent]}
        </button>
        <p className="text-xs text-muted">We use your email only for this. No newsletter.</p>
      </div>
      <p role="status" className="text-sm font-medium text-red-700 empty:hidden">
        {state.kind === "error" ? state.message : ""}
      </p>
    </form>
  );
}
