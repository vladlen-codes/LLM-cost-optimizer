import "server-only";
import { neon } from "@neondatabase/serverless";
import type { WorkloadLine } from "@/domain/workload";
import type { LeadIntent } from "@/leads/schema";
import type { StoredReport } from "@/reports/schema";

/**
 * Persistence for reports and leads. Schema: db/schema.sql.
 *
 * Production uses Postgres (Neon's HTTP driver, one round trip per query, no
 * connection pool to manage on serverless). Local dev and tests use memory.
 * `getDatabase` returns null in production without DATABASE_URL: callers answer
 * 503 rather than pretend to have saved something.
 */

export interface NewLead {
  email: string;
  company?: string;
  role?: string;
  spendBand?: string;
  intent: LeadIntent;
  reportId?: string;
}

export interface Database {
  insertReport(report: StoredReport, workload: WorkloadLine[]): Promise<void>;
  getReport(id: string): Promise<StoredReport | null>;
  /** Returns the new lead's id. */
  insertLead(lead: NewLead): Promise<number>;
  markLeadEmailed(id: number): Promise<void>;
}

export class MemoryDatabase implements Database {
  reports = new Map<string, { report: StoredReport; workload: WorkloadLine[] }>();
  leads: (NewLead & { id: number; emailSent: boolean })[] = [];

  async insertReport(report: StoredReport, workload: WorkloadLine[]) {
    if (this.reports.has(report.id)) throw new Error("duplicate report id");
    // Store a copy, as a real database would.
    this.reports.set(report.id, structuredClone({ report, workload }));
  }

  async getReport(id: string) {
    const row = this.reports.get(id);
    return row ? structuredClone(row.report) : null;
  }

  async insertLead(lead: NewLead) {
    const id = this.leads.length + 1;
    this.leads.push({ ...structuredClone(lead), id, emailSent: false });
    return id;
  }

  async markLeadEmailed(id: number) {
    const lead = this.leads.find((l) => l.id === id);
    if (lead) lead.emailSent = true;
  }
}

export class PostgresDatabase implements Database {
  private sql;

  constructor(url: string) {
    this.sql = neon(url);
  }

  async insertReport(report: StoredReport, workload: WorkloadLine[]) {
    await this.sql`
      insert into reports (id, created_at, prices_checked_on, workload, report)
      values (${report.id}, ${report.createdAt}, ${report.pricesCheckedOn},
              ${JSON.stringify(workload)}::jsonb, ${JSON.stringify(report.report)}::jsonb)`;
  }

  async getReport(id: string) {
    const rows = await this.sql`
      select id, created_at, prices_checked_on::text as prices_checked_on, report
      from reports where id = ${id}`;
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id as string,
      createdAt: new Date(row.created_at as string).toISOString(),
      pricesCheckedOn: row.prices_checked_on as string,
      report: row.report as StoredReport["report"],
    };
  }

  async insertLead(lead: NewLead) {
    const rows = await this.sql`
      insert into leads (email, company, role, spend_band, intent, report_id)
      values (${lead.email}, ${lead.company ?? null}, ${lead.role ?? null},
              ${lead.spendBand ?? null}, ${lead.intent}, ${lead.reportId ?? null})
      returning id`;
    return Number(rows[0].id);
  }

  async markLeadEmailed(id: number) {
    await this.sql`update leads set email_sent_at = now() where id = ${id}`;
  }
}

// Kept on globalThis so route handlers and pages share one dev database even if
// the bundler loads this module more than once.
const globalForDb = globalThis as unknown as { devDatabase?: MemoryDatabase };

export function getDatabase(): Database | null {
  const url = process.env.DATABASE_URL;
  if (url) return new PostgresDatabase(url);
  if (process.env.NODE_ENV === "production") return null;
  globalForDb.devDatabase ??= new MemoryDatabase();
  return globalForDb.devDatabase;
}
