import { getModel } from "@/lib/pricing/catalog";
import { CreateReportSchema, reportUrl } from "@/lib/reports";
import { checkRateLimits, clientIp, hashIp } from "@/lib/server/guards";
import { createReport } from "@/lib/server/reports";

export const runtime = "nodejs";

/** Per-IP limits: a person shares a handful of reports; a script would share thousands. */
const RATE_LIMITS = [
  { name: "min", windowSeconds: 60, limit: 10 },
  { name: "day", windowSeconds: 86_400, limit: 60 },
];

type FailureReason = "invalid_input" | "rate_limited" | "unavailable";

const MESSAGES: Record<FailureReason, string> = {
  invalid_input: "This workload couldn't be saved. Please recalculate and try again.",
  rate_limited: "You've created a lot of links in a short time. Please try again later.",
  unavailable: "Sharing is unavailable right now. Please try again in a few minutes.",
};

const STATUS: Record<FailureReason, number> = { invalid_input: 400, rate_limited: 429, unavailable: 503 };

function fail(reason: FailureReason) {
  return Response.json({ ok: false, reason, message: MESSAGES[reason] }, { status: STATUS[reason] });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("invalid_input");
  }
  const input = CreateReportSchema.safeParse(body);
  if (!input.success || input.data.lines.some((l) => !getModel(l.modelId))) return fail("invalid_input");

  const ip = clientIp(request.headers);
  const limited = await checkRateLimits("reports", ip, RATE_LIMITS);
  if (!limited.ok) return fail(limited.reason === "rate_limited" ? "rate_limited" : "unavailable");

  const id = await createReport(input.data.lines, hashIp(ip));
  if (!id) return fail("unavailable");

  return Response.json({ ok: true, id, url: reportUrl(id) });
}
