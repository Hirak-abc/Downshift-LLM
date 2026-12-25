"use client";

import {
  MAX_LINES,
  PROVIDER_LABELS,
  PROVIDERS,
  QUALITY_REQUIREMENTS,
  QUALITY_REQUIREMENT_LABELS,
  TASK_TYPES,
  TASK_TYPE_LABELS,
  type WorkloadLine,
} from "@/lib/domain";
import type { IntakeField } from "@/lib/intake/schema";
import { MODELS } from "@/lib/pricing/catalog";

interface Props {
  lines: WorkloadLine[];
  inferred: Record<string, IntakeField[]>;
  errors: Record<string, string[]>;
  onChange: (id: string, field: IntakeField | "label", value: WorkloadLine[keyof WorkloadLine]) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
}

const inputClass =
  "h-11 w-full rounded-lg border bg-white px-3 text-base focus:border-accent focus:ring-4 focus:ring-accent/15 focus:outline-none sm:text-sm";

function Estimated() {
  return (
    <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
      estimated
    </span>
  );
}

export function WorkloadEditor({ lines, inferred, errors, onChange, onAdd, onRemove }: Props) {
  return (
    <div className="space-y-4">
      {lines.map((line, index) => {
        const marks = new Set(inferred[line.id] ?? []);
        const fid = (f: string) => `${line.id}-${f}`;
        const border = (f: IntakeField) => (marks.has(f) ? "border-amber-400 bg-amber-50/40" : "border-neutral-300");
        const label = (f: IntakeField, text: string) => (
          <label htmlFor={fid(f)} className="mb-1 flex items-center text-sm font-medium text-neutral-800">
            {text}
            {marks.has(f) && <Estimated />}
          </label>
        );
        const numberField = (f: "requestsPerMonth" | "inputTokens" | "outputTokens", text: string, max: number) => (
          <div>
            {label(f, text)}
            <input
              id={fid(f)}
              type="number"
              inputMode="numeric"
              min={0}
              max={max}
              step={1}
              value={line[f]}
              onChange={(e) => onChange(line.id, f, Math.max(0, Math.round(Number(e.target.value) || 0)))}
              className={`${inputClass} ${border(f)}`}
            />
          </div>
        );
        const shareField = (f: "cachedPrefixShare" | "batchableShare", text: string, hint: string) => (
          <div>
            {label(f, text)}
            <div className="relative">
              <input
                id={fid(f)}
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                step={5}
                aria-describedby={fid(`${f}-hint`)}
                value={Math.round(line[f] * 100)}
                onChange={(e) => onChange(line.id, f, Math.min(100, Math.max(0, Number(e.target.value) || 0)) / 100)}
                className={`${inputClass} ${border(f)} pr-8`}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-neutral-500">%</span>
            </div>
            <p id={fid(`${f}-hint`)} className="mt-1 text-xs text-neutral-500">
              {hint}
            </p>
          </div>
        );

        return (
          <fieldset key={line.id} className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
            <legend className="sr-only">Workload {index + 1}</legend>
            <div className="mb-6 flex items-start gap-3 border-b border-neutral-100 pb-4">
              <div className="flex-1">
                <label htmlFor={fid("label")} className="sr-only">
                  Workload name
                </label>
                <input
                  id={fid("label")}
                  value={line.label}
                  maxLength={80}
                  placeholder={`Workload ${index + 1} (e.g. Support bot)`}
                  onChange={(e) => onChange(line.id, "label", e.target.value)}
                  className="w-full rounded-md border-0 bg-transparent px-0 py-1 text-lg font-semibold placeholder:text-neutral-400 focus:ring-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/30"
                />
              </div>
              {lines.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemove(line.id)}
                  className="rounded-md px-2 py-1 text-sm text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                >
                  Remove<span className="sr-only"> workload {index + 1}</span>
                </button>
              )}
            </div>

            <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="sm:col-span-2 lg:col-span-1">
                {label("modelId", "Current model")}
                <select
                  id={fid("modelId")}
                  value={line.modelId}
                  onChange={(e) => onChange(line.id, "modelId", e.target.value)}
                  className={`${inputClass} ${border("modelId")}`}
                >
                  {PROVIDERS.map((p) => (
                    <optgroup key={p} label={PROVIDER_LABELS[p]}>
                      {MODELS.filter((m) => m.provider === p).map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                          {m.legacy ? " (older)" : ""}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div>
                {label("taskType", "Task")}
                <select
                  id={fid("taskType")}
                  value={line.taskType}
                  onChange={(e) => onChange(line.id, "taskType", e.target.value)}
                  className={`${inputClass} ${border("taskType")}`}
                >
                  {TASK_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {TASK_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                {label("quality", "Quality needed")}
                <select
                  id={fid("quality")}
                  value={line.quality}
                  onChange={(e) => onChange(line.id, "quality", e.target.value)}
                  className={`${inputClass} ${border("quality")}`}
                >
                  {QUALITY_REQUIREMENTS.map((q) => (
                    <option key={q} value={q}>
                      {QUALITY_REQUIREMENT_LABELS[q]}
                    </option>
                  ))}
                </select>
              </div>
              {numberField("requestsPerMonth", "Requests per month", 10_000_000_000)}
              {numberField("inputTokens", "Input tokens per request", 2_000_000)}
              {numberField("outputTokens", "Output tokens per request", 200_000)}
              {shareField("cachedPrefixShare", "Repeated prefix", "Share of input that is the same every time (system prompt, shared context).")}
              {shareField("batchableShare", "Can wait 24h", "Share of requests that don't need an instant answer.")}
            </div>

            {errors[line.id]?.length ? (
              <ul role="alert" className="mt-4 list-disc rounded-lg bg-red-50 p-3 pl-8 text-sm text-red-800">
                {errors[line.id].map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            ) : null}
          </fieldset>
        );
      })}

      {lines.length < MAX_LINES && (
        <button
          type="button"
          onClick={onAdd}
          className="h-12 w-full rounded-2xl border border-dashed border-neutral-300 bg-white/50 text-sm font-semibold text-neutral-700 hover:border-accent hover:bg-white hover:text-accent"
        >
          + Add another workload
        </button>
      )}
    </div>
  );
}
