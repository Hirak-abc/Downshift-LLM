/**
 * Deterministic cost engine. No LLM is involved in any number produced here.
 *
 * Levers are applied in a fixed order, each on the output of the previous one,
 * so every dollar of savings is counted exactly once:
 *
 *   1. Model switch  - pick the target model first; every later lever is priced
 *                      on the target, never on a model we told the user to leave.
 *   2. Routing       - send a share of easy requests to a cheap model.
 *   3. Caching       - price the repeated prefix at cache rates, per model.
 *   4. Batch         - discount the share of traffic that can wait.
 *   5. Commit        - Meterline's flat discount on whatever is left.
 *
 * Model choice comes first because it changes the prices every other lever uses.
 * Commit comes last because it is a discount on the final bill.
 */
import type { Model, QualityRequirement, TaskType, TokenPrices, WorkloadLine } from "@/lib/domain";
import { QUALITY_REQUIREMENT_LABELS, REQUIRED_TIER, TASK_TYPE_LABELS } from "@/lib/domain";
import { MODELS, requireModel } from "@/lib/pricing/catalog";

export const ASSUMPTIONS = {
  /** Cache entries live 5 minutes (Anthropic's default TTL; the shortest among providers). */
  cacheTtlMinutes: 5,
  /** Providers only cache prefixes of roughly this size or more. */
  minCacheablePrefixTokens: 1024,
  /** Share of requests a router can send to a small model (see ARCHITECTURE.md). */
  routingEasyShare: 0.3,
  /** Worst quality tier a router may send easy requests to. */
  routerMaxTier: 2,
  /** Meterline committed-capacity discount, flat off list price, per the brief. */
  commitDiscount: 0.2,
  minutesPerMonth: 30 * 24 * 60,
  /** Savings bands that change what the results page says. */
  highSavingsUsd: 1000,
  lowSavingsUsd: 50,
} as const;

export const LEVERS = ["modelSwitch", "routing", "caching", "batch"] as const;
export type Lever = (typeof LEVERS)[number];

/** A slice of a line's traffic served by one model. */
export interface Segment {
  model: Model;
  requests: number;
}

export interface ModelOption {
  model: Model;
  tier: number;
  /** Monthly cost with caching and batch applied (no routing, no commit). */
  monthlyCost: number;
  tradeOff: string;
}

export interface LineResult {
  lineId: string;
  label: string;
  taskType: TaskType;
  quality: QualityRequirement;
  current: Model;
  target: Model;
  router: Model | null;
  currentMeetsRequirement: boolean;
  /** Monthly cost after each step, in order. */
  costs: {
    current: number;
    afterModelSwitch: number;
    afterRouting: number;
    afterCaching: number;
    afterBatch: number;
    afterCommit: number;
  };
  savings: Record<Lever, number> & { commit: number };
  reason: string;
  options: ModelOption[];
}

export type SavingsBand = "high" | "normal" | "low";

export interface Report {
  lines: LineResult[];
  totals: {
    currentMonthly: number;
    /** Self-serve optimised spend: all levers except Meterline's commit. */
    optimisedMonthly: number;
    monthlySavings: number;
    annualSavings: number;
    /** Extra monthly savings from Meterline's committed-capacity discount. */
    commitMonthly: number;
    withMeterlineMonthly: number;
  };
  leverTotals: Record<Lever, number>;
  band: SavingsBand;
}

/** Prices for one request, switching to long-context rates above the threshold. */
export function pricesFor(model: Model, inputTokens: number): TokenPrices {
  const lc = model.pricing.longContext;
  return lc && inputTokens > lc.thresholdTokens ? lc : model.pricing;
}

/** List-price cost of `requests` requests, no caching or batch. */
export function listCost(model: Model, requests: number, line: WorkloadLine): number {
  const p = pricesFor(model, line.inputTokens);
  return (requests * (line.inputTokens * p.input + line.outputTokens * p.output)) / 1e6;
}

