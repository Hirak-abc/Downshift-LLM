"use client";

import { useState } from "react";
import type { WorkloadLine } from "@/lib/domain";
import { LeadForm } from "./LeadForm";

/** High savings: one clear button, which opens the quote form in place. */
export function MeterlineCta({ lines }: { lines: WorkloadLine[] }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-lg bg-white px-6 py-3 text-base font-semibold text-emerald-950 shadow-sm hover:bg-emerald-50"
      >
        Get my Meterline quote →
      </button>
    );
  }
  return (
    <LeadForm
      kind="meterline"
      lines={lines}
      tone="dark"
      submitLabel="Send me the quote"
      privacyNote="Meterline sees this report and your details, and uses them only to send you a quote. No newsletter."
      successMessage="Thanks. Meterline has your report and will be in touch about a quote."
    />
  );
}

/** Low savings: no sales pitch, just an offer to tell them when prices move. */
export function PriceAlertSignup({ lines }: { lines: WorkloadLine[] }) {
  return (
    <div>
      <p className="mb-3 text-sm font-medium text-neutral-800">
        Want to know when a model that fits this workload gets cheaper?
      </p>
      <LeadForm
        kind="price_alert"
        lines={lines}
        submitLabel="Email me price drops"
        privacyNote="We only email you when a price change cuts this workload's bill. No newsletter, no sales calls."
        successMessage="Done. We'll email you when a price drop cuts this workload's bill."
      />
    </div>
  );
}
