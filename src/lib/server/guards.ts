import "server-only";
import { createHash } from "node:crypto";
import { getSupabase } from "./supabase";

/**
 * Abuse protection backed by Postgres functions (supabase/migrations/0001_abuse_protection.sql).
 * Everything fails closed: if the database cannot confirm a request is within limits,
 * the request is refused. That is what keeps the LLM bill bounded.
 */

export interface RateLimitRule {
  name: string;
  windowSeconds: number;
  limit: number;
}

export type GuardResult = { ok: true } | { ok: false; reason: "rate_limited" | "budget_exhausted" | "unavailable" };

/** Best-effort client IP from proxy headers (Vercel sets x-forwarded-for). */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headers.get("x-real-ip") ?? "unknown";
}

/** IPs are hashed before storage; we never keep raw addresses. */
export function hashIp(ip: string): string {
  const salt = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32);
}

export async function checkRateLimits(scope: string, ip: string, rules: RateLimitRule[]): Promise<GuardResult> {
  const db = getSupabase();
  if (!db) return { ok: false, reason: "unavailable" };
  const ipHash = hashIp(ip);
  for (const rule of rules) {
    const { data, error } = await db.rpc("hit_rate_limit", {
      p_bucket: `${scope}:${rule.name}:${ipHash}`,
      p_window_seconds: rule.windowSeconds,
      p_limit: rule.limit,
    });
    if (error) return { ok: false, reason: "unavailable" };
    if (data !== true) return { ok: false, reason: "rate_limited" };
  }
  return { ok: true };
}

/** Reserves the worst-case cost of one LLM call against today's hard cap. */
export async function reserveLlmBudget(costUsd: number, capUsd: number): Promise<GuardResult> {
  const db = getSupabase();
  if (!db) return { ok: false, reason: "unavailable" };
  const { data, error } = await db.rpc("reserve_llm_budget", { p_cost: costUsd, p_cap: capUsd });
  if (error) return { ok: false, reason: "unavailable" };
  return data === true ? { ok: true } : { ok: false, reason: "budget_exhausted" };
}
