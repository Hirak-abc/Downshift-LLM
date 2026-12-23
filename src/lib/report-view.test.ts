import { describe, expect, it } from "vitest";
import type { WorkloadLine } from "@/lib/domain";
import { evaluateLine, evaluateWorkload } from "@/lib/engine/engine";
import { leverRows, savingsShare, stepRows } from "./report-view";

function line(overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id: "l1",
    label: "Support bot",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 200_000,
    inputTokens: 4000,
    outputTokens: 500,
    taskType: "chat",
    quality: "good_enough",
    cachedPrefixShare: 0.6,
    batchableShare: 0.3,
    ...overrides,
  };
}

describe("leverRows", () => {
  it("lists the four self-serve levers in engine order, then the optional commit", () => {
    const rows = leverRows(evaluateWorkload([line()]));
    expect(rows.map((r) => r.key)).toEqual(["modelSwitch", "routing", "caching", "batch", "commit"]);
    expect(rows.filter((r) => r.optional).map((r) => r.key)).toEqual(["commit"]);
  });

  it("self-serve rows add up to the headline monthly saving", () => {
    const report = evaluateWorkload([line(), line({ id: "l2", modelId: "claude-opus-5-5", taskType: "rag" })]);
    const selfServe = leverRows(report).filter((r) => !r.optional);
    const sum = selfServe.reduce((s, r) => s + r.value, 0);
    expect(sum).toBeCloseTo(report.totals.monthlySavings, 6);
  });
});

describe("savingsShare", () => {
  it("is 0 for a zero-spend workload instead of NaN", () => {
    expect(savingsShare(evaluateWorkload([line({ requestsPerMonth: 0 })]))).toBe(0);
  });

  it("is between 0 and 1 for a normal workload", () => {
    const s = savingsShare(evaluateWorkload([line()]));
    expect(s).toBeGreaterThan(0);
    expect(s).toBeLessThan(1);
  });
});

describe("stepRows", () => {
  it("starts at today's cost and ends at the optimised cost, each step chaining from the last", () => {
    const r = evaluateLine(line());
    const rows = stepRows(r);
    expect(rows[0].cost).toBe(r.costs.current);
    expect(rows.at(-1)!.cost).toBe(r.costs.afterBatch);
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i - 1].cost - rows[i].cost).toBeCloseTo(rows[i].saving, 9);
    }
  });

  it("only shows a routing step when the engine routes", () => {
    const routed = evaluateLine(line());
    const cheapest = evaluateLine(line({ quality: "cheapest" }));
    expect(cheapest.router).toBeNull();
    expect(stepRows(cheapest).some((s) => s.label.startsWith("Route"))).toBe(false);
    expect(stepRows(routed).some((s) => s.label.startsWith("Route"))).toBe(routed.router !== null);
  });
});
