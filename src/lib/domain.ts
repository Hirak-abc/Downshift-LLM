/**
 * Core domain types for the cost optimizer.
 *
 * The zod schemas are the single source of truth: the manual form, the
 * LLM intake validator and the cost engine all use these, so a workload
 * line means the same thing everywhere.
 */
import { z } from "zod";

export const PROVIDERS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "groq",
] as const;
export const ProviderSchema = z.enum(PROVIDERS);
export type Provider = z.infer<typeof ProviderSchema>;

export const PROVIDER_LABELS: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google (Gemini)",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq (open-weight)",
};

export const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "codegen",
  "rag",
  "agentic",
] as const;
export const TaskTypeSchema = z.enum(TASK_TYPES);
export type TaskType = z.infer<typeof TaskTypeSchema>;

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  chat: "Chat",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  codegen: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

export const QUALITY_REQUIREMENTS = ["frontier", "good_enough", "cheapest"] as const;
export const QualityRequirementSchema = z.enum(QUALITY_REQUIREMENTS);
export type QualityRequirement = z.infer<typeof QualityRequirementSchema>;

export const QUALITY_REQUIREMENT_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

/** Quality tier of a model for a given task type. 1 = frontier, 3 = small. */
export const QualityTierSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export type QualityTier = z.infer<typeof QualityTierSchema>;

/** Minimum tier a model must reach for each quality requirement. */
export const REQUIRED_TIER: Record<QualityRequirement, QualityTier> = {
  frontier: 1,
  good_enough: 2,
  cheapest: 3,
};

/** Size class within a provider's line-up. */
export type ModelClass = "flagship" | "mid" | "small";

/** Prices in USD per 1M tokens. `null` means the provider does not offer it. */
export interface ModelPricing {
  input: number;
  output: number;
  cacheWrite: number | null;
  cacheRead: number | null;
  /** Discount multiplier for batch / async traffic, e.g. 0.5. */
  batchMultiplier: number | null;
}

export interface Model {
  id: string;
  provider: Provider;
  name: string;
  class: ModelClass;
  pricing: ModelPricing;
  /** Quality tier per task type; see MODEL_TIERS.md for sources. */
  tiers: Record<TaskType, QualityTier>;
}

export const MAX_LINES = 10;

/** One line of a user's workload, as collected by the form or the intake. */
export const WorkloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().max(80).default(""),
  modelId: z.string().min(1).max(64),
  requestsPerMonth: z.number().int().min(0).max(10_000_000_000),
  inputTokens: z.number().int().min(0).max(2_000_000),
  outputTokens: z.number().int().min(0).max(200_000),
  taskType: TaskTypeSchema,
  quality: QualityRequirementSchema,
  /** 0–1: share of input tokens that is a repeated prefix (cacheable). */
  cachedPrefixShare: z.number().min(0).max(1),
  /** 0–1: share of requests that can wait up to 24 h (batchable). */
  batchableShare: z.number().min(0).max(1),
});
export type WorkloadLine = z.infer<typeof WorkloadLineSchema>;

export const WorkloadSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(MAX_LINES),
});
export type Workload = z.infer<typeof WorkloadSchema>;