/**
 * Cost with prompt caching. Each cache window (TTL) pays at least one write of the
 * prefix, assuming traffic is spread across the month; every other request reads it.
 * Never more than the uncached cost: nobody keeps caching on when it loses money.
 */
export function cachedCost(model: Model, requests: number, line: WorkloadLine): number {
  const uncached = listCost(model, requests, line);
  const p = pricesFor(model, line.inputTokens);
  const prefix = line.inputTokens * line.cachedPrefixShare;
  if (p.cacheRead === null || p.cacheWrite === null || prefix < ASSUMPTIONS.minCacheablePrefixTokens) {
    return uncached;
  }
  const windows = ASSUMPTIONS.minutesPerMonth / ASSUMPTIONS.cacheTtlMinutes;
  const writes = Math.min(requests, windows);
  const reads = requests - writes;
  const rest = line.inputTokens - prefix;
  const cost =
    (requests * (rest * p.input + line.outputTokens * p.output) + writes * prefix * p.cacheWrite + reads * prefix * p.cacheRead) /
    1e6;
  return Math.min(uncached, cost);
}

/** Applies the batch / off-peak multiplier to the share of traffic that can wait. */
export function batchedCost(model: Model, cost: number, batchableShare: number): number {
  const m = model.pricing.batchMultiplier;
  if (m === null) return cost;
  return cost * (1 - batchableShare * (1 - m));
}

/** Monthly cost of a segment with caching and batch applied. */
function optimisedSegmentCost(seg: Segment, line: WorkloadLine): number {
  return batchedCost(seg.model, cachedCost(seg.model, seg.requests, line), line.batchableShare);
}

export function meetsRequirement(model: Model, task: TaskType, quality: QualityRequirement): boolean {
  return model.tiers[task] <= REQUIRED_TIER[quality];
}

function tradeOff(option: Model, current: Model, task: TaskType, quality: QualityRequirement): string {
  if (option.id === current.id) return "Your current model, with caching and batch applied. No migration.";
  const extra = option.tiers[task] < REQUIRED_TIER[quality] ? " Higher quality tier than you asked for." : "";
  return option.provider === current.provider
    ? `Same provider: change the model name and re-run your evals.${extra}`
    : `New provider: new API key and SDK, re-test prompts before switching.${extra}`;
}

function pct(from: number, to: number): number {
  return from > 0 ? Math.round((1 - to / from) * 100) : 0;
}

