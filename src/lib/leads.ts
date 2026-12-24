/**
 * Lead capture, shared by the browser form and the /api/leads route.
 *
 * - "report":      the user wants this report emailed to them (offered at every savings level).
 * - "meterline":   the user asked Meterline for a committed-capacity quote.
 * - "price_alert": the user wants an email when a model fitting their workload gets cheaper.
 *
 * Every lead also saves the workload as a report, so each email carries a link to it.
 *
 * The client sends its workload, never its savings figures: the server recomputes
 * them with the engine, so a stored lead can't carry made-up numbers.
 */
import { z } from "zod";
import { WorkloadLineSchema, MAX_LINES } from "@/lib/domain";

export const LEAD_KINDS = ["report", "meterline", "price_alert"] as const;
export type LeadKind = (typeof LEAD_KINDS)[number];

export const ROLES = ["engineer", "eng_lead", "founder", "finance_ops", "other"] as const;
export const ROLE_LABELS: Record<(typeof ROLES)[number], string> = {
  engineer: "Engineer",
  eng_lead: "Engineering lead / CTO",
  founder: "Founder / CEO",
  finance_ops: "Finance / Ops",
  other: "Other",
};

export const SPEND_BANDS = ["under_1k", "1k_10k", "10k_50k", "over_50k"] as const;
export const SPEND_BAND_LABELS: Record<(typeof SPEND_BANDS)[number], string> = {
  under_1k: "Under $1k / month",
  "1k_10k": "$1k–10k / month",
  "10k_50k": "$10k–50k / month",
  over_50k: "Over $50k / month",
};

/** Optional selects arrive as "" when untouched; store them as null. */
const optionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess((v) => (v === "" ? undefined : v), z.enum(values).optional());

export const LeadRequestSchema = z.object({
  kind: z.enum(LEAD_KINDS),
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  company: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => v || undefined),
  role: optionalEnum(ROLES),
  spendBand: optionalEnum(SPEND_BANDS),
  lines: z.array(WorkloadLineSchema).min(1).max(MAX_LINES),
  /** Honeypot: hidden from people, filled in by naive bots. */
  website: z.string().max(200).optional(),
});
export type LeadRequest = z.input<typeof LeadRequestSchema>;
