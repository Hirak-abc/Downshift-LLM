/**
 * Shareable reports, shared by the browser, /api/reports and the /r/[id] page.
 */
import { z } from "zod";
import { MAX_LINES, WorkloadLineSchema } from "@/lib/domain";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
export const REPORT_ID_LENGTH = 10;

export const ReportIdSchema = z.string().regex(new RegExp(`^[A-Za-z0-9]{${REPORT_ID_LENGTH}}$`));

/**
 * Random, unguessable id: 10 base-62 characters is about 59 bits, so nobody can
 * walk the URL space to find other people's reports.
 * Rejection sampling keeps every character equally likely.
 */
export function newReportId(): string {
  let id = "";
  const buf = new Uint8Array(32);
  while (id.length < REPORT_ID_LENGTH) {
    crypto.getRandomValues(buf);
    for (const b of buf) {
      if (b < 248 && id.length < REPORT_ID_LENGTH) id += ALPHABET[b % 62]; // 248 = 4 × 62
    }
  }
  return id;
}

export const CreateReportSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(MAX_LINES),
});

export function reportPath(id: string): string {
  return `/r/${id}`;
}

/** Absolute URL for emails and copy-to-clipboard; NEXT_PUBLIC_SITE_URL is set per deploy. */
export function reportUrl(id: string): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
  return `${base}${reportPath(id)}`;
}
