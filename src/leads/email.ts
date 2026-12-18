import { formatUsd } from "@/lib/format";
import type { ReportView } from "@/components/results/present";
import type { LeadIntent } from "./schema";

/**
 * The one transactional email: a confirmation with a link to the report.
 * Built as plain data so it can be tested without sending anything.
 */
export interface Email {
  to: string;
  subject: string;
  text: string;
  html: string;
}

const NEXT_STEP: Record<LeadIntent, string> = {
  consultation:
    "Someone from Meterline will reply within one business day to set up a 20-minute call. Reply to this email if there's a time that suits you.",
  price_alert:
    "We'll email you when a provider cuts prices on a model that fits your workloads. Nothing else, and at most once a month.",
  report: "Keep this link: anyone you send it to sees the numbers, never your email address.",
};

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function buildLeadEmail(args: {
  to: string;
  intent: LeadIntent;
  report?: ReportView;
  reportUrl?: string;
}): Email {
  const { to, intent, report, reportUrl } = args;
  const headline = report
    ? `Your LLM bill could drop from ${formatUsd(report.currentMonthly)} to ${formatUsd(report.optimisedMonthly)} a month.`
    : "Thanks for getting in touch.";
  const subject = report && report.monthlySavings >= 1
    ? `Your LLM cost report: save ${formatUsd(report.annualSavings)} a year`
    : "Your LLM cost report";

  const text = [
    headline,
    reportUrl ? `\nYour report: ${reportUrl}` : "",
    `\n${NEXT_STEP[intent]}`,
    "\nYou're getting this because you entered this address on the LLM Cost Optimizer. If that wasn't you, ignore this email: we won't send another unless you ask.",
  ].join("\n");

  const html = `<!doctype html><html><body style="font-family:system-ui,sans-serif;color:#0f172a;line-height:1.5">
<p style="font-size:18px;font-weight:600">${escapeHtml(headline)}</p>
${reportUrl ? `<p><a href="${escapeHtml(reportUrl)}" style="color:#0d9488">Open your report</a></p>` : ""}
<p>${escapeHtml(NEXT_STEP[intent])}</p>
<p style="font-size:12px;color:#475569">You're getting this because you entered this address on the LLM Cost Optimizer. If that wasn't you, ignore this email: we won't send another unless you ask.</p>
</body></html>`;

  return { to, subject, text, html };
}
