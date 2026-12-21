"use client";

import { useState } from "react";
import { WorkloadLineSchema, type WorkloadLine } from "@/lib/domain";
import { evaluateWorkload, type Report } from "@/lib/engine/engine";
import { formatUsd } from "@/lib/format";
import type { IntakeField, IntakeResult } from "@/lib/intake/schema";
import { clearInferred, newLine, updateWorkload, useWorkload } from "@/lib/workload-store";
import { IntakeBox } from "./IntakeBox";
import { WorkloadEditor } from "./WorkloadEditor";

function lineErrors(line: WorkloadLine): string[] {
  const parsed = WorkloadLineSchema.safeParse(line);
  if (parsed.success) return [];
  return parsed.error.issues.map((i) => `${String(i.path[0] ?? "value")}: ${i.message}`);
}

export function Calculator() {
  const { lines, inferred, description } = useWorkload();
  const [report, setReport] = useState<Report | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const estimatedCount = lines.reduce((n, l) => n + (inferred[l.id]?.length ?? 0), 0);

  function change(id: string, field: IntakeField | "label", value: WorkloadLine[keyof WorkloadLine]) {
    setReport(null);
    updateWorkload((s) => ({
      ...s,
      lines: s.lines.map((l) => (l.id === id ? { ...l, [field]: value } : l)),
      inferred: field === "label" ? s.inferred : clearInferred(s.inferred, id, field),
    }));
  }

  function extracted(result: IntakeResult) {
    setReport(null);
    setErrors({});
    // Fresh ids so stored state never collides with an earlier extraction.
    const stamp = Date.now().toString(36);
    const idMap = new Map(result.lines.map((l) => [l.id, `${l.id}-${stamp}`]));
    updateWorkload((s) => ({
      ...s,
      lines: result.lines.map((l) => ({ ...l, id: idMap.get(l.id)! })),
      inferred: Object.fromEntries(Object.entries(result.inferred).map(([k, v]) => [idMap.get(k)!, v])),
    }));
    document.getElementById("workload-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function calculate() {
    const errs = Object.fromEntries(lines.map((l) => [l.id, lineErrors(l)]).filter(([, e]) => e.length > 0));
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      setReport(null);
      return;
    }
    setReport(evaluateWorkload(lines));
  }

  return (
    <div className="space-y-8">
      <IntakeBox
        description={description}
        onDescriptionChange={(v) => updateWorkload((s) => ({ ...s, description: v }))}
        onExtracted={extracted}
      />

      <section id="workload-form" aria-labelledby="workload-heading" className="scroll-mt-6">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="workload-heading" className="text-xl font-semibold">
            Your workload
          </h2>
          <p className="text-sm text-neutral-600">Saved in this browser as you type.</p>
        </div>
        <WorkloadEditor
          lines={lines}
          inferred={inferred}
          errors={errors}
          onChange={change}
          onAdd={() => {
            setReport(null);
            updateWorkload((s) => ({ ...s, lines: [...s.lines, newLine(`line-${Date.now().toString(36)}`)] }));
          }}
          onRemove={(id) => {
            setReport(null);
            updateWorkload((s) => ({ ...s, lines: s.lines.filter((l) => l.id !== id) }));
          }}
        />
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={calculate}
            className="rounded-lg bg-neutral-900 px-5 py-3 text-base font-semibold text-white hover:bg-neutral-700"
          >
            Calculate my savings
          </button>
          {estimatedCount > 0 && (
            <p className="text-sm text-amber-900">
              {estimatedCount} estimated {estimatedCount === 1 ? "value" : "values"} still unreviewed.
            </p>
          )}
        </div>
      </section>

      <div aria-live="polite">{report && <ReportPreview report={report} />}</div>
    </div>
  );
}

/** Minimal results summary; the full results page arrives in Milestone 4. */
function ReportPreview({ report }: { report: Report }) {
  const { totals } = report;
  return (
    <section aria-labelledby="results-heading" className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
      <h2 id="results-heading" className="text-xl font-semibold">
        Your results
      </h2>
      <dl className="mt-4 grid gap-4 sm:grid-cols-3">
        {[
          ["Spend today", formatUsd(totals.currentMonthly) + "/mo"],
          ["Optimised spend", formatUsd(totals.optimisedMonthly) + "/mo"],
          ["Annual savings", formatUsd(totals.annualSavings)],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-neutral-50 p-4">
            <dt className="text-sm text-neutral-600">{k}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <ul className="mt-6 space-y-3">
        {report.lines.map((l) => (
          <li key={l.lineId} className="text-sm">
            <span className="font-medium">{l.current.name}</span> → <span className="font-medium">{l.target.name}</span>
            {": "}
            {formatUsd(l.costs.current)} → {formatUsd(l.costs.afterBatch)}/mo. <span className="text-neutral-600">{l.reason}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
