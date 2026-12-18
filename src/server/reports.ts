import "server-only";
import { cacheLife } from "next/cache";
import { REPORT_ID_PATTERN, type StoredReport } from "@/reports/schema";
import { getDatabase } from "./db";

/**
 * A saved report, by id. Reports never change after they are saved, so the page,
 * its metadata and its social image share one cached read for as long as Next
 * keeps it. A malformed id never reaches the database.
 */
export async function loadReport(id: string): Promise<StoredReport | null> {
  "use cache";
  cacheLife("max");
  if (!REPORT_ID_PATTERN.test(id)) return null;
  const db = getDatabase();
  // Throw rather than return null, so a misconfiguration isn't cached as "not found".
  if (!db) throw new Error("No database configured");
  return db.getReport(id);
}
