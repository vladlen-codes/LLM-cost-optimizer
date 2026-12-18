import { formatUsd } from "@/lib/format";
import type { LeverBar } from "./present";

/**
 * Horizontal bars, one per lever, in the order the engine applies them.
 * Plain HTML/CSS, no chart library. Validated palette (dataviz validator, light):
 * blue #3b6fe0 = levers you can pull yourself, orange #fe4f02 = Meterline (the brand accent).
 * Identity never relies on colour alone: every row is named, the legend names
 * both groups, and a table view carries every value.
 */

const SELF_SERVE_COLOR = "#3b6fe0";
const METERLINE_COLOR = "#fe4f02";

function share(value: number, total: number) {
  return total > 0 ? `${Math.round((value / total) * 100)}%` : "0%";
}

function Row({ bar, max, total }: { bar: LeverBar; max: number; total: number }) {
  const width = max > 0 ? (bar.monthly / max) * 100 : 0;
  return (
    <li className="group relative grid grid-cols-[9rem_1fr] items-center gap-3 py-1.5 sm:grid-cols-[13rem_1fr]">
      <span className="text-sm text-ink-soft">{bar.label}</span>
      <span className="flex items-center gap-2">
        {width > 0 && (
          <span
            aria-hidden="true"
            className="block h-5 rounded-r-[4px]"
            style={{ width: `max(${width}%, 3px)`, maxWidth: "calc(100% - 5.5rem)", background: bar.selfServe ? SELF_SERVE_COLOR : METERLINE_COLOR }}
          />
        )}
        <span className="whitespace-nowrap text-sm font-medium text-ink">
          {bar.monthly > 0 ? `${formatUsd(bar.monthly)}/mo` : "$0"}
        </span>
      </span>
      {/* Hover detail for pointer users; the same numbers are in the table view. */}
      {bar.monthly > 0 && (
        <span
          role="presentation"
          className="pointer-events-none absolute left-36 top-full z-10 hidden rounded-lg bg-ink px-2 py-1 text-xs text-white shadow group-hover:block sm:left-52"
        >
          {bar.label}: {formatUsd(bar.monthly)} a month
          {bar.selfServe ? `, ${share(bar.monthly, total)} of your savings` : ", on top of your savings"}
        </span>
      )}
    </li>
  );
}

export function LeverChart({ levers }: { levers: LeverBar[] }) {
  const selfServe = levers.filter((l) => l.selfServe);
  const meterline = levers.filter((l) => !l.selfServe);
  const max = Math.max(...levers.map((l) => l.monthly), 0);
  const total = selfServe.reduce((s, l) => s + l.monthly, 0);

  return (
    <figure className="min-w-0 rounded-3xl border border-line bg-white p-4 sm:p-6">
      <figcaption>
        <h3 className="text-2xl font-light tracking-[-0.02em] text-ink">Where the savings come from</h3>
        <p className="mt-1 text-sm text-muted">
          Monthly savings by lever, in the order we apply them. Each starts from what the previous one left, so nothing is counted twice.
        </p>
      </figcaption>

      <div className="mt-3 flex flex-wrap gap-4 text-xs text-ink-soft" aria-hidden="true">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm" style={{ background: SELF_SERVE_COLOR }} /> You can do this yourself
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm" style={{ background: METERLINE_COLOR }} /> With Meterline
        </span>
      </div>

      <ul className="mt-3" aria-label="Savings by lever">
        {selfServe.map((bar) => (
          <Row key={bar.lever} bar={bar} max={max} total={total} />
        ))}
      </ul>
      <ul className="mt-2 border-t border-line pt-2" aria-label="Additional saving with Meterline">
        {meterline.map((bar) => (
          <Row key={bar.lever} bar={bar} max={max} total={total} />
        ))}
      </ul>

      <details className="mt-4 text-sm">
        <summary className="cursor-pointer text-ink-soft underline">Show as a table</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr className="border-b border-line text-muted">
              <th scope="col" className="py-1 font-medium">Lever</th>
              <th scope="col" className="py-1 text-right font-medium">Per month</th>
              <th scope="col" className="py-1 text-right font-medium">Share of your savings</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {levers.map((bar) => (
              <tr key={bar.lever} className="border-b border-line">
                <th scope="row" className="py-1 font-normal">{bar.label}</th>
                <td className="py-1 text-right">{formatUsd(bar.monthly)}</td>
                <td className="py-1 text-right">{bar.selfServe ? share(bar.monthly, total) : "on top"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
