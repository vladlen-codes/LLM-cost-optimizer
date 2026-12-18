import { z } from "zod";

/**
 * What a visitor can send us. Shared by the form (client) and /api/leads (server),
 * so both reject the same things. Only the email is required.
 */

/** Why they left their email. Decides the email's wording and how sales follows up. */
export const LEAD_INTENTS = ["consultation", "price_alert", "report"] as const;
export type LeadIntent = (typeof LEAD_INTENTS)[number];

export const ROLES = ["engineering", "product", "finance", "founder", "other"] as const;
export const ROLE_LABELS: Record<(typeof ROLES)[number], string> = {
  engineering: "Engineering",
  product: "Product",
  finance: "Finance / ops",
  founder: "Founder / executive",
  other: "Something else",
};

export const SPEND_BANDS = ["under_1k", "1k_10k", "10k_50k", "over_50k"] as const;
export const SPEND_BAND_LABELS: Record<(typeof SPEND_BANDS)[number], string> = {
  under_1k: "Under $1,000 a month",
  "1k_10k": "$1,000–$10,000 a month",
  "10k_50k": "$10,000–$50,000 a month",
  over_50k: "Over $50,000 a month",
};

/** RFC 5321 caps an address at 254 characters. */
export const MAX_EMAIL_CHARS = 254;
export const MAX_COMPANY_CHARS = 100;

/** Empty optional fields arrive as "" from the form; store them as absent. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" || value === null ? undefined : value), schema.optional());

export const LeadRequestSchema = z.object({
  email: z.string().trim().toLowerCase().max(MAX_EMAIL_CHARS).pipe(z.email()),
  company: optional(z.string().trim().max(MAX_COMPANY_CHARS)),
  role: optional(z.enum(ROLES)),
  spendBand: optional(z.enum(SPEND_BANDS)),
  intent: z.enum(LEAD_INTENTS),
  /** The saved report this lead came from, so the email can link to it. */
  reportId: optional(z.string().regex(/^[A-Za-z0-9]{12}$/)),
  /**
   * Honeypot: hidden from people and screen readers, so only bots fill it.
   * Not rejected by the schema: the API answers "ok" and drops the lead, so
   * a bot learns nothing.
   */
  website: optional(z.string().max(200)),
});
export type LeadRequest = z.infer<typeof LeadRequestSchema>;
