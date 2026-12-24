import { buildReportEmail } from "@/lib/email/report-email";
import { evaluateWorkload } from "@/lib/engine/engine";
import { LeadRequestSchema } from "@/lib/leads";
import { getModel } from "@/lib/pricing/catalog";
import { reportUrl } from "@/lib/reports";
import { sendEmail } from "@/lib/server/email";
import { checkRateLimits, clientIp, hashIp } from "@/lib/server/guards";
import { insertLead, markLeadEmail } from "@/lib/server/leads";
import { createReport } from "@/lib/server/reports";

export const runtime = "nodejs";

/** Per-IP limits: generous for a person, tight for a script. Each lead also sends one email. */
const RATE_LIMITS = [
  { name: "min", windowSeconds: 60, limit: 3 },
  { name: "day", windowSeconds: 86_400, limit: 10 },
];

type FailureReason = "invalid_input" | "rate_limited" | "unavailable";

const MESSAGES: Record<FailureReason, string> = {
  invalid_input: "Please check your email address and try again.",
  rate_limited: "Too many submissions from your network. Please try again later.",
  unavailable: "We couldn't save that right now. Please try again in a few minutes.",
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
  const input = LeadRequestSchema.safeParse(body);
  if (!input.success) return fail("invalid_input");
  const lead = input.data;

  // Bots that fill the hidden field get a normal-looking answer; nothing is stored or sent.
  if (lead.website) return Response.json({ ok: true, emailSent: true });

  // The engine throws on unknown models; reject them before it runs.
  if (lead.lines.some((l) => !getModel(l.modelId))) return fail("invalid_input");

  const ip = clientIp(request.headers);
  const limited = await checkRateLimits("leads", ip, RATE_LIMITS);
  if (!limited.ok) return fail(limited.reason === "rate_limited" ? "rate_limited" : "unavailable");

  const ipHash = hashIp(ip);
  const reportId = await createReport(lead.lines, ipHash);
  if (!reportId) return fail("unavailable");

  const { totals } = evaluateWorkload(lead.lines);
  const leadId = await insertLead({
    kind: lead.kind,
    email: lead.email,
    company: lead.company ?? null,
    role: lead.role ?? null,
    spend_band: lead.spendBand ?? null,
    workload: lead.lines,
    current_monthly: totals.currentMonthly,
    monthly_savings: totals.monthlySavings,
    ip_hash: ipHash,
    report_id: reportId,
  });
  if (!leadId) return fail("unavailable");

  const url = reportUrl(reportId);
  const result = await sendEmail(
    lead.email,
    buildReportEmail({
      kind: lead.kind,
      reportUrl: url,
      currentMonthly: totals.currentMonthly,
      optimisedMonthly: totals.optimisedMonthly,
      monthlySavings: totals.monthlySavings,
    }),
  );
  await markLeadEmail(leadId, result === "not_configured" ? null : result === "sent");

  // The lead is saved either way; the link is returned so the user never loses the report.
  return Response.json({ ok: true, reportUrl: url, emailSent: result === "sent" });
}
