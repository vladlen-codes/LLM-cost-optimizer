import { describe, expect, it } from "vitest";
import { LeadRequestSchema } from "./schema";

const base = { email: "Dana@Example.com ", intent: "consultation" };

describe("LeadRequestSchema", () => {
  it("accepts an email alone and normalises it", () => {
    const parsed = LeadRequestSchema.parse(base);
    expect(parsed.email).toBe("dana@example.com");
    expect(parsed.company).toBeUndefined();
  });

  it("treats empty optional fields from the form as absent", () => {
    const parsed = LeadRequestSchema.parse({ ...base, company: "", role: "", spendBand: "", reportId: "", website: "" });
    expect(parsed).toEqual({ email: "dana@example.com", intent: "consultation" });
  });

  it("keeps valid optional fields", () => {
    const parsed = LeadRequestSchema.parse({ ...base, company: " Acme ", role: "finance", spendBand: "10k_50k", reportId: "abcDEF123456" });
    expect(parsed).toMatchObject({ company: "Acme", role: "finance", spendBand: "10k_50k", reportId: "abcDEF123456" });
  });

  it.each([
    ["a malformed email", { email: "not-an-email" }],
    ["an over-long email", { email: `${"a".repeat(250)}@x.co` }],
    ["an over-long company", { company: "x".repeat(101) }],
    ["an unknown role", { role: "ceo" }],
    ["an unknown spend band", { spendBand: "lots" }],
    ["an unknown intent", { intent: "newsletter" }],
    ["a report id that isn't ours", { reportId: "../../etc" }],
  ])("rejects %s", (_name, patch) => {
    expect(LeadRequestSchema.safeParse({ ...base, ...patch }).success).toBe(false);
  });
});
