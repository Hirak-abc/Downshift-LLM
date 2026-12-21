import { z } from "zod";
import { MAX_DESCRIPTION_CHARS, parseIntakeResponse } from "@/lib/intake/schema";
import { callIntakeModel, IntakeLlmError, worstCaseCallCost } from "@/lib/intake/gemini";
import { checkRateLimits, clientIp, reserveLlmBudget } from "@/lib/server/guards";

export const runtime = "nodejs";

const RequestSchema = z.object({ description: z.string().trim().min(10).max(MAX_DESCRIPTION_CHARS) });

/** Per-IP limits: a burst limit and a daily limit. */
const RATE_LIMITS = [
  { name: "min", windowSeconds: 60, limit: 5 },
  { name: "day", windowSeconds: 86_400, limit: 30 },
];

/** Never above $5/day, whatever the environment says. */
const HARD_MAX_DAILY_USD = 5;

type FailureReason = "disabled" | "invalid_input" | "no_workload" | "rate_limited" | "budget_exhausted" | "unavailable" | "timeout" | "bad_output";

const MESSAGES: Record<FailureReason, string> = {
  disabled: "AI fill-in is turned off right now. Please use the form below.",
  invalid_input: `Please describe your workload in 10 to ${MAX_DESCRIPTION_CHARS} characters.`,
  rate_limited: "You've used AI fill-in a lot in a short time. Please use the form below, or try again later.",
  budget_exhausted: "AI fill-in has hit its daily limit. The form below works the same way.",
  unavailable: "AI fill-in is unavailable right now. Please use the form below.",
  timeout: "The AI took too long to answer. Please use the form below, or try again.",
  no_workload: "We couldn't find an LLM workload in that description. Try naming the model, the task and roughly how many requests, or use the form below.",
  bad_output: "The AI's answer didn't pass our checks, so we didn't use it. Please use the form below.",
};

const STATUS: Record<FailureReason, number> = {
  disabled: 503,
  invalid_input: 400,
  rate_limited: 429,
  budget_exhausted: 503,
  unavailable: 503,
  timeout: 504,
  no_workload: 422,
  bad_output: 502,
};

function fail(reason: FailureReason) {
  return Response.json({ ok: false, reason, message: MESSAGES[reason] }, { status: STATUS[reason] });
}

export async function POST(request: Request) {
  if (process.env.AI_INTAKE_ENABLED !== "true" || !process.env.LLM_API_KEY) return fail("disabled");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("invalid_input");
  }
  const input = RequestSchema.safeParse(body);
  if (!input.success) return fail("invalid_input");
  const { description } = input.data;

  const limited = await checkRateLimits("intake", clientIp(request.headers), RATE_LIMITS);
  if (!limited.ok) return fail(limited.reason === "rate_limited" ? "rate_limited" : "unavailable");

  const cap = Math.min(Number(process.env.LLM_DAILY_BUDGET_USD) || 1, HARD_MAX_DAILY_USD);
  const budget = await reserveLlmBudget(worstCaseCallCost(description.length), cap);
  if (!budget.ok) return fail(budget.reason === "budget_exhausted" ? "budget_exhausted" : "unavailable");

  let raw: string;
  try {
    raw = await callIntakeModel(description);
  } catch (err) {
    console.error("intake: llm call failed", err instanceof Error ? err.message : err);
    return fail(err instanceof IntakeLlmError && err.kind === "timeout" ? "timeout" : "unavailable");
  }

  const parsed = parseIntakeResponse(raw, { description });
  if (!parsed.ok) {
    if (parsed.kind === "no_workload") return fail("no_workload");
    console.error("intake: rejected llm output", parsed.error);
    return fail("bad_output");
  }
  return Response.json({ ok: true, ...parsed.result });
}
