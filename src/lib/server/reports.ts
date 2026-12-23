import "server-only";
import { cache } from "react";
import { WorkloadSchema, type WorkloadLine } from "@/lib/domain";
import { evaluateWorkload } from "@/lib/engine/engine";
import { getModel } from "@/lib/pricing/catalog";
import { newReportId, ReportIdSchema } from "@/lib/reports";
import { getSupabase } from "./supabase";

/** Stores a workload as a report. Returns its id, or null if the database is unavailable. */
export async function createReport(lines: WorkloadLine[], ipHash: string): Promise<string | null> {
  const db = getSupabase();
  if (!db) return null;
  const { totals } = evaluateWorkload(lines);
  // A collision at 59 bits is vanishingly rare; retry once anyway rather than fail.
  for (let attempt = 0; attempt < 2; attempt++) {
    const id = newReportId();
    const { error } = await db.from("reports").insert({
      id,
      workload: lines,
      current_monthly: totals.currentMonthly,
      monthly_savings: totals.monthlySavings,
      ip_hash: ipHash,
    });
    if (!error) return id;
    if (error.code !== "23505") {
      console.error("reports: insert failed", error.message);
      return null;
    }
  }
  return null;
}

export interface StoredReport {
  id: string;
  createdAt: string;
  lines: WorkloadLine[];
}

/**
 * Loads a report for the public page. Cached per request, so generateMetadata
 * and the page share one database read. Returns null for unknown ids and for
 * workloads that no longer validate (e.g. a model removed from the catalogue).
 */
export const getReport = cache(async (id: string): Promise<StoredReport | null> => {
  if (!ReportIdSchema.safeParse(id).success) return null;
  const db = getSupabase();
  if (!db) return null;
  const { data, error } = await db.from("reports").select("id, created_at, workload").eq("id", id).maybeSingle();
  if (error || !data) return null;
  const parsed = WorkloadSchema.safeParse({ lines: data.workload });
  if (!parsed.success || parsed.data.lines.some((l) => !getModel(l.modelId))) return null;
  return { id: data.id, createdAt: data.created_at, lines: parsed.data.lines };
});
