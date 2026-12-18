import { ENGINE_CONTEXT } from "@/data";
import { PRICES_CHECKED_ON } from "@/data/models";
import { tierOf } from "@/data/tiers";
import type { WorkloadLine } from "@/domain/workload";
import { optimizeWorkload } from "@/engine/optimize";
import { presentReport } from "@/components/results/present";
import type { StoredReport } from "./schema";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/** 12 characters from a CSPRNG, without modulo bias (bytes >= 248 are redrawn). */
export function newReportId(random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  let id = "";
  while (id.length < 12) {
    for (const byte of random(16)) {
      if (byte < 248 && id.length < 12) id += ALPHABET[byte % 62];
    }
  }
  return id;
}

/** Re-run the engine on the server so the saved numbers are ours, not the browser's. */
export function buildStoredReport(lines: WorkloadLine[], id: string, now: Date): StoredReport {
  return {
    id,
    createdAt: now.toISOString(),
    pricesCheckedOn: PRICES_CHECKED_ON,
    report: presentReport(optimizeWorkload(lines, ENGINE_CONTEXT), tierOf),
  };
}
