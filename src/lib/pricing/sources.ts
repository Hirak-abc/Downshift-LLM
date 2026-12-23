/**
 * Official pricing page for each provider, as listed in PRICING_SOURCES.md.
 * The results page links every price to one of these.
 */
import type { Provider } from "@/lib/domain";

export const PRICING_SOURCE_URLS: Record<Provider, string> = {
  openai: "https://developers.openai.com/api/docs/pricing",
  anthropic: "https://platform.claude.com/docs/en/about-claude/pricing",
  google: "https://ai.google.dev/gemini-api/docs/pricing",
  mistral: "https://docs.mistral.ai/inference/pricing",
  deepseek: "https://api-docs.deepseek.com/quick_start/pricing",
  together: "https://www.together.ai/pricing",
};

/** Date every catalogue price was last checked against its source. */
export const PRICES_CHECKED_ON = "2026-12-21";
