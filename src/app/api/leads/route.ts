import { createHash } from "node:crypto";
import { buildLeadEmail } from "@/leads/email";
import { LeadRequestSchema } from "@/leads/schema";
import { reportUrl } from "@/lib/site";
import { getDatabase } from "@/server/db";
import { sendEmail } from "@/server/email";
import { checkRateLimit, EMAIL_RECIPIENT_LIMITS, LEAD_LIMITS } from "@/server/limits";
import { clientIp, readJsonBody } from "@/server/request";
import { getCounterStore } from "@/server/store";

/**
 * POST /api/leads  { email, company?, role?, spendBand?, intent, reportId? }
 *   -> 200 { ok: true, emailSent }  |  4xx/5xx { error }
 *
 * Order: body size and schema -> honeypot -> per-IP limit -> save the lead ->
 * per-recipient limit -> send the confirmation. The lead is saved before the
 * email, so a provider outage never loses it.
 */
const MAX_LEAD_BODY_BYTES = 2 * 1024;

function hashEmail(email: string): string {
  return createHash("sha256").update(email).digest("hex").slice(0, 32);
}

export async function POST(request: Request) {
  const body = LeadRequestSchema.safeParse(await readJsonBody(request, MAX_LEAD_BODY_BYTES));
  if (!body.success) return Response.json({ error: "invalid_request" }, { status: 400 });
  const { website, reportId, ...lead } = body.data;

  // Honeypot filled: look successful so the bot moves on, store nothing.
  if (website) return Response.json({ ok: true, emailSent: true });

  const store = getCounterStore();
  const db = getDatabase();
  if (!store || !db) return Response.json({ error: "unavailable" }, { status: 503 });

  try {
    const rate = await checkRateLimit(store, "leads", clientIp(request), Date.now(), LEAD_LIMITS);
    if (!rate.ok) {
      return Response.json(
        { error: "rate_limited" },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } },
      );
    }

    // Only link a report that exists; an unknown id is dropped, not an error.
    const stored = reportId ? await db.getReport(reportId) : null;
    const leadId = await db.insertLead({ ...lead, reportId: stored?.id });

    const recipient = await checkRateLimit(store, "lead-email", hashEmail(lead.email), Date.now(), EMAIL_RECIPIENT_LIMITS);
    const sent = recipient.ok
      ? await sendEmail(buildLeadEmail({
          to: lead.email,
          intent: lead.intent,
          report: stored?.report,
          reportUrl: stored ? reportUrl(stored.id) : undefined,
        }))
      : "skipped";
    if (sent === "sent") await db.markLeadEmailed(leadId);

    // Never log the address or company.
    console.info(JSON.stringify({ event: "lead.saved", intent: lead.intent, withReport: Boolean(stored), email: sent }));
    return Response.json({ ok: true, emailSent: sent === "sent" });
  } catch (error) {
    console.error("leads: failed to save", error);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
