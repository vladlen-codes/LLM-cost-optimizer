import { describe, expect, it } from "vitest";
import type { ReportView } from "@/components/results/present";
import { buildLeadEmail, escapeHtml } from "./email";

const report = {
  currentMonthly: 44_640, optimisedMonthly: 257, monthlySavings: 44_383, annualSavings: 532_591,
} as ReportView;

describe("buildLeadEmail", () => {
  it("leads with the report's numbers and links to it", () => {
    const email = buildLeadEmail({ to: "dana@example.com", intent: "consultation", report, reportUrl: "https://x.test/r/abcDEF123456" });
    expect(email.subject).toBe("Your LLM cost report: save $532,591 a year");
    expect(email.text).toContain("from $44,640 to $257 a month");
    expect(email.text).toContain("https://x.test/r/abcDEF123456");
    expect(email.html).toContain('href="https://x.test/r/abcDEF123456"');
    expect(email.text).toContain("20-minute call");
  });

  it("promises only what each intent signed up for", () => {
    expect(buildLeadEmail({ to: "a@b.co", intent: "price_alert", report }).text).toContain("price");
    expect(buildLeadEmail({ to: "a@b.co", intent: "price_alert", report }).text).not.toContain("call");
  });

  it("still works without a saved report", () => {
    const email = buildLeadEmail({ to: "a@b.co", intent: "report" });
    expect(email.subject).toBe("Your LLM cost report");
    expect(email.text).not.toContain("undefined");
  });

  it("escapes HTML", () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
  });
});
