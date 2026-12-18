"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ENGINE_CONTEXT } from "@/data";
import { tierOf } from "@/data/tiers";
import type { Workload, WorkloadLine } from "@/domain/workload";
import { optimizeWorkload } from "@/engine/optimize";
import type { LeadIntent } from "@/leads/schema";
import { LeadForm } from "./report/LeadForm";
import { saveReport } from "./report/saveReport";
import { ShareLink } from "./report/ShareLink";
import { presentReport, type ReportView, type Verdict } from "./results/present";
import { ResultsView } from "./results/ResultsView";
import { IntakeBox } from "./workload/IntakeBox";
import { WorkloadForm } from "./workload/WorkloadForm";

const INTENT_FOR: Record<Verdict, LeadIntent> = {
  big: "consultation",
  normal: "report",
  small: "price_alert",
  efficient: "price_alert",
};

/**
 * Plain-English intake -> reviewable form -> engine result. The engine runs in the
 * browser; the report is saved on the server only when the visitor shares it or
 * leaves an email, and then the server re-runs the engine itself.
 */
export function Estimator() {
  const [result, setResult] = useState<{ run: number; report: ReportView; lines: WorkloadLine[] } | null>(null);
  const runs = useRef(0);
  // One saved report per result, however many times share/lead ask for it.
  const saved = useRef<Promise<string> | null>(null);

  // Take keyboard and screen-reader users to the result when it appears.
  useEffect(() => {
    if (result) document.getElementById("results-heading")?.focus();
  }, [result]);

  const show = (next: { report: ReportView; lines: WorkloadLine[] } | null) => {
    saved.current = null;
    setResult(next && { ...next, run: ++runs.current });
  };

  const getReportId = useCallback(() => {
    if (!result) return Promise.reject(new Error("no result"));
    saved.current ??= saveReport(result.lines).catch((error) => {
      saved.current = null; // let the next click retry
      throw error;
    });
    return saved.current;
  }, [result]);

  return (
    <div className="flex min-w-0 flex-col gap-10">
      {/* New lines from the intake must be reviewed before any cost is shown. */}
      <IntakeBox onFilled={() => show(null)} />
      <WorkloadForm
        onSubmit={(workload: Workload) =>
          show({
            report: presentReport(optimizeWorkload(workload.lines, ENGINE_CONTEXT), tierOf),
            lines: workload.lines,
          })
        }
      />
      {result && (
        <ResultsView
          // Each run starts with fresh share and lead forms.
          key={result.run}
          report={result.report}
          share={<ShareLink getReportId={getReportId} />}
          actions={<LeadForm intent={INTENT_FOR[result.report.verdict]} getReportId={getReportId} />}
        />
      )}
    </div>
  );
}
