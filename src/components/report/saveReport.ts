import type { WorkloadLine } from "@/domain/workload";

/** POST the workload; the server re-runs the engine and returns the report's id. */
export async function saveReport(lines: WorkloadLine[]): Promise<string> {
  const res = await fetch("/api/reports", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lines }),
  });
  const body = (await res.json().catch(() => null)) as { id?: string; error?: string } | null;
  if (!res.ok || !body?.id) throw new Error(body?.error ?? `HTTP ${res.status}`);
  return body.id;
}
