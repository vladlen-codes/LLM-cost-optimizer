import { formatUsd } from "@/lib/format";
import type { LineView } from "./present";

export function LineCard({ line }: { line: LineView }) {
  return (
    <article className="min-w-0 rounded-3xl border border-line bg-white p-4 sm:p-6" aria-labelledby={`line-${line.id}`}>
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={`line-${line.id}`} className="text-2xl font-light tracking-[-0.02em] text-ink">
          {line.title}
        </h3>
        <p className="text-xs text-muted">
          {line.taskLabel} · {line.qualityLabel}
        </p>
      </header>

      {/* current -> recommended -> savings */}
      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_1fr_auto_auto] sm:items-center">
        <div>
          <p className="text-xs uppercase tracking-wide text-muted">Today</p>
          <p className="font-medium text-ink">{line.currentModelName}</p>
          <p className="text-sm text-ink-soft">{formatUsd(line.currentCost)}/mo</p>
        </div>
        <span aria-hidden="true" className="hidden text-muted sm:block">→</span>
        <div>
          <p className="text-xs uppercase tracking-wide text-muted">Recommended</p>
          <p className="font-medium text-ink">{line.recommendation}</p>
          <p className="text-sm text-ink-soft">{formatUsd(line.optimisedCost)}/mo</p>
        </div>
        <span aria-hidden="true" className="hidden text-muted sm:block">→</span>
        <div className="sm:text-right">
          <p className="text-xs uppercase tracking-wide text-muted">You save</p>
          <p className="text-xl font-semibold text-ink">{formatUsd(line.savings)}/mo</p>
        </div>
      </div>

      <p className="mt-3 text-sm text-ink-soft">{line.reason}</p>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[36rem] text-left text-sm">
          <caption className="mb-2 text-left text-sm font-medium text-ink-soft">
            Top options for this workload
          </caption>
          <thead>
            <tr className="border-b border-line text-muted">
              <th scope="col" className="py-2 pr-3 font-medium">Model</th>
              <th scope="col" className="py-2 pr-3 font-medium">Quality tier</th>
              <th scope="col" className="py-2 pr-3 text-right font-medium">Per month</th>
              <th scope="col" className="py-2 pr-3 text-right font-medium">vs today</th>
              <th scope="col" className="py-2 font-medium">Trade-off</th>
            </tr>
          </thead>
          <tbody>
            {line.options.map((o) => (
              <tr key={o.modelId} className={`border-b border-line align-top ${o.recommended ? "bg-accent-soft" : ""}`}>
                <th scope="row" className="py-2 pr-3 font-medium text-ink">
                  {o.modelName}
                  <span className="block text-xs font-normal text-muted">{o.providerLabel}</span>
                  {o.recommended && (
                    <span className="mt-1 inline-block rounded-full bg-accent-strong px-1.5 py-0.5 text-xs font-medium text-white">
                      Recommended
                    </span>
                  )}
                </th>
                <td className="py-2 pr-3 text-ink-soft">{o.tierLabel}</td>
                <td className="whitespace-nowrap py-2 pr-3 text-right tabular-nums text-ink">{formatUsd(o.monthlyCost)}</td>
                <td className="whitespace-nowrap py-2 pr-3 text-right tabular-nums text-ink-soft">
                  {o.savingsVsToday > 0 ? `−${formatUsd(o.savingsVsToday)}` : "—"}
                </td>
                <td className="py-2 text-ink-soft">{o.tradeoff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}
