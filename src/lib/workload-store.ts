"use client";
/**
 * Client-side workload state, persisted to localStorage so the form survives reloads.
 * Built on useSyncExternalStore: the server renders the default state, and the
 * browser switches to the stored state during hydration without a mismatch.
 */
import { useSyncExternalStore } from "react";
import { z } from "zod";
import { MAX_LINES, WorkloadLineSchema, type WorkloadLine } from "@/lib/domain";
import { IntakeFieldSchema, type IntakeField } from "@/lib/intake/schema";

const STORAGE_KEY = "downshift:workload:v1";

const StoredStateSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(MAX_LINES),
  inferred: z.record(z.string(), z.array(IntakeFieldSchema)),
  description: z.string().max(5000),
});
export type WorkloadState = z.infer<typeof StoredStateSchema>;

export function newLine(id: string, overrides: Partial<WorkloadLine> = {}): WorkloadLine {
  return {
    id,
    label: "",
    modelId: "gpt-6.2-sol",
    requestsPerMonth: 10_000,
    inputTokens: 2000,
    outputTokens: 300,
    taskType: "chat",
    quality: "good_enough",
    cachedPrefixShare: 0,
    batchableShare: 0,
    ...overrides,
  };
}

const DEFAULT_STATE: WorkloadState = {
  lines: [newLine("line-1", { label: "Main workload" })],
  inferred: {},
  description: "",
};

let state: WorkloadState | null = null;
const listeners = new Set<() => void>();

function load(): WorkloadState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = StoredStateSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_STATE;
  } catch {
    return DEFAULT_STATE;
  }
}

function getSnapshot(): WorkloadState {
  if (state === null) state = load();
  return state;
}

function getServerSnapshot(): WorkloadState {
  return DEFAULT_STATE;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function updateWorkload(fn: (s: WorkloadState) => WorkloadState): void {
  state = fn(getSnapshot());
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or disabled: the form still works for this session.
  }
  listeners.forEach((l) => l());
}

export function useWorkload(): WorkloadState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Editing a field means the user has reviewed it, so it is no longer "inferred". */
export function clearInferred(inferred: WorkloadState["inferred"], lineId: string, field: IntakeField): WorkloadState["inferred"] {
  const marks = inferred[lineId];
  if (!marks?.includes(field)) return inferred;
  return { ...inferred, [lineId]: marks.filter((f) => f !== field) };
}