export function evaluateLine(line: WorkloadLine): LineResult {
  const current = requireModel(line.modelId);
  const R = line.requestsPerMonth;
  const { taskType: task, quality } = line;

  // 1. Model switch: cheapest eligible model, judged on its fully optimised cost.
  const eligible = MODELS.filter((m) => !m.legacy && m.id !== current.id && meetsRequirement(m, task, quality));
  const ranked = [current, ...eligible]
    .map((m) => ({ model: m, cost: optimisedSegmentCost({ model: m, requests: R }, line) }))
    .sort((a, b) => a.cost - b.cost);
  // Stable sort keeps `current` first on ties, so we never recommend a pointless switch.
  const target = ranked[0].model;

  const costCurrent = listCost(current, R, line);
  const afterModelSwitch = listCost(target, R, line);

  // 2. Routing: the easy share goes to the model that serves it cheapest once caching
  //    and batch are applied, and only if that beats keeping it on the target.
  const easyRequests = R * ASSUMPTIONS.routingEasyShare;
  // Easy requests still need a model that is at least "good enough" (tier 2) for the task.
  const cheapest = MODELS.filter((m) => !m.legacy && m.tiers[task] <= ASSUMPTIONS.routerMaxTier)
    .map((m) => ({ model: m, cost: optimisedSegmentCost({ model: m, requests: easyRequests }, line) }))
    .sort((a, b) => a.cost - b.cost)[0];
  const routable =
    quality !== "cheapest" &&
    R > 0 &&
    cheapest.model.id !== target.id &&
    cheapest.cost < optimisedSegmentCost({ model: target, requests: easyRequests }, line);
  const router = cheapest.model;
  const share = routable ? ASSUMPTIONS.routingEasyShare : 0;
  const segments: Segment[] = routable
    ? [
        { model: target, requests: R * (1 - share) },
        { model: router, requests: R * share },
      ]
    : [{ model: target, requests: R }];
  const afterRouting = segments.reduce((s, seg) => s + listCost(seg.model, seg.requests, line), 0);

  // 3. Caching, on the post-routing segments.
  const cached = segments.map((seg) => cachedCost(seg.model, seg.requests, line));
  const afterCaching = cached.reduce((a, b) => a + b, 0);

  // 4. Batch, on the post-caching cost.
  const afterBatch = segments.reduce((s, seg, i) => s + batchedCost(seg.model, cached[i], line.batchableShare), 0);

  // 5. Meterline commit.
  const afterCommit = afterBatch * (1 - ASSUMPTIONS.commitDiscount);

  const currentMeetsRequirement = meetsRequirement(current, task, quality);
  const label = QUALITY_REQUIREMENT_LABELS[quality].toLowerCase();
  const taskLabel = TASK_TYPE_LABELS[task].toLowerCase();
  let reason: string;
  if (target.id !== current.id) {
    const cheaperBy = pct(costCurrent, afterModelSwitch);
    const how = cheaperBy > 0 ? `${cheaperBy}% cheaper per request at list price` : "cheaper once caching and batch are applied";
    reason = `${target.name} is tier ${target.tiers[task]} for ${taskLabel}, which meets "${label}", and is ${how}.`;
  } else if (!currentMeetsRequirement) {
    reason = `${current.name} is below the tier you asked for on ${taskLabel}, and every model that meets it costs more, so we only optimise how you call it.`;
  } else {
    reason = `${current.name} is already the cheapest model that meets "${label}" for ${taskLabel}; savings come from how you call it.`;
  }

  return {
    lineId: line.id,
    label: line.label,
    taskType: task,
    quality,
    current,
    target,
    router: routable ? router : null,
    currentMeetsRequirement,
    costs: { current: costCurrent, afterModelSwitch, afterRouting, afterCaching, afterBatch, afterCommit },
    savings: {
      modelSwitch: costCurrent - afterModelSwitch,
      routing: afterModelSwitch - afterRouting,
      caching: afterRouting - afterCaching,
      batch: afterCaching - afterBatch,
      commit: afterBatch - afterCommit,
    },
    reason,
    options: ranked.slice(0, 3).map(({ model, cost }) => ({
      model,
      tier: model.tiers[task],
      monthlyCost: cost,
      tradeOff: tradeOff(model, current, task, quality),
    })),
  };
}

export function bandFor(monthlySavings: number): SavingsBand {
  if (monthlySavings > ASSUMPTIONS.highSavingsUsd) return "high";
  if (monthlySavings < ASSUMPTIONS.lowSavingsUsd) return "low";
  return "normal";
}

export function evaluateWorkload(lines: WorkloadLine[]): Report {
  const results = lines.map(evaluateLine);
  const sum = (f: (r: LineResult) => number) => results.reduce((s, r) => s + f(r), 0);
  const currentMonthly = sum((r) => r.costs.current);
  const optimisedMonthly = sum((r) => r.costs.afterBatch);
  const monthlySavings = currentMonthly - optimisedMonthly;
  const withMeterlineMonthly = sum((r) => r.costs.afterCommit);
  const leverTotals = Object.fromEntries(LEVERS.map((l) => [l, sum((r) => r.savings[l])])) as Record<Lever, number>;
  return {
    lines: results,
    totals: {
      currentMonthly,
      optimisedMonthly,
      monthlySavings,
      annualSavings: monthlySavings * 12,
      commitMonthly: optimisedMonthly - withMeterlineMonthly,
      withMeterlineMonthly,
    },
    leverTotals,
    band: bandFor(monthlySavings),
  };
}
