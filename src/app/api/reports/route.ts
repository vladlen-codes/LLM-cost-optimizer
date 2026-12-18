import { buildStoredReport, newReportId } from "@/reports/create";
import { MAX_REPORT_BODY_BYTES, ReportRequestSchema } from "@/reports/schema";
import { getDatabase } from "@/server/db";
import { checkRateLimit, REPORT_LIMITS } from "@/server/limits";
import { clientIp, readJsonBody } from "@/server/request";
import { getCounterStore } from "@/server/store";

/**
 * POST /api/reports  { lines }  ->  201 { id }  |  4xx/5xx { error }
 *
 * Saves a shareable snapshot. The engine re-runs here, so the stored numbers are
 * the engine's, whatever the browser claims. No LLM call, so no spend to cap; the
 * rate limit stops anyone filling the database.
 */
export async function POST(request: Request) {
  const body = ReportRequestSchema.safeParse(await readJsonBody(request, MAX_REPORT_BODY_BYTES));
  if (!body.success) return Response.json({ error: "invalid_request" }, { status: 400 });

  const store = getCounterStore();
  const db = getDatabase();
  if (!store || !db) return Response.json({ error: "unavailable" }, { status: 503 });

  try {
    const rate = await checkRateLimit(store, "reports", clientIp(request), Date.now(), REPORT_LIMITS);
    if (!rate.ok) {
      return Response.json(
        { error: "rate_limited" },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
      );
    }

    const report = buildStoredReport(body.data.lines, newReportId(), new Date());
    await db.insertReport(report, body.data.lines);
    console.info(JSON.stringify({ event: "report.saved", lines: body.data.lines.length, verdict: report.report.verdict }));
    return Response.json({ id: report.id }, { status: 201 });
  } catch (error) {
    console.error("reports: failed to save", error);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
