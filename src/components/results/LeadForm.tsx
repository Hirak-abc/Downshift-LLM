"use client";

import { useId, useState, type FormEvent } from "react";
import type { WorkloadLine } from "@/lib/domain";
import { ROLE_LABELS, ROLES, SPEND_BAND_LABELS, SPEND_BANDS, type LeadKind } from "@/lib/leads";

interface Props {
  kind: LeadKind;
  lines: WorkloadLine[];
  submitLabel: string;
  /** Shown under the form: what we will (and won't) do with the email. */
  privacyNote: string;
  successMessage: string;
  /** Dark panels need light text. */
  tone?: "light" | "dark";
}

type Status =
  | { state: "idle" }
  | { state: "sending" }
  | { state: "done"; emailSent: boolean; reportUrl?: string }
  | { state: "error"; message: string };

export function LeadForm({ kind, lines, submitLabel, privacyNote, successMessage, tone = "light" }: Props) {
  const id = useId();
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const dark = tone === "dark";
  const withDetails = kind === "meterline";

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setStatus({ state: "sending" });
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind,
          email: form.get("email"),
          company: form.get("company") ?? undefined,
          role: form.get("role") ?? undefined,
          spendBand: form.get("spendBand") ?? undefined,
          website: form.get("website") ?? undefined,
          lines,
        }),
        signal: AbortSignal.timeout(15_000),
      });
      const body = (await res.json().catch(() => null)) as
        | { ok?: boolean; message?: string; emailSent?: boolean; reportUrl?: string }
        | null;
      if (res.ok && body?.ok) setStatus({ state: "done", emailSent: body.emailSent !== false, reportUrl: body.reportUrl });
      else setStatus({ state: "error", message: body?.message ?? "Something went wrong. Please try again." });
    } catch {
      setStatus({ state: "error", message: "We couldn't reach the server. Please try again." });
    }
  }

  if (status.state === "done") {
    const box = `rounded-lg px-4 py-3 text-sm ${dark ? "bg-white/10 text-white" : "bg-accent-soft text-accent-strong"}`;
    if (status.emailSent || !status.reportUrl) {
      return (
        <p role="status" className={`${box} font-medium`}>
          ✓ {successMessage}
        </p>
      );
    }
    // Saved, but the email didn't go out: hand over the link so nothing is lost.
    return (
      <p role="status" className={box}>
        <span className="font-medium">✓ Saved.</span> We couldn&apos;t send the email just now, so here&apos;s your report:{" "}
        <a href={status.reportUrl} className="font-medium break-all underline underline-offset-2">
          {status.reportUrl}
        </a>
      </p>
    );
  }

  const label = `mb-1 block text-sm font-medium ${dark ? "text-accent-soft" : "text-neutral-800"}`;
  const input = `h-11 w-full rounded-lg border px-3 text-base text-ink focus:ring-4 focus:outline-none sm:text-sm ${
    dark ? "border-transparent bg-white focus:ring-white/40" : "border-neutral-300 bg-white focus:border-accent focus:ring-accent/15"
  }`;

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className={withDetails ? "grid gap-3 sm:grid-cols-2" : "flex flex-col gap-3 sm:flex-row sm:items-end"}>
        <div className="flex-1">
          <label htmlFor={`${id}-email`} className={withDetails ? label : "sr-only"}>
            Work email
          </label>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            placeholder={withDetails ? undefined : "you@company.com"}
            className={input}
          />
        </div>
        {withDetails && (
          <>
            <div>
              <label htmlFor={`${id}-company`} className={label}>
                Company <span className="font-normal opacity-75">(optional)</span>
              </label>
              <input id={`${id}-company`} name="company" maxLength={120} autoComplete="organization" className={input} />
            </div>
            <div>
              <label htmlFor={`${id}-role`} className={label}>
                Role <span className="font-normal opacity-75">(optional)</span>
              </label>
              <select id={`${id}-role`} name="role" defaultValue="" className={input}>
                <option value="">Choose…</option>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor={`${id}-spend`} className={label}>
                Monthly LLM spend <span className="font-normal opacity-75">(optional)</span>
              </label>
              <select id={`${id}-spend`} name="spendBand" defaultValue="" className={input}>
                <option value="">Choose…</option>
                {SPEND_BANDS.map((b) => (
                  <option key={b} value={b}>
                    {SPEND_BAND_LABELS[b]}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
        {/* Honeypot: off-screen and skipped by keyboard and screen readers. */}
        <div aria-hidden="true" className="absolute -left-[10000px] h-px w-px overflow-hidden">
          <label htmlFor={`${id}-website`}>Website</label>
          <input id={`${id}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>
        {!withDetails && <SubmitButton dark={dark} sending={status.state === "sending"} label={submitLabel} />}
      </div>
      {withDetails && <SubmitButton dark={dark} sending={status.state === "sending"} label={submitLabel} />}
      {status.state === "error" && (
        <p role="alert" className={`text-sm font-medium ${dark ? "text-amber-200" : "text-red-700"}`}>
          {status.message}
        </p>
      )}
      <p className={`text-xs ${dark ? "text-accent-soft" : "text-neutral-600"}`}>{privacyNote}</p>
    </form>
  );
}

function SubmitButton({ dark, sending, label }: { dark: boolean; sending: boolean; label: string }) {
  return (
    <button
      type="submit"
      disabled={sending}
      className={`inline-flex h-11 items-center justify-center rounded-lg px-5 text-sm font-semibold whitespace-nowrap disabled:opacity-60 ${
        dark ? "bg-white text-ink hover:bg-accent-soft" : "bg-ink text-white hover:bg-ink/85"
      }`}
    >
      {sending ? "Sending…" : label}
    </button>
  );
}
