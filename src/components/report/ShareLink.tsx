"use client";

import { useState } from "react";

type State = { kind: "idle" } | { kind: "saving" } | { kind: "ready"; url: string; copied: boolean } | { kind: "error" };

/** Creates the public link on demand: nothing is saved until the visitor asks. */
export function ShareLink({ getReportId }: { getReportId: () => Promise<string> }) {
  const [state, setState] = useState<State>({ kind: "idle" });

  async function create() {
    setState({ kind: "saving" });
    try {
      const id = await getReportId();
      setState({ kind: "ready", url: `${window.location.origin}/r/${id}`, copied: false });
    } catch {
      setState({ kind: "error" });
    }
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setState({ kind: "ready", url, copied: true });
    } catch {
      // Clipboard blocked: the URL is selectable in the field anyway.
    }
  }

  return (
    <div className="rounded-3xl border border-line bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xl font-light tracking-[-0.01em] text-ink">Share this report</h3>
          <p className="text-sm text-muted">
            Anyone with the link sees these numbers and your workload names, never your email or company.
          </p>
        </div>
        {state.kind !== "ready" && (
          <button
            type="button"
            onClick={create}
            disabled={state.kind === "saving"}
            className="rounded-full border border-accent-strong px-4 py-2 text-sm font-semibold text-accent-ink hover:bg-accent-soft focus:outline-none focus:ring-2 focus:ring-accent-strong focus:ring-offset-2 disabled:opacity-50"
          >
            {state.kind === "saving" ? "Creating link…" : "Create share link"}
          </button>
        )}
      </div>

      {state.kind === "ready" && (
        <div className="mt-3 flex flex-wrap gap-2">
          <label htmlFor="share-url" className="sr-only">
            Share link
          </label>
          <input
            id="share-url"
            readOnly
            value={state.url}
            onFocus={(e) => e.currentTarget.select()}
            className="min-w-0 flex-1 rounded-full border border-line-strong bg-canvas px-3 py-2 text-sm text-ink"
          />
          <button
            type="button"
            onClick={() => copy(state.url)}
            className="rounded-full bg-accent-strong shadow-[0_10px_24px_-10px_rgb(254_79_2_/_0.7)] px-4 py-2 text-sm font-semibold text-white hover:bg-accent-deep focus:outline-none focus:ring-2 focus:ring-accent-strong focus:ring-offset-2"
          >
            Copy
          </button>
        </div>
      )}
      <p role="status" className="mt-2 text-sm text-ink-soft empty:hidden">
        {state.kind === "ready" && state.copied ? "Link copied." : ""}
        {state.kind === "error" ? "We couldn't create a link just now. Try again in a minute." : ""}
      </p>
    </div>
  );
}
