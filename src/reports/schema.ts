import { WorkloadSchema } from "@/domain/workload";
import type { ReportView } from "@/components/results/present";

/**
 * A saved, shareable report.
 *
 * The client sends only the workload; the server re-runs the engine, so a shared
 * page can't show numbers our engine didn't produce. Nothing here identifies the
 * visitor: emails and companies live in the leads table, which points to reports
 * and never the other way round.
 */
export const ReportRequestSchema = WorkloadSchema;

/** 12 base-62 characters: about 71 bits, so links can't be guessed or enumerated. */
export const REPORT_ID_PATTERN = /^[A-Za-z0-9]{12}$/;

/** A JSON body of 20 lines with long labels is ~10 KB; anything far bigger is not a workload. */
export const MAX_REPORT_BODY_BYTES = 32 * 1024;

export interface StoredReport {
  id: string;
  createdAt: string; // ISO 8601
  /** The price-check date of the catalogue the numbers came from. */
  pricesCheckedOn: string;
  report: ReportView;
}
