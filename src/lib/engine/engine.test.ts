import { describe, expect, it } from "vitest";
import type { WorkloadLine } from "@/lib/domain";
import { requireModel } from "@/lib/pricing/catalog";
import { ASSUMPTIONS, bandFor, batchedCost, cachedCost, evaluateLine, evaluateWorkload, listCost, pricesFor } from "./engine";

function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "l1",
    label: "",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 1000,
    inputTokens: 1000,
    outputTokens: 500,
    taskType: "chat",
    quality: "good_enough",
    cachedPrefixShare: 0,
    batchableShare: 0,
    ...overrides,
  };
}

describe("listCost", () => {
  it("prices input and output tokens per 1M at list price", () => {
    // 1000 req × (1000 × $8 + 500 × $40) / 1M = $28
    expect(listCost(requireModel("gpt-6.3-astra"), 1000, line())).toBeCloseTo(28, 10);
  });

  it("switches to long-context rates above the threshold", () => {
    const haiku = requireModel("claude-haiku-5-5");
    expect(pricesFor(haiku, 100_000).input).toBe(0.1);
    expect(pricesFor(haiku, 150_000).input).toBe(0.5);
  });
});

describe("cachedCost", () => {
  const opus = requireModel("claude-opus-5-5");
  const cacheLine = line({ modelId: opus.id, inputTokens: 10_000, outputTokens: 0, cachedPrefixShare: 0.5 });

  it("charges one write per cache window and reads for the rest", () => {
    // 8,640 five-minute windows: 8,640 writes at $5, 91,360 reads at $0.20, 5,000 uncached tokens at $4
    // = 2,000 + 216 + 91.36
    expect(cachedCost(opus, 100_000, cacheLine)).toBeCloseTo(2307.36, 6);
  });

  it("never costs more than not caching (low traffic means every request writes)", () => {
    expect(cachedCost(opus, 1000, cacheLine)).toBeCloseTo(listCost(opus, 1000, cacheLine), 10);
  });

  it("ignores prefixes below the provider minimum", () => {
    const short = line({ modelId: opus.id, inputTokens: 1500, cachedPrefixShare: 0.5 }); // 750-token prefix
    expect(cachedCost(opus, 100_000, short)).toBe(listCost(opus, 100_000, short));
  });
});

describe("batchedCost", () => {
  it("discounts only the share that can wait, and only where batch exists", () => {
    expect(batchedCost(requireModel("gpt-6.2-sol"), 100, 1)).toBe(50);
    expect(batchedCost(requireModel("gpt-6.2-sol"), 100, 0.5)).toBe(75);
    expect(batchedCost(requireModel("together-qwen3.5-9b"), 100, 1)).toBe(100);
  });
});

describe("evaluateLine", () => {
  it("does not double-count: levers are priced on the target model and sum to the total", () => {
    const l = line({
      modelId: "claude-fable-5-2",
      requestsPerMonth: 200_000,
      inputTokens: 6000,
      outputTokens: 400,
      cachedPrefixShare: 0.7,
      batchableShare: 0.4,
    });
    const r = evaluateLine(l);
    expect(r.target.id).not.toBe("claude-fable-5-2");

    const { modelSwitch, routing, caching, batch, commit } = r.savings;
    expect(modelSwitch + routing + caching + batch + commit).toBeCloseTo(r.costs.current - r.costs.afterCommit, 6);

    // Caching savings on the model we told them to leave are not real savings.
    const fable = requireModel("claude-fable-5-2");
    const cachingOnCurrent = listCost(fable, l.requestsPerMonth, l) - cachedCost(fable, l.requestsPerMonth, l);
    expect(caching).toBeLessThan(cachingOnCurrent);
    for (const v of Object.values(r.savings)) expect(v).toBeGreaterThanOrEqual(-1e-9);
  });

  it("only recommends models that meet the quality requirement", () => {
    const r = evaluateLine(line({ taskType: "codegen", quality: "frontier", requestsPerMonth: 50_000 }));
    expect(r.target.tiers.codegen).toBe(1);
    for (const o of r.options) expect(o.tier).toBe(1);
  });

  it("never recommends a legacy model", () => {
    const r = evaluateLine(line({ modelId: "gpt-4o", requestsPerMonth: 100_000 }));
    expect(r.target.legacy).toBeFalsy();
    for (const o of r.options.filter((o) => o.model.id !== "gpt-4o")) expect(o.model.legacy).toBeFalsy();
  });

  it("routes the assumed easy share to a cheaper model, but not when the user already wants the cheapest", () => {
    const frontier = evaluateLine(line({ quality: "frontier", requestsPerMonth: 100_000 }));
    expect(frontier.router).not.toBeNull();
    expect(frontier.savings.routing).toBeGreaterThan(0);

    const cheapest = evaluateLine(line({ quality: "cheapest", requestsPerMonth: 100_000 }));
    expect(cheapest.router).toBeNull();
    expect(cheapest.savings.routing).toBe(0);
  });

  it("applies the Meterline discount to the bill after every other lever", () => {
    const r = evaluateLine(line({ requestsPerMonth: 100_000, batchableShare: 0.5 }));
    expect(r.costs.afterCommit).toBeCloseTo(r.costs.afterBatch * (1 - ASSUMPTIONS.commitDiscount), 10);
  });

  it("keeps the current model when it is already the cheapest that qualifies", () => {
    const r = evaluateLine(line({ modelId: "mistral-5-nano", quality: "cheapest" }));
    expect(r.target.id).toBe("mistral-5-nano");
    expect(r.savings.modelSwitch).toBe(0);
    expect(r.reason).toMatch(/already the cheapest/);
  });
});

describe("evaluateWorkload", () => {
  it("reports an honest low band for small, efficient workloads", () => {
    const report = evaluateWorkload([line({ modelId: "mistral-5-nano", quality: "cheapest", requestsPerMonth: 10_000 })]);
    expect(report.totals.monthlySavings).toBeLessThan(ASSUMPTIONS.lowSavingsUsd);
    expect(report.band).toBe("low");
  });

  it("totals lines and lever contributions consistently", () => {
    const report = evaluateWorkload([
      line({ id: "a", modelId: "gpt-6.3-astra", requestsPerMonth: 40_000, inputTokens: 3000, cachedPrefixShare: 0.8 }),
      line({ id: "b", modelId: "claude-opus-5-5", taskType: "classification", requestsPerMonth: 200_000, batchableShare: 1 }),
    ]);
    const leverSum = Object.values(report.leverTotals).reduce((a, b) => a + b, 0);
    expect(leverSum).toBeCloseTo(report.totals.monthlySavings, 6);
    expect(report.totals.annualSavings).toBeCloseTo(report.totals.monthlySavings * 12, 6);
    expect(report.band).toBe(bandFor(report.totals.monthlySavings));
  });
});

describe("bandFor", () => {
  it("uses the $50 and $1,000 thresholds from the brief", () => {
    expect(bandFor(49)).toBe("low");
    expect(bandFor(500)).toBe("normal");
    expect(bandFor(1001)).toBe("high");
  });
});
