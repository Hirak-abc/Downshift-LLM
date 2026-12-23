/**
 * Turns an engine Report into the rows and sentences the results page shows.
 * Pure, so the results page and the public report page render the same thing.
 */
import type { QualityTier } from "@/lib/domain";
import { ASSUMPTIONS, type LineResult, type Report } from "@/lib/engine/engine";

export interface LeverRow {
  key: string;
  label: string;
  /** Monthly saving in USD; negative means this step on its own adds cost. */
  value: number;
  detail: string;
  /** Meterline's commit is optional and shown apart from the self-serve levers. */
  optional?: boolean;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function leverRows(report: Report): LeverRow[] {
  const t = report.leverTotals;
  return [
    {
      key: "modelSwitch",
      label: "Switch model",
      value: t.modelSwitch,
      detail: "Move each line to the cheapest current model that meets its quality requirement.",
    },
    {
      key: "routing",
      label: "Route easy requests",
      value: t.routing,
      detail: `Send an assumed ${pct(ASSUMPTIONS.routingEasyShare)} of requests to a cheaper model that is still good enough for the task.`,
    },
    {
      key: "caching",
      label: "Prompt caching",
      value: t.caching,
      detail: `Bill the repeated prompt prefix at cache-read rates (${ASSUMPTIONS.cacheTtlMinutes}-minute cache, prefixes of ${ASSUMPTIONS.minCacheablePrefixTokens.toLocaleString("en-US")}+ tokens).`,
    },
    {
      key: "batch",
      label: "Batch API",
      value: t.batch,
      detail: "Send traffic that can wait up to 24 hours through the provider's batch or off-peak discount.",
    },
    {
      key: "commit",
      label: `Meterline commit (−${pct(ASSUMPTIONS.commitDiscount)})`,
      value: report.totals.commitMonthly,
      detail: `Optional: Meterline's committed-capacity discount, a flat ${pct(ASSUMPTIONS.commitDiscount)} off the optimised bill.`,
      optional: true,
    },
  ];
}

/** Share of today's spend the self-serve levers remove, 0–1. */
export function savingsShare(report: Report): number {
  const { currentMonthly, monthlySavings } = report.totals;
  return currentMonthly > 0 ? Math.max(0, monthlySavings / currentMonthly) : 0;
}

export const TIER_LABELS: Record<QualityTier, string> = {
  1: "Tier 1 · frontier",
  2: "Tier 2 · good enough",
  3: "Tier 3 · small",
};

export interface StepRow {
  label: string;
  /** Monthly cost after this step. */
  cost: number;
  /** Saving this step adds (cost before minus cost after). */
  saving: number;
}

/** A line's cost after each lever, in the order they are applied. */
export function stepRows(line: LineResult): StepRow[] {
  const c = line.costs;
  const rows: StepRow[] = [
    { label: "Today, at list price", cost: c.current, saving: 0 },
    { label: line.target.id === line.current.id ? "Keep model" : `Switch to ${line.target.name}`, cost: c.afterModelSwitch, saving: line.savings.modelSwitch },
  ];
  if (line.router) rows.push({ label: `Route ${pct(ASSUMPTIONS.routingEasyShare)} to ${line.router.name}`, cost: c.afterRouting, saving: line.savings.routing });
  rows.push(
    { label: "Prompt caching", cost: c.afterCaching, saving: line.savings.caching },
    { label: "Batch API", cost: c.afterBatch, saving: line.savings.batch },
  );
  return rows;
}
