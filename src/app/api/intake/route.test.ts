import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const callIntakeModel = vi.fn<(d: string) => Promise<string>>();
const checkRateLimits = vi.fn();
const reserveLlmBudget = vi.fn();

vi.mock("@/lib/intake/gemini", () => {
  class IntakeLlmError extends Error {
    constructor(
      message: string,
      readonly kind: string,
    ) {
      super(message);
    }
  }
  return { callIntakeModel, IntakeLlmError, worstCaseCallCost: () => 0.01 };
});
vi.mock("@/lib/server/guards", () => ({ checkRateLimits, reserveLlmBudget, clientIp: () => "1.2.3.4" }));

const { POST } = await import("./route");
const { IntakeLlmError } = await import("@/lib/intake/gemini");

const request = (description: unknown) =>
  new Request("http://localhost/api/intake", { method: "POST", body: JSON.stringify({ description }) });

const DESC = "We run a support bot on GPT-4o, about 40k chats a month.";
const VALID = JSON.stringify({
  lines: [
    {
      label: "Support bot",
      modelId: "gpt-4o",
      requestsPerMonth: 120000,
      inputTokens: 2000,
      outputTokens: 300,
      taskType: "chat",
      quality: "good_enough",
      cachedPrefixShare: 0.2,
      batchableShare: 0,
      inferred: ["requestsPerMonth"],
    },
  ],
});

beforeEach(() => {
  vi.stubEnv("AI_INTAKE_ENABLED", "true");
  vi.stubEnv("LLM_API_KEY", "test");
  vi.stubEnv("LLM_DAILY_BUDGET_USD", "2");
  checkRateLimits.mockResolvedValue({ ok: true });
  reserveLlmBudget.mockResolvedValue({ ok: true });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("POST /api/intake", () => {
  it("returns validated lines on the happy path", async () => {
    callIntakeModel.mockResolvedValue(VALID);
    const res = await POST(request(DESC));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.lines[0].modelId).toBe("gpt-4o");
  });

  it("falls back with a clear message when the LLM output is invalid", async () => {
    callIntakeModel.mockResolvedValue("not json at all");
    const res = await POST(request(DESC));
    expect(res.status).toBe(502);
    expect(await res.json()).toMatchObject({ ok: false, reason: "bad_output" });
  });

  it("falls back on timeout", async () => {
    callIntakeModel.mockRejectedValue(new IntakeLlmError("slow", "timeout"));
    const res = await POST(request(DESC));
    expect(await res.json()).toMatchObject({ ok: false, reason: "timeout" });
  });

  it("works as 'disabled' when the AI is switched off, without calling the LLM", async () => {
    vi.stubEnv("AI_INTAKE_ENABLED", "false");
    const res = await POST(request(DESC));
    expect(await res.json()).toMatchObject({ ok: false, reason: "disabled" });
    expect(callIntakeModel).not.toHaveBeenCalled();
  });

  it("rejects over-long input before spending anything", async () => {
    const res = await POST(request("x".repeat(5000)));
    expect(res.status).toBe(400);
    expect(checkRateLimits).not.toHaveBeenCalled();
    expect(callIntakeModel).not.toHaveBeenCalled();
  });

  it("refuses when rate limited or over the daily budget, without calling the LLM", async () => {
    checkRateLimits.mockResolvedValueOnce({ ok: false, reason: "rate_limited" });
    expect(await (await POST(request(DESC))).json()).toMatchObject({ reason: "rate_limited" });

    reserveLlmBudget.mockResolvedValueOnce({ ok: false, reason: "budget_exhausted" });
    expect(await (await POST(request(DESC))).json()).toMatchObject({ reason: "budget_exhausted" });
    expect(callIntakeModel).not.toHaveBeenCalled();
  });

  it("never lets the daily cap exceed $5, whatever the environment says", async () => {
    vi.stubEnv("LLM_DAILY_BUDGET_USD", "500");
    callIntakeModel.mockResolvedValue(VALID);
    await POST(request(DESC));
    expect(reserveLlmBudget).toHaveBeenCalledWith(expect.any(Number), 5);
  });
});
