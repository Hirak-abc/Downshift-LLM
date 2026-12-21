import { describe, expect, it } from "vitest";
import { DEFAULTS_BY_TASK, DEFAULT_MODEL_ID, descriptionNamesModel, parseIntakeResponse } from "./schema";

const goodLine = {
  label: "Support bot",
  modelId: "gpt-4o",
  requestsPerMonth: 120000,
  inputTokens: 5000,
  outputTokens: 300,
  taskType: "chat",
  quality: "good_enough",
  cachedPrefixShare: 0.7,
  batchableShare: 0,
  inferred: ["requestsPerMonth", "inputTokens"],
};

const raw = (lines: unknown[]) => JSON.stringify({ lines });

describe("parseIntakeResponse", () => {
  it("accepts a valid response and keeps the LLM's inferred marks", () => {
    const out = parseIntakeResponse(raw([goodLine]));
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    expect(out.result.lines[0]).toMatchObject({ modelId: "gpt-4o", requestsPerMonth: 120000, cachedPrefixShare: 0.7 });
    expect(out.result.inferred["ai-1"]).toEqual(["requestsPerMonth", "inputTokens"]);
  });

  it("rejects text that is not JSON (falls back to the manual form)", () => {
    const out = parseIntakeResponse("Sure! Here is your workload: support bot");
    expect(out).toMatchObject({ ok: false, kind: "invalid" });
  });

  it("rejects JSON that does not match the schema", () => {
    expect(parseIntakeResponse(raw([{ ...goodLine, taskType: "poetry" }]))).toMatchObject({ ok: false, kind: "invalid" });
    expect(parseIntakeResponse(JSON.stringify({ workloads: [] }))).toMatchObject({ ok: false, kind: "invalid" });
    expect(parseIntakeResponse(raw([{ ...goodLine, requestsPerMonth: "lots" }]))).toMatchObject({ ok: false });
  });

  it("reports an empty extraction as 'no workload', not as an error", () => {
    expect(parseIntakeResponse(raw([]))).toMatchObject({ ok: false, kind: "no_workload" });
  });

  it("replaces unknown model ids and fills nulls with defaults, marking them inferred", () => {
    const out = parseIntakeResponse(
      raw([{ ...goodLine, modelId: "gpt-99-ultra", inputTokens: null, outputTokens: null, inferred: [] }]),
    );
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    const line = out.result.lines[0];
    expect(line.modelId).toBe(DEFAULT_MODEL_ID);
    expect(line.inputTokens).toBe(DEFAULTS_BY_TASK.chat.inputTokens);
    expect(out.result.inferred["ai-1"]).toEqual(expect.arrayContaining(["modelId", "inputTokens", "outputTokens"]));
  });

  it("clamps out-of-range numbers and converts percentages, marking them inferred", () => {
    const out = parseIntakeResponse(
      raw([{ ...goodLine, requestsPerMonth: -50, outputTokens: 12.6, cachedPrefixShare: 70, batchableShare: 3, inferred: [] }]),
    );
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    const line = out.result.lines[0];
    expect(line.requestsPerMonth).toBe(0);
    expect(line.outputTokens).toBe(13);
    expect(line.cachedPrefixShare).toBeCloseTo(0.7);
    expect(line.batchableShare).toBeCloseTo(0.03);
    expect(out.result.inferred["ai-1"]).toEqual(
      expect.arrayContaining(["requestsPerMonth", "outputTokens", "cachedPrefixShare", "batchableShare"]),
    );
  });

  it("marks the model as inferred when the user's text never names it, whatever the LLM claims", () => {
    const desc = "We run a support bot on GPT-4-class models, about 40k chats a month.";
    const out = parseIntakeResponse(raw([{ ...goodLine, inferred: [] }]), { description: desc });
    expect(out.ok && out.result.inferred["ai-1"]).toContain("modelId");

    const named = parseIntakeResponse(raw([{ ...goodLine, inferred: [] }]), { description: "We use GPT-4o for chat" });
    expect(named.ok && named.result.inferred["ai-1"]).not.toContain("modelId");
  });

  it("caps the number of lines", () => {
    expect(parseIntakeResponse(raw(Array.from({ length: 11 }, () => goodLine)))).toMatchObject({ ok: false });
  });
});

describe("descriptionNamesModel", () => {
  it("matches ids and names regardless of case and punctuation", () => {
    expect(descriptionNamesModel("we use claude opus 5.5", "claude-opus-5-5")).toBe(true);
    expect(descriptionNamesModel("we use Claude", "claude-opus-5-5")).toBe(false);
  });
});
