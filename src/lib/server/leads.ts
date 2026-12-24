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
  report_id: string;
}

/** Stores a lead. Returns its id, or null if the database is not configured or the insert fails. */
export async function insertLead(row: LeadRow): Promise<string | null> {
  const db = getSupabase();
  if (!db) return null;
  const { data, error } = await db.from("leads").insert(row).select("id").single();
  if (error || !data) {
    console.error("leads: insert failed", error?.message);
    return null;
  }
  return data.id as string;
}

/** Records whether the lead's email went out. Best effort: a failure here is only logged. */
export async function markLeadEmail(id: string, sent: boolean | null): Promise<void> {
  const db = getSupabase();
  if (!db) return;
  const { error } = await db.from("leads").update({ email_sent: sent }).eq("id", id);
  if (error) console.error("leads: email status update failed", error.message);
}
