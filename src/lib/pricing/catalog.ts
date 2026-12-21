/**
 * Model catalogue: every price here is traceable to PRICING_SOURCES.md and
 * every tier to MODEL_TIERS.md. Prices are USD per 1M tokens, checked 2026-12-21,
 * and reflect the list price in effect from January 2027 (the launch month).
 */
import type { Model, ModelClass, Provider, QualityTier, TaskType, TierEvidence, ModelPricing } from "@/lib/domain";
import { TASK_TYPES } from "@/lib/domain";

/** Tasks where a model one tier lower usually performs as well (judgment, see MODEL_TIERS.md). */
const EASIER_TASKS: readonly TaskType[] = ["classification", "summarisation"];

/** Tier boundaries on the Artificial Analysis Intelligence Index. */
export function tierFromIndex(aaIndex: number): QualityTier {
  if (aaIndex >= 50) return 1;
  if (aaIndex >= 33) return 2;
  return 3;
}

/** Expand a base tier into per-task tiers, promoting easier tasks by one tier. */
export function tiersFromBase(
  base: QualityTier,
  overrides: Partial<Record<TaskType, QualityTier>> = {},
): Record<TaskType, QualityTier> {
  const tiers = {} as Record<TaskType, QualityTier>;
  for (const task of TASK_TYPES) {
    const promoted = EASIER_TASKS.includes(task) ? Math.max(1, base - 1) : base;
    tiers[task] = overrides[task] ?? (promoted as QualityTier);
  }
  return tiers;
}

interface ModelSpec {
  id: string;
  provider: Provider;
  name: string;
  class: ModelClass;
  legacy?: boolean;
  pricing: ModelPricing;
  evidence: TierEvidence;
  /** Used when there is no AA index; must be explained in `evidence.note`. */
  baseTier?: QualityTier;
  overrides?: Partial<Record<TaskType, QualityTier>>;
}

function model(spec: ModelSpec): Model {
  const base = spec.baseTier ?? (spec.evidence.aaIndex !== undefined ? tierFromIndex(spec.evidence.aaIndex) : undefined);
  if (base === undefined) throw new Error(`Model ${spec.id} needs an AA index or an explicit baseTier`);
  return {
    id: spec.id,
    provider: spec.provider,
    name: spec.name,
    class: spec.class,
    legacy: spec.legacy,
    pricing: spec.pricing,
    evidence: spec.evidence,
    tiers: tiersFromBase(base, spec.overrides),
  };
}

const HALF = 0.5;

