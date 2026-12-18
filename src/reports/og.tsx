import { ImageResponse } from "next/og";
import type { ReportView } from "@/components/results/present";
import { formatUsd } from "@/lib/format";

/**
 * The social card for a shared report (1200×630). Satori renders it, so only
 * flexbox and inline styles: every element with several children needs
 * display: flex.
 */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_ALT = "LLM cost report: today's monthly bill compared with the optimised bill";

const ORANGE = "#fe4f02";
const TODAY = "#cfc8c0";

export function renderReportImage(report: ReportView | null): ImageResponse {
  return new ImageResponse(report ? <ReportCard report={report} /> : <Fallback />, OG_SIZE);
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "radial-gradient(900px 500px at 100% 0%, rgba(254,79,2,0.16), transparent 70%), #f6f3f0",
        color: "#111111",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 30, color: "#3a3a3a" }}>
        <div style={{ display: "flex", width: 12, height: 12, borderRadius: 6, background: ORANGE }} />
        LLM Cost Optimizer · by Meterline
      </div>
      {children}
    </div>
  );
}

function ReportCard({ report }: { report: ReportView }) {
  const efficient = report.verdict === "efficient" || report.monthlySavings < 1;
  const share = report.currentMonthly > 0 ? report.optimisedMonthly / report.currentMonthly : 1;
  return (
    <Frame>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: 40, color: "#6b6b70" }}>
          {efficient ? "This LLM setup is already efficient" : "Estimated savings on this LLM bill"}
        </div>
        <div style={{ display: "flex", fontSize: 136, fontWeight: 400, letterSpacing: -6 }}>
          {efficient ? `${formatUsd(report.monthlySavings)}/mo` : `${formatUsd(report.annualSavings)}/yr`}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <Bar label="Today" value={`${formatUsd(report.currentMonthly)}/mo`} width={1} color={TODAY} />
        <Bar label="Optimised" value={`${formatUsd(report.optimisedMonthly)}/mo`} width={Math.max(share, 0.01)} color={ORANGE} />
      </div>
    </Frame>
  );
}

function Bar({ label, value, width, color }: { label: string; value: string; width: number; color: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 32 }}>
      <div style={{ display: "flex", width: 190, color: "#6b6b70" }}>{label}</div>
      <div style={{ display: "flex", flex: 1, alignItems: "center", gap: 20 }}>
        <div style={{ display: "flex", width: `${Math.round(width * 70)}%`, height: 36, background: color, borderRadius: 18 }} />
        <div style={{ display: "flex", fontWeight: 600 }}>{value}</div>
      </div>
    </div>
  );
}

function Fallback() {
  return (
    <Frame>
      <div style={{ display: "flex", fontSize: 84, fontWeight: 400, letterSpacing: -3 }}>What should your LLM bill be?</div>
      <div style={{ display: "flex", fontSize: 36, color: "#6b6b70" }}>
        Cheaper models that meet your quality bar, plus the caching and batch discounts you&apos;re missing.
      </div>
    </Frame>
  );
}
