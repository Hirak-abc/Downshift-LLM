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
  "w-full rounded-lg border bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none";

function Estimated() {
  return (
    <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-amber-900 uppercase">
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
              <span className="pointer-events-none absolute top-2 right-3 text-sm text-neutral-500">%</span>
            </div>
            <p id={fid(`${f}-hint`)} className="mt-1 text-xs text-neutral-500">
              {hint}
            </p>
          </div>
        );

        return (
          <fieldset key={line.id} className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
            <legend className="sr-only">Workload {index + 1}</legend>
            <div className="mb-4 flex items-start gap-3">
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
                  className="w-full border-0 border-b border-transparent p-0 pb-1 text-base font-semibold hover:border-neutral-300 focus:border-emerald-600 focus:ring-0 focus:outline-none"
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

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
          className="w-full rounded-2xl border-2 border-dashed border-neutral-300 py-3 text-sm font-medium text-neutral-700 hover:border-emerald-600 hover:text-emerald-800"
        >
          + Add another workload
        </button>
      )}
    </div>
  );
}
