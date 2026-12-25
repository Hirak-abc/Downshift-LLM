/**
 * Transactional emails for leads. Pure: builds subject, HTML and text; sending
 * lives in src/lib/server/email.ts. Only numbers we computed and a URL we built
 * go into the body, never user-typed text, so there is nothing to inject.
 */
import { formatUsd } from "@/lib/format";
import type { LeadKind } from "@/lib/leads";

export interface ReportEmailInput {
  kind: LeadKind;
  reportUrl: string;
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySavings: number;
}

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

const INTRO: Record<LeadKind, (savings: string) => { subject: string; lead: string; next: string }> = {
  report: (s) => ({
    subject: `Your LLM cost report: save ${s} a month`,
    lead: "Here's the report you asked for.",
    next: "The link opens the full breakdown: which model to switch to, what caching and batch save, and the source for every price.",
  }),
  meterline: (s) => ({
    subject: `Your Meterline quote request (${s}/mo in savings found)`,
    lead: "Thanks for asking about Meterline's committed capacity. Meterline has your report and will be in touch about a quote.",
    next: "Meanwhile, the self-serve changes in your report work on their own, with no contract.",
  }),
  price_alert: (s) => ({
    subject: "You're on the Downshift price-drop list",
    lead: `Your workload is already efficient (${s} a month to save). We'll email you when a price change cuts its bill.`,
    next: "We only email about price drops for this workload. No newsletter, no sales calls.",
  }),
};

/** Escapes text for HTML. Our inputs are numbers and our own URL, but escape anyway. */
function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function buildReportEmail(input: ReportEmailInput): EmailContent {
  const savings = formatUsd(input.monthlySavings);
  const { subject, lead, next } = INTRO[input.kind](savings);
  const rows: [string, string][] = [
    ["Today", `${formatUsd(input.currentMonthly)}/mo`],
    ["After the changes", `${formatUsd(input.optimisedMonthly)}/mo`],
    ["You save", `${savings}/mo (${formatUsd(input.monthlySavings * 12)}/yr)`],
  ];

  const text = [
    lead,
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    "",
    `Your report: ${input.reportUrl}`,
    "",
    next,
    "",
    "Downshift: find out what your LLM bill should be.",
  ].join("\n");

  const html = `<!doctype html>
<html><body style="margin:0;padding:24px;background:#f5f5f5;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#10131a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:28px">
<tr><td>
<p style="margin:0 0 4px;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#0b4f8a">Downshift</p>
<p style="margin:0 0 20px;font-size:16px;line-height:1.5">${esc(lead)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;font-size:15px">
${rows
  .map(
    ([k, v], i) =>
      `<tr><td style="padding:8px 0;border-top:1px solid #eeeeee;color:#525252">${esc(k)}</td><td align="right" style="padding:8px 0;border-top:1px solid #eeeeee;font-weight:${i === 2 ? 700 : 500};color:${i === 2 ? "#0b4f8a" : "#10131a"}">${esc(v)}</td></tr>`,
  )
  .join("\n")}
</table>
<a href="${esc(input.reportUrl)}" style="display:inline-block;background:#10131a;color:#ffffff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:8px">Open your report</a>
<p style="margin:24px 0 0;font-size:14px;line-height:1.5;color:#525252">${esc(next)}</p>
</td></tr>
</table>
</body></html>`;

  return { subject, html, text };
}
