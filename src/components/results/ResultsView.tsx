import type { ReactNode } from "react";
import { ROUTING_SHARE } from "@/engine/optimize";
import { CACHE_HIT_RATE } from "@/engine/pricing";
import { formatUsd } from "@/lib/format";
import { LeverChart } from "./LeverChart";
import { LineCard } from "./LineCard";
import type { ReportView } from "./present";

/**
 * The results page body. No hooks or browser APIs, so the same component renders
 * in the estimator and on the server-rendered public report page.
 * `actions` goes inside the verdict panel (the email form in the estimator, a link
 * on the public page); `share` sits under the headline.
 */
export function ResultsView({
  report,
  actions,
  share,
  title = "Your LLM bill, optimised",
}: {
  report: ReportView;
  actions?: ReactNode;
  share?: ReactNode;
  title?: string;
}) {
  return (
    <section aria-labelledby="results-heading" className="flex min-w-0 flex-col gap-6">
      <h2 id="results-heading" tabIndex={-1} className="text-4xl font-light tracking-[-0.03em] text-ink focus:outline-none sm:text-5xl">
        {title}
      </h2>

      <Headline report={report} />
      {share}
      <Verdict report={report} actions={actions} />
      <LeverChart levers={report.levers} />

      <div className="flex min-w-0 flex-col gap-4">
        <h3 className="mt-6 text-3xl font-light tracking-[-0.02em] text-ink">Workload by workload</h3>
        {report.lines.map((line) => (
          <LineCard key={line.id} line={line} />
        ))}
      </div>

      <Method />
    </section>
  );
}

function Headline({ report }: { report: ReportView }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <div className="relative overflow-hidden rounded-3xl border border-line bg-white p-6 shadow-[0_20px_50px_-30px_rgb(254_79_2_/_0.45)] sm:col-span-3 sm:p-8">
        {/* Warm glow in the corner; decoration only. */}
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-[radial-gradient(circle,rgb(254_79_2_/_0.22),transparent_65%)]" />
        <p className="relative flex items-center gap-2 text-sm font-medium text-ink-soft">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
          Annual savings
        </p>
        {/* The one hero figure on the page. */}
        <p className="relative mt-2 text-6xl font-light tracking-[-0.04em] text-ink sm:text-8xl">
          {formatUsd(report.annualSavings)}
        </p>
        <p className="relative mt-3 text-base text-ink-soft">
          {Math.round(report.savingsShare * 100)}% off your bill, using only changes your team can make itself.
        </p>
      </div>
      <Tile label="Current monthly spend" value={formatUsd(report.currentMonthly)} />
      <Tile label="Optimised monthly spend" value={formatUsd(report.optimisedMonthly)} />
      <Tile label="With Meterline" value={formatUsd(report.withMeterlineMonthly)} note="Assumes a 20% committed-use discount" />
    </div>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-3xl border border-line bg-white p-5 sm:p-6">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-2 text-4xl font-light tracking-[-0.03em] text-ink">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}

function Verdict({ report, actions }: { report: ReportView; actions?: ReactNode }) {
  if (report.verdict === "big") {
    return (
      <div className="rounded-3xl border-2 border-accent-line bg-accent-soft p-5 sm:p-6">
        <h3 className="text-2xl font-light tracking-[-0.02em] text-ink">
          You&apos;re leaving {formatUsd(report.monthlySavings)} a month on the table
        </h3>
        <p className="mt-2 text-ink-soft">
          Meterline&apos;s routing gateway applies these recommendations for you, request by request, without code
          changes. Committed capacity then takes a further {formatUsd(report.meterlineMonthly)} a month off. Book a
          20-minute call and we&apos;ll check the numbers against your real usage.
        </p>
        {actions && <div className="mt-4">{actions}</div>}
      </div>
    );
  }
  if (report.verdict === "efficient" || report.verdict === "small") {
    const efficient = report.verdict === "efficient";
    return (
      <div className="rounded-3xl border border-line-strong bg-white p-5 sm:p-6">
        <h3 className="text-2xl font-light tracking-[-0.02em] text-ink">
          {efficient ? "Good news: your setup is already efficient" : "Your bill is already small"}
        </h3>
        <p className="mt-2 text-ink-soft">
          {efficient
            ? `We found ${formatUsd(report.monthlySavings)} a month, under 5% of your bill. That's not worth a migration.`
            : `We found ${formatUsd(report.monthlySavings)} a month. Worth doing if switching is easy, but it won't change much.`}{" "}
          We won&apos;t invent savings to make this page look better. Prices change often, though: we can tell you when
          they drop for your stack.
        </p>
        {actions && <div className="mt-4">{actions}</div>}
      </div>
    );
  }
  if (!actions) return null;
  return (
    <div className="rounded-3xl border border-line bg-white p-5 sm:p-6">
      <h3 className="text-2xl font-light tracking-[-0.02em] text-ink">
        {formatUsd(report.monthlySavings)} a month is worth a closer look
      </h3>
      <p className="mt-2 text-ink-soft">
        Most of it you can do yourself with the changes below. Want the report in your inbox, to send to whoever owns
        the bill?
      </p>
      <div className="mt-4">{actions}</div>
    </div>
  );
}

function Method() {
  const routing = Object.entries(ROUTING_SHARE)
    .map(([task, share]) => `${task} ${Math.round(share * 100)}%`)
    .join(", ");
  return (
    <details className="rounded-3xl border border-line bg-white p-5 text-sm text-ink-soft">
      <summary className="cursor-pointer font-semibold text-ink">How we calculated this</summary>
      <ol className="mt-3 list-decimal space-y-2 pl-5">
        <li>
          <strong>Cheaper model.</strong> First, because every other saving depends on which model you run. We only
          consider models whose quality tier for your task meets your quality requirement, and we pick the one that is
          cheapest after caching and batch.
        </li>
        <li>
          <strong>Routing.</strong> Only when your quality bar keeps you on today&apos;s model: an assumed share of easy
          requests goes to the same provider&apos;s smaller model ({routing}).
        </li>
        <li>
          <strong>Prompt caching.</strong> Priced on the model you&apos;d end up on, never on one we suggest replacing,
          assuming {Math.round(CACHE_HIT_RATE * 100)}% of repeated prefixes hit the cache.
        </li>
        <li>
          <strong>Batch API.</strong> Applied to the share of requests that can wait up to 24 hours, on what is left
          after caching.
        </li>
        <li>
          <strong>Meterline committed capacity.</strong> An assumed flat 20% off list price, applied last and shown
          separately from your own savings.
        </li>
      </ol>
      <p className="mt-3">
        Each lever starts from the cost the previous one left, so the savings add up exactly and nothing is counted
        twice. Prices come from each provider&apos;s official pricing page; quality tiers come from public benchmarks.
        Benchmarks measure general ability, so test a recommended model on a sample of your own prompts before
        switching.
      </p>
    </details>
  );
}
