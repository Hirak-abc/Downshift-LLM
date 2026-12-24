"use client";

import { useState } from "react";
import { WorkloadLineSchema, type WorkloadLine } from "@/lib/domain";
import { evaluateWorkload, type Report } from "@/lib/engine/engine";
import { formatUsd } from "@/lib/format";
import type { IntakeField, IntakeResult } from "@/lib/intake/schema";
import { clearInferred, newLine, updateWorkload, useWorkload } from "@/lib/workload-store";
import { IntakeBox } from "./IntakeBox";
import { EmailReport, MeterlineCta, PriceAlertSignup } from "./results/BandActions";
import { Results } from "./results/Results";
import { ShareReport } from "./results/ShareReport";
import { WorkloadEditor } from "./WorkloadEditor";

function lineErrors(line: WorkloadLine): string[] {
  const parsed = WorkloadLineSchema.safeParse(line);
  if (parsed.success) return [];
  return parsed.error.issues.map((i) => `${String(i.path[0] ?? "value")}: ${i.message}`);
}

export function Calculator() {
  const { lines, inferred, description } = useWorkload();
  // The lines are kept with the report so lead forms submit exactly what was calculated.
  const [result, setResult] = useState<{ report: Report; lines: WorkloadLine[]; stamp: number } | null>(null);
  const report = result?.report ?? null;
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const estimatedCount = lines.reduce((n, l) => n + (inferred[l.id]?.length ?? 0), 0);

  function change(id: string, field: IntakeField | "label", value: WorkloadLine[keyof WorkloadLine]) {
    setResult(null);
    updateWorkload((s) => ({
      ...s,
      lines: s.lines.map((l) => (l.id === id ? { ...l, [field]: value } : l)),
      inferred: field === "label" ? s.inferred : clearInferred(s.inferred, id, field),
    }));
  }

  function extracted(intake: IntakeResult) {
    setResult(null);
    setErrors({});
    // Fresh ids so stored state never collides with an earlier extraction.
    const stamp = Date.now().toString(36);
    const idMap = new Map(intake.lines.map((l) => [l.id, `${l.id}-${stamp}`]));
    updateWorkload((s) => ({
      ...s,
      lines: intake.lines.map((l) => ({ ...l, id: idMap.get(l.id)! })),
      inferred: Object.fromEntries(Object.entries(intake.inferred).map(([k, v]) => [idMap.get(k)!, v])),
    }));
    document.getElementById("workload-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function calculate() {
    const errs = Object.fromEntries(lines.map((l) => [l.id, lineErrors(l)]).filter(([, e]) => e.length > 0));
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      setResult(null);
      return;
    }
    setResult({ report: evaluateWorkload(lines), lines, stamp: Date.now() });
    requestAnimationFrame(() =>
      document.getElementById("results")?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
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
            setResult(null);
            updateWorkload((s) => ({ ...s, lines: [...s.lines, newLine(`line-${Date.now().toString(36)}`)] }));
          }}
          onRemove={(id) => {
            setResult(null);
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

      <p aria-live="polite" className="sr-only">
        {report ? `Results ready: you could save ${formatUsd(report.totals.monthlySavings)} a month.` : ""}
      </p>
      <div id="results" className="scroll-mt-6">
        {result && (
          <Results
            report={result.report}
            shareAction={
              <div key={result.stamp} className="space-y-5">
                <ShareReport lines={result.lines} />
                <EmailReport lines={result.lines} />
              </div>
            }
            bandAction={
              result.report.band === "high" ? (
                <MeterlineCta lines={result.lines} />
              ) : result.report.band === "low" ? (
                <PriceAlertSignup lines={result.lines} />
              ) : null
            }
          />
        )}
      </div>
    </div>
  );
}
