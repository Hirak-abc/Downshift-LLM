import "server-only";
import { getSupabase } from "./supabase";

export interface LeadRow {
  kind: string;
  email: string;
  company: string | null;
  role: string | null;
  spend_band: string | null;
  workload: unknown;
  current_monthly: number;
  monthly_savings: number;
  ip_hash: string;
}

/** Stores a lead. Returns false if the database is not configured or the insert fails. */
export async function insertLead(row: LeadRow): Promise<boolean> {
  const db = getSupabase();
  if (!db) return false;
  const { error } = await db.from("leads").insert(row);
  if (error) console.error("leads: insert failed", error.message);
  return !error;
}
