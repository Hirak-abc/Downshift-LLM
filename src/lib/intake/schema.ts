/**
 * Contract between the intake LLM and the app.
 *
 * The LLM returns IntakeResponse (JSON). Nothing it says is trusted: the response is
 * parsed with zod, every number is clamped to the workload schema's ranges, unknown
 * model ids are replaced, and any field the LLM left out is filled from a fixed table
 * of defaults. Every value that was not stated by the user is marked as inferred.
 */
import { z } from "zod";
import {
  MAX_LINES,
  QualityRequirementSchema,
  TaskTypeSchema,
  WorkloadLineSchema,
  type TaskType,
  type WorkloadLine,
} from "@/lib/domain";
import { getModel } from "@/lib/pricing/catalog";

export const INTAKE_FIELDS = [
  "modelId",
  "requestsPerMonth",
  "inputTokens",
  "outputTokens",
  "taskType",
  "quality",
  "cachedPrefixShare",
  "batchableShare",
] as const;
export type IntakeField = (typeof INTAKE_FIELDS)[number];
export const IntakeFieldSchema = z.enum(INTAKE_FIELDS);

export const MAX_DESCRIPTION_CHARS = 1500;

const num = z.number().nullable();

export const IntakeLineSchema = z.object({
  label: z.string().max(200),
  modelId: z.string().max(100).nullable(),
  requestsPerMonth: num,
  inputTokens: num,
  outputTokens: num,
  taskType: TaskTypeSchema.nullable(),
  quality: QualityRequirementSchema.nullable(),
  cachedPrefixShare: num,
  batchableShare: num,
  inferred: z.array(IntakeFieldSchema),
});

export const IntakeResponseSchema = z.object({
  lines: z.array(IntakeLineSchema).max(MAX_LINES),
});
export type IntakeResponse = z.infer<typeof IntakeResponseSchema>;

/** JSON Schema sent to the model as its required output format. */
export const INTAKE_JSON_SCHEMA = z.toJSONSchema(IntakeResponseSchema, { target: "draft-7" });

/** Deterministic fallbacks used when the LLM leaves a field empty. */
export const DEFAULTS_BY_TASK: Record<TaskType, { inputTokens: number; outputTokens: number }> = {
  chat: { inputTokens: 2000, outputTokens: 300 },
  classification: { inputTokens: 800, outputTokens: 30 },
  summarisation: { inputTokens: 4000, outputTokens: 400 },
  codegen: { inputTokens: 6000, outputTokens: 800 },
  rag: { inputTokens: 5000, outputTokens: 400 },
  agentic: { inputTokens: 15000, outputTokens: 1000 },
};
export const DEFAULT_MODEL_ID = "gpt-6.2-sol";
export const DEFAULT_REQUESTS = 10_000;

export interface IntakeResult {
  lines: WorkloadLine[];
  /** Inferred fields per line id, for highlighting in the review step. */
  inferred: Record<string, IntakeField[]>;
}

export type ParseOutcome =
  | { ok: true; result: IntakeResult }
  | { ok: false; kind: "invalid" | "no_workload"; error: string };

const normalise = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** True if the user's text names this model (by id or display name), ignoring case and punctuation. */
export function descriptionNamesModel(description: string, modelId: string): boolean {
  const model = getModel(modelId);
  if (!model) return false;
  const text = normalise(description);
  return text.includes(normalise(model.id)) || text.includes(normalise(model.name));
}

export interface ParseOptions {
  /** The user's original text; used to double-check which values were really stated. */
  description?: string;
  makeId?: (i: number) => string;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Parse raw LLM text into validated workload lines. Never throws. */
export function parseIntakeResponse(raw: string, options: ParseOptions = {}): ParseOutcome {
  const makeId = options.makeId ?? ((i: number) => `ai-${i + 1}`);
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { ok: false, kind: "invalid", error: "The AI response was not valid JSON." };
  }
  const parsed = IntakeResponseSchema.safeParse(json);
  if (!parsed.success) return { ok: false, kind: "invalid", error: "The AI response did not match the expected format." };
  if (parsed.data.lines.length === 0) {
    return { ok: false, kind: "no_workload", error: "No LLM workload was found in the description." };
  }

  const lines: WorkloadLine[] = [];
  const inferred: Record<string, IntakeField[]> = {};

  parsed.data.lines.forEach((l, i) => {
    const id = makeId(i);
    const marks = new Set<IntakeField>(l.inferred);
    const fill = <T>(field: IntakeField, value: T | null, fallback: T): T => {
      if (value === null) {
        marks.add(field);
        return fallback;
      }
      return value;
    };
    const int = (field: IntakeField, value: number, max: number) => {
      const out = clamp(Math.round(value), 0, max);
      if (out !== value) marks.add(field);
      return out;
    };
    const share = (field: IntakeField, value: number) => {
      // Accept 0–100 percentages as well as 0–1 fractions.
      const frac = value > 1 ? value / 100 : value;
      const out = clamp(frac, 0, 1);
      if (out !== value) marks.add(field);
      return out;
    };

    const taskType = fill("taskType", l.taskType, "chat");
    const defaults = DEFAULTS_BY_TASK[taskType];
    let modelId = fill("modelId", l.modelId, DEFAULT_MODEL_ID);
    if (!getModel(modelId)) {
      modelId = DEFAULT_MODEL_ID;
      marks.add("modelId");
    }
    // Do not take the LLM's word that a model was stated: check the text.
    if (options.description !== undefined && !descriptionNamesModel(options.description, modelId)) marks.add("modelId");

    const line: WorkloadLine = {
      id,
      label: l.label.trim().slice(0, 80) || `Workload ${i + 1}`,
      modelId,
      requestsPerMonth: int("requestsPerMonth", fill("requestsPerMonth", l.requestsPerMonth, DEFAULT_REQUESTS), 10_000_000_000),
      inputTokens: int("inputTokens", fill("inputTokens", l.inputTokens, defaults.inputTokens), 2_000_000),
      outputTokens: int("outputTokens", fill("outputTokens", l.outputTokens, defaults.outputTokens), 200_000),
      taskType,
      quality: fill("quality", l.quality, "good_enough"),
      cachedPrefixShare: share("cachedPrefixShare", fill("cachedPrefixShare", l.cachedPrefixShare, 0)),
      batchableShare: share("batchableShare", fill("batchableShare", l.batchableShare, 0)),
    };

    // Belt and braces: the final line must satisfy the same schema as the manual form.
    const check = WorkloadLineSchema.safeParse(line);
    if (!check.success) return;
    lines.push(check.data);
    inferred[id] = INTAKE_FIELDS.filter((f) => marks.has(f));
  });

  if (lines.length === 0) return { ok: false, kind: "invalid", error: "The AI response contained no usable workload lines." };
  return { ok: true, result: { lines, inferred } };
}
