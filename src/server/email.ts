import "server-only";
import type { Email } from "@/leads/email";

/**
 * Sends through Resend's HTTP API (no SDK: one POST). Without RESEND_API_KEY the
 * email is skipped and the lead is still saved; the API tells the visitor so.
 */
const SEND_TIMEOUT_MS = 5_000;

export type SendResult = "sent" | "not_configured" | "failed";

export async function sendEmail(email: Email): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return "not_configured";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [email.to], subject: email.subject, text: email.text, html: email.html }),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) {
      // Log the status only: the body can echo the recipient's address.
      console.error(JSON.stringify({ event: "email.failed", status: res.status }));
      return "failed";
    }
    return "sent";
  } catch (error) {
    console.error(JSON.stringify({ event: "email.failed", error: error instanceof Error ? error.name : "unknown" }));
    return "failed";
  }
}
