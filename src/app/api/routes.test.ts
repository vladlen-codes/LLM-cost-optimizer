import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The reports and leads route handlers, end to end against the in-memory
 * database and counters (what local dev uses). No network: without
 * RESEND_API_KEY the email is skipped.
 */
vi.mock("server-only", () => ({}));

const { MemoryDatabase } = await import("@/server/db");
const reportsRoute = await import("./reports/route");
const leadsRoute = await import("./leads/route");

const LINE = {
  id: "line-1", label: "Support bot", modelId: "openai/gpt-6.3-astra", requestsPerMonth: 40_000,
  avgInputTokens: 3_000, avgOutputTokens: 400, taskType: "chat", quality: "good-enough",
  cachedPrefixShare: 0.6, batchableShare: 0,
};

let ipCounter = 0;
function post(path: string, body: unknown, ip = `10.0.0.${++ipCounter}`) {
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function db() {
  return (globalThis as unknown as { devDatabase: InstanceType<typeof MemoryDatabase> }).devDatabase;
}

beforeEach(() => {
  (globalThis as unknown as { devDatabase?: unknown }).devDatabase = new MemoryDatabase();
});

describe("POST /api/reports", () => {
  it("re-runs the engine on the server and ignores numbers sent by the browser", async () => {
    const res = await reportsRoute.POST(post("/api/reports", { lines: [LINE], report: { annualSavings: 1e12 } }));
    expect(res.status).toBe(201);
    const { id } = await res.json();
    const stored = await db().getReport(id);
    expect(stored?.report.annualSavings).toBeLessThan(1e7);
    expect(stored?.report.lines[0].title).toBe("Support bot");
  });

  it("rejects invalid workloads and oversized bodies", async () => {
    expect((await reportsRoute.POST(post("/api/reports", { lines: [] }))).status).toBe(400);
    expect((await reportsRoute.POST(post("/api/reports", "not json"))).status).toBe(400);
    const huge = { lines: [{ ...LINE, label: "x".repeat(40_000) }] };
    expect((await reportsRoute.POST(post("/api/reports", huge))).status).toBe(400);
  });
});

describe("POST /api/leads", () => {
  async function saveReport() {
    const res = await reportsRoute.POST(post("/api/reports", { lines: [LINE] }));
    return (await res.json()).id as string;
  }

  it("saves the lead linked to its report, and the shared report never contains it", async () => {
    const reportId = await saveReport();
    const res = await leadsRoute.POST(post("/api/leads", {
      email: "dana@acme-secret.com", company: "Acme Secret Corp", intent: "consultation", reportId,
    }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, emailSent: false }); // no email provider in tests

    expect(db().leads).toHaveLength(1);
    expect(db().leads[0]).toMatchObject({ email: "dana@acme-secret.com", company: "Acme Secret Corp", reportId });
    const shared = JSON.stringify(await db().getReport(reportId));
    expect(shared).not.toContain("dana@acme-secret.com");
    expect(shared).not.toContain("Acme Secret");
  });

  it("drops a report id that doesn't exist instead of failing", async () => {
    const res = await leadsRoute.POST(post("/api/leads", { email: "a@b.co", intent: "report", reportId: "abcDEF123456" }));
    expect(res.status).toBe(200);
    expect(db().leads[0].reportId).toBeUndefined();
  });

  it("answers a filled honeypot like a success and stores nothing", async () => {
    const res = await leadsRoute.POST(post("/api/leads", { email: "bot@spam.co", intent: "report", website: "http://spam" }));
    expect(res.status).toBe(200);
    expect(db().leads).toHaveLength(0);
  });

  it("rate-limits an IP after 3 leads a minute", async () => {
    const ip = "10.9.9.9";
    const statuses = [];
    for (let i = 0; i < 4; i++) {
      statuses.push((await leadsRoute.POST(post("/api/leads", { email: `p${i}@b.co`, intent: "report" }, ip))).status);
    }
    expect(statuses).toEqual([200, 200, 200, 429]);
    expect(db().leads).toHaveLength(3);
  });

  it("rejects a bad email with 400 and stores nothing", async () => {
    expect((await leadsRoute.POST(post("/api/leads", { email: "nope", intent: "report" }))).status).toBe(400);
    expect(db().leads).toHaveLength(0);
  });
});
