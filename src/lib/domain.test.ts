import { describe, expect, it } from "vitest";
import { WorkloadLineSchema } from "./domain";

const validLine = {
  id: "l1",
  label: "Support bot",
  modelId: "gpt-x",
  requestsPerMonth: 40_000,
  inputTokens: 2_000,
  outputTokens: 300,
  taskType: "chat",
  quality: "good_enough",
  cachedPrefixShare: 0.6,
  batchableShare: 0,
};

describe("WorkloadLineSchema", () => {
  it("accepts a well-formed line", () => {
    expect(WorkloadLineSchema.safeParse(validLine).success).toBe(true);
  });

  it("rejects shares outside 0–1 and negative volumes", () => {
    expect(WorkloadLineSchema.safeParse({ ...validLine, cachedPrefixShare: 1.5 }).success).toBe(false);
    expect(WorkloadLineSchema.safeParse({ ...validLine, requestsPerMonth: -1 }).success).toBe(false);
  });

  it("rejects unknown task types", () => {
    expect(WorkloadLineSchema.safeParse({ ...validLine, taskType: "poetry" }).success).toBe(false);
  });
});
