import "server-only";
import { INTAKE_JSON_SCHEMA } from "./schema";
import { buildSystemPrompt, buildUserMessage } from "./prompt";

/** Model used for intake, and its list price (USD per 1M tokens, see PRICING_SOURCES.md). */
export const INTAKE_MODEL = {
  id: process.env.LLM_MODEL ?? "gemini-3.5-flash-lite",
  inputPrice: 0.3,
  outputPrice: 2.5,
};
export const INTAKE_MAX_OUTPUT_TOKENS = 2048;
export const INTAKE_TIMEOUT_MS = 15_000;

/**
 * Worst-case cost of one intake call, reserved against the daily cap before calling.
 * Input is bounded by the prompt plus the max description length (~4 chars per token,
 * with 2x headroom); output by maxOutputTokens.
 */
export function worstCaseCallCost(descriptionChars: number): number {
  const inputTokens = ((buildSystemPrompt().length + descriptionChars) / 4) * 2;
  return (inputTokens * INTAKE_MODEL.inputPrice + INTAKE_MAX_OUTPUT_TOKENS * INTAKE_MODEL.outputPrice) / 1e6;
}

export class IntakeLlmError extends Error {
  constructor(
    message: string,
    readonly kind: "timeout" | "http" | "empty",
  ) {
    super(message);
  }
}

/** Calls Gemini with a JSON-schema-constrained output. Returns the raw JSON text. */
export async function callIntakeModel(description: string): Promise<string> {
  const key = process.env.LLM_API_KEY;
  if (!key) throw new IntakeLlmError("LLM_API_KEY is not set", "http");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), INTAKE_TIMEOUT_MS);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${INTAKE_MODEL.id}:generateContent`,
      {
        method: "POST",
        signal: controller.signal,
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: buildSystemPrompt() }] },
          contents: [{ role: "user", parts: [{ text: buildUserMessage(description) }] }],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: INTAKE_MAX_OUTPUT_TOKENS,
            responseMimeType: "application/json",
            responseJsonSchema: INTAKE_JSON_SCHEMA,
          },
        }),
      },
    );
    if (!res.ok) throw new IntakeLlmError(`Gemini returned HTTP ${res.status}`, "http");
    const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    if (!text) throw new IntakeLlmError("Gemini returned no content", "empty");
    return text;
  } catch (err) {
    if (err instanceof IntakeLlmError) throw err;
    if (controller.signal.aborted) throw new IntakeLlmError("Gemini timed out", "timeout");
    throw new IntakeLlmError(`Gemini request failed: ${(err as Error).message}`, "http");
  } finally {
    clearTimeout(timer);
  }
}