export const MODELS: readonly Model[] = [
  // ── OpenAI ─ cache write = "30m write" column; long rates above 272K input tokens
  model({
    id: "gpt-6.3-astra", provider: "openai", name: "GPT-6.3 Astra", class: "flagship",
    pricing: { input: 8, output: 40, cacheWrite: 10, cacheRead: 0.4, batchMultiplier: HALF,
      longContext: { thresholdTokens: 272_000, input: 16, output: 60, cacheWrite: 20, cacheRead: 0.8 } },
    evidence: { aaIndex: 61, arenaText: 1552 },
  }),
  model({
    id: "gpt-6.2-sol", provider: "openai", name: "GPT-6.2 Sol", class: "mid",
    pricing: { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1, batchMultiplier: HALF,
      longContext: { thresholdTokens: 272_000, input: 4, output: 15, cacheWrite: 5, cacheRead: 0.2 } },
    evidence: { aaIndex: 54 },
  }),
  model({
    id: "gpt-6.1-terra", provider: "openai", name: "GPT-6.1 Terra", class: "mid",
    pricing: { input: 1, output: 5, cacheWrite: 1.25, cacheRead: 0.05, batchMultiplier: HALF,
      longContext: { thresholdTokens: 272_000, input: 2, output: 7.5, cacheWrite: 2.5, cacheRead: 0.1 } },
    evidence: { aaIndex: 47 },
  }),
  model({
    id: "gpt-6-luna", provider: "openai", name: "GPT-6 Luna", class: "small",
    pricing: { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01, batchMultiplier: HALF,
      longContext: { thresholdTokens: 272_000, input: 0.2, output: 0.75, cacheWrite: 0.25, cacheRead: 0.02 } },
    evidence: { aaIndex: 24 },
  }),
  model({
    id: "gpt-5.5", provider: "openai", name: "GPT-5.5", class: "flagship", legacy: true,
    pricing: { input: 5, output: 30, cacheWrite: 5, cacheRead: 0.5, batchMultiplier: HALF,
      longContext: { thresholdTokens: 272_000, input: 10, output: 45, cacheWrite: 10, cacheRead: 1 } },
    evidence: { note: "Legacy; not on current leaderboards. Shown for current-spend math only." },
    baseTier: 2,
  }),
  model({
    id: "gpt-4.1", provider: "openai", name: "GPT-4.1", class: "flagship", legacy: true,
    pricing: { input: 2, output: 8, cacheWrite: 2, cacheRead: 0.5, batchMultiplier: HALF },
    evidence: { note: "Legacy; not on current leaderboards." },
    baseTier: 2,
  }),
  model({
    id: "gpt-4o", provider: "openai", name: "GPT-4o", class: "flagship", legacy: true,
    pricing: { input: 2.5, output: 10, cacheWrite: 2.5, cacheRead: 1.25, batchMultiplier: HALF },
    evidence: { note: "Legacy; not on current leaderboards." },
    baseTier: 2,
  }),
  model({
    id: "gpt-4o-mini", provider: "openai", name: "GPT-4o mini", class: "small", legacy: true,
    pricing: { input: 0.15, output: 0.6, cacheWrite: 0.15, cacheRead: 0.075, batchMultiplier: HALF },
    evidence: { note: "Legacy; not on current leaderboards." },
    baseTier: 3,
  }),

  // ── Anthropic ─ cache write = 5-minute write (1.25x input); batch 50%
  model({
    id: "claude-fable-5-2", provider: "anthropic", name: "Claude Fable 5.2", class: "flagship",
    pricing: { input: 8, output: 40, cacheWrite: 10, cacheRead: 0.2, batchMultiplier: HALF },
    evidence: { aaIndex: 62, arenaText: 1506 },
  }),
  model({
    id: "claude-opus-5-5", provider: "anthropic", name: "Claude Opus 5.5", class: "flagship",
    pricing: { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2, batchMultiplier: HALF },
    evidence: { aaIndex: 55, arenaText: 1503 },
  }),
  model({
    id: "claude-sonnet-5-5", provider: "anthropic", name: "Claude Sonnet 5.5", class: "mid",
    pricing: { input: 2, output: 10, cacheWrite: 2.5, cacheRead: 0.1, batchMultiplier: HALF },
    evidence: { aaIndex: 52 },
  }),
  model({
    id: "claude-haiku-5-5", provider: "anthropic", name: "Claude Haiku 5.5", class: "small",
    pricing: { input: 0.1, output: 0.5, cacheWrite: 0.125, cacheRead: 0.01, batchMultiplier: HALF,
      longContext: { thresholdTokens: 100_000, input: 0.5, output: 2.5, cacheWrite: 0.625, cacheRead: 0.05 } },
    evidence: { aaIndex: 34 },
  }),
  model({
    id: "claude-sonnet-4-6", provider: "anthropic", name: "Claude Sonnet 4.6", class: "mid", legacy: true,
    pricing: { input: 3, output: 15, cacheWrite: 3.75, cacheRead: 0.3, batchMultiplier: HALF },
    evidence: { note: "Legacy; no score on current leaderboards." },
    baseTier: 2,
  }),
  model({
    id: "claude-haiku-4-5", provider: "anthropic", name: "Claude Haiku 4.5", class: "small", legacy: true,
    pricing: { input: 1, output: 5, cacheWrite: 1.25, cacheRead: 0.1, batchMultiplier: HALF },
    evidence: { note: "Legacy; no score on current leaderboards." },
    baseTier: 3,
  }),

  // ── Google ─ implicit caching; Gemini 4 cache writes cost 1.25x input from 2027-01-12
  model({
    id: "gemini-4-carbon", provider: "google", name: "Gemini 4 Carbon", class: "flagship",
    pricing: { input: 4, output: 20, cacheWrite: 5, cacheRead: 0.2, batchMultiplier: HALF },
    evidence: { aaIndex: 55, arenaText: 1528 },
  }),
  model({
    id: "gemini-4-neon", provider: "google", name: "Gemini 4 Neon", class: "mid",
    pricing: { input: 3, output: 15, cacheWrite: 3.75, cacheRead: 0.15, batchMultiplier: HALF },
    evidence: { aaIndex: 59, arenaText: 1514 },
  }),
  model({
    id: "gemini-4-hydrogen", provider: "google", name: "Gemini 4 Hydrogen", class: "mid",
    pricing: { input: 1.5, output: 7.5, cacheWrite: 1.875, cacheRead: 0.075, batchMultiplier: HALF },
    evidence: { aaIndex: 50 },
  }),
  model({
    id: "gemini-3.8-flash", provider: "google", name: "Gemini 3.8 Flash", class: "mid",
    // Introductory $0.75/$3.75 ends 2026-12-31; the 2027 list price is used.
    pricing: { input: 1.5, output: 7.5, cacheWrite: 1.5, cacheRead: 0.15, batchMultiplier: HALF },
    evidence: { arenaText: 1497, note: "No AA score. Text Arena 1497 (#13), 6 Elo below Claude Opus 5.5, so tier 1 for chat only." },
    baseTier: 2,
    overrides: { chat: 1 },
  }),
  model({
    id: "gemini-3.5-flash-lite", provider: "google", name: "Gemini 3.5 Flash-Lite", class: "small",
    pricing: { input: 0.3, output: 2.5, cacheWrite: 0.3, cacheRead: 0.03, batchMultiplier: HALF },
    evidence: { note: "No AA score. Google positions Flash-Lite as its smallest model; placed in tier 3." },
    baseTier: 3,
  }),
  model({
    id: "gemini-3.1-pro-preview", provider: "google", name: "Gemini 3.1 Pro (preview)", class: "flagship", legacy: true,
    pricing: { input: 2, output: 12, cacheWrite: 2, cacheRead: 0.2, batchMultiplier: HALF,
      longContext: { thresholdTokens: 200_000, input: 4, output: 18, cacheWrite: 4, cacheRead: 0.4 } },
    evidence: { note: "Previous generation; no AA score." },
    baseTier: 2,
  }),

  // ── Mistral ─ batch 50% (pricing FAQ); no cache-write surcharge listed
  model({
    id: "mistral-large-4", provider: "mistral", name: "Mistral Large 4", class: "flagship",
    pricing: { input: 0.7, output: 2.1, cacheWrite: 0.7, cacheRead: 0.07, batchMultiplier: HALF },
    evidence: { aaIndex: 24 },
  }),
  model({
    id: "mistral-5-flash", provider: "mistral", name: "Mistral 5 Flash", class: "mid",
    pricing: { input: 0.21, output: 0.6, cacheWrite: 0.21, cacheRead: 0.025, batchMultiplier: HALF },
    evidence: { aaIndex: 37 },
  }),
  model({
    id: "mistral-5-nano", provider: "mistral", name: "Mistral 5 Nano", class: "small",
    pricing: { input: 0.105, output: 0.3, cacheWrite: 0.105, cacheRead: 0.0125, batchMultiplier: HALF },
    evidence: { aaIndex: 33 },
  }),
  model({
    id: "mistral-small-4", provider: "mistral", name: "Mistral Small 4", class: "small",
    pricing: { input: 0.15, output: 0.6, cacheWrite: null, cacheRead: null, batchMultiplier: HALF },
    evidence: { note: "No AA score (non-reasoning variant listed without one); placed in tier 3." },
    baseTier: 3,
  }),

  // ── DeepSeek ─ list = peak price; off-peak is half, used as the "can wait" discount
  model({
    id: "deepseek-v4-pro", provider: "deepseek", name: "DeepSeek V4 Pro", class: "flagship",
    pricing: { input: 1.32, output: 3.96, cacheWrite: 1.32, cacheRead: 0.044, batchMultiplier: HALF },
    evidence: { arenaText: 1459, note: "No AA score. Text Arena 1459, below Gemini 3.8 Flash (1497); placed in tier 2." },
    baseTier: 2,
  }),
  model({
    id: "deepseek-flash", provider: "deepseek", name: "DeepSeek V4.1 Flash", class: "small",
    pricing: { input: 0.3, output: 1.2, cacheWrite: 0.3, cacheRead: 0.006, batchMultiplier: HALF },
    evidence: { aaIndex: 38 },
  }),

  // ── Together AI (open-weight models) ─ no batch discount stated for chat models
  model({
    id: "together-kimi-k3.1-pro", provider: "together", name: "Kimi K3.1 Pro", class: "flagship",
    pricing: { input: 2, output: 10, cacheWrite: 2, cacheRead: 0.2, batchMultiplier: null },
    evidence: { aaIndex: 43 },
  }),
  model({
    id: "together-deepseek-v4.1-flash", provider: "together", name: "DeepSeek V4.1 Flash (Together)", class: "mid",
    pricing: { input: 0.24, output: 0.96, cacheWrite: 0.24, cacheRead: 0.0048, batchMultiplier: null },
    evidence: { aaIndex: 38 },
  }),
  model({
    id: "together-glm-5.3-flash", provider: "together", name: "GLM-5.3-Flash", class: "small",
    pricing: { input: 0.15, output: 0.5, cacheWrite: 0.15, cacheRead: 0.03, batchMultiplier: null },
    evidence: { aaIndex: 26 },
  }),
  model({
    id: "together-qwen3.5-9b", provider: "together", name: "Qwen3.5 9B", class: "small",
    pricing: { input: 0.17, output: 0.25, cacheWrite: null, cacheRead: null, batchMultiplier: null },
    evidence: { note: "No AA score (non-reasoning variant listed without one); 9B parameters, placed in tier 3." },
    baseTier: 3,
  }),
];

const BY_ID = new Map(MODELS.map((m) => [m.id, m]));

export function getModel(id: string): Model | undefined {
  return BY_ID.get(id);
}

export function requireModel(id: string): Model {
  const m = BY_ID.get(id);
  if (!m) throw new Error(`Unknown model: ${id}`);
  return m;
}
