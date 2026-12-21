# Pricing sources

Every price in the engine ([src/lib/pricing/catalog.ts](src/lib/pricing/catalog.ts)) with the official page it came from. All prices are USD per 1M tokens, standard tier, read on 2026-12-21.

**Rules applied everywhere**
- **Launch-month prices.** Where a provider has announced a price for January 2027, that price is used, because the tool launches next month. The two cases are Gemini 3.8 Flash's introductory price ending and Gemini 4's cache-write change.
- **Cache write.** This is the cost of the first request that puts a prefix in the cache. Where a provider charges no write surcharge, it equals the input price.
- **Batch.** This is the multiplier for traffic that can wait up to 24 hours.
- **Ignored on purpose.** Data-residency (+10%) and fast or priority tiers are left out. The engine prices the default tier.

## OpenAI
Source: https://developers.openai.com/api/docs/pricing (redirect from platform.openai.com/docs/pricing). Cache write is the "30m write" column. Above 272K input tokens, the "Long" rates apply to the whole request. Batch: 50% off.
- gpt-6.3-astra: input $8 / output $40, cache read $0.40, cache write $10. Long: $16 / $60 / $0.80 / $20. Checked 2026-12-21.
- gpt-6.2-sol: input $2 / output $10, cache read $0.10, cache write $2.50. Long: $4 / $15 / $0.20 / $5. Checked 2026-12-21.
- gpt-6.1-terra: input $1 / output $5, cache read $0.05, cache write $1.25. Long: $2 / $7.50 / $0.10 / $2.50. Checked 2026-12-21.
- gpt-6-luna: input $0.10 / output $0.50, cache read $0.01, cache write $0.125. Long: $0.20 / $0.75 / $0.02 / $0.25. Checked 2026-12-21.
- gpt-5.5 (legacy): input $5 / output $30, cache read $0.50. No write column, so writes are priced at input. Long: $10 / $45 / $1. Checked 2026-12-21.
- gpt-4.1 (legacy): input $2 / output $8, cache read $0.50. Checked 2026-12-21.
- gpt-4o (legacy): input $2.50 / output $10, cache read $1.25. Checked 2026-12-21.
- gpt-4o-mini (legacy): input $0.15 / output $0.60, cache read $0.075. Checked 2026-12-21.

## Anthropic
Source: https://platform.claude.com/docs/en/about-claude/pricing (redirect from docs.claude.com). Cache write is the 5-minute write (1.25x input). Batch: 50% off.
- Claude Fable 5.2: input $8 / output $40. Checked 2026-12-21.
- Prompt caching (Fable 5.2): write $10 / read $0.20. Checked 2026-12-21.
- Claude Opus 5.5: input $4 / output $20. Checked 2026-12-21.
- Prompt caching (Opus 5.5): write $5 / read $0.20. Checked 2026-12-21.
- Claude Sonnet 5.5: input $2 / output $10. Checked 2026-12-21.
- Prompt caching (Sonnet 5.5): write $2.50 / read $0.10. Checked 2026-12-21.
- Claude Haiku 5.5 (prompts up to 100K tokens): input $0.10 / output $0.50. Checked 2026-12-21.
- Prompt caching (Haiku 5.5): write $0.125 / read $0.01. Over 100K tokens: $0.50 / $2.50, write $0.625 / read $0.05. Checked 2026-12-21.
- Claude Sonnet 4.6 (legacy): input $3 / output $15, write $3.75 / read $0.30. Checked 2026-12-21.
- Claude Haiku 4.5 (legacy): input $1 / output $5, write $1.25 / read $0.10. Checked 2026-12-21.

## Google (Gemini)
Source: https://ai.google.dev/gemini-api/docs/pricing (now served at https://aistudio.google.com/docs/pricing). Batch: 50% off.
- **Cache-write rule:** the page says that from 2027-01-12, cache writes on all Gemini 4 models cost 1.25x the input rate, so 1.25x is used for Gemini 4. Other Gemini models use implicit caching with no write surcharge.
- **Storage:** per-hour cache storage is left out, because implicit caching has none.
- gemini-4-carbon: input $4 / output $20, cache read $0.20, write $5. Checked 2026-12-21.
- gemini-4-neon: input $3 / output $15, cache read $0.15, write $3.75. Checked 2026-12-21.
- gemini-4-hydrogen: input $1.50 / output $7.50, cache read $0.075, write $1.875. Checked 2026-12-21.
- gemini-3.8-flash: input $1.50 / output $7.50, cache read $0.15. This is the price from 2027-01-01; the introductory $0.75 / $3.75 ends 2026-12-31. Checked 2026-12-21.
- gemini-3.5-flash-lite: input $0.30 / output $2.50, cache read $0.03. Checked 2026-12-21.
- gemini-3.1-pro-preview (legacy): input $2 / output $12, cache read $0.20. Above 200K tokens: $4 / $18 / $0.40. Checked 2026-12-21.

## Mistral
Source: https://docs.mistral.ai/inference/pricing (linked from https://mistral.ai/pricing).
- **Batch:** 50% off, per the FAQ at https://mistral.ai/pricing.
- **Cache write:** no surcharge is listed, so it is priced at input.
- mistral-large-4: input $0.70 / output $2.10, cache read $0.07. Checked 2026-12-21.
- mistral-5-flash: input $0.21 / output $0.60, cache read $0.025. Checked 2026-12-21.
- mistral-5-nano: input $0.105 / output $0.30, cache read $0.0125. Checked 2026-12-21.
- mistral-small-4: input $0.15 / output $0.60, no cached price listed. Checked 2026-12-21.

## DeepSeek
Source: https://api-docs.deepseek.com/quick_start/pricing. DeepSeek lists two models only, so it has no separate mid tier.
- **Prices used:** peak prices are the list price. Off-peak is half price: 01:00–04:00 and 06:00–10:00 UTC on weekdays are peak, every other hour is off-peak.
- **Batch:** DeepSeek has no batch API. Traffic that can wait a day can run off-peak, so the engine models off-peak as a 0.5 "batch" multiplier.
- **Caching:** automatic. A cache miss is billed at the input price, a hit at the cache-hit price.
- deepseek-v4-pro: input $1.32 / output $3.96, cache hit $0.044. Checked 2026-12-21.
- deepseek-flash (V4.1 Flash): input $0.30 / output $1.20, cache hit $0.006. Checked 2026-12-21.

## Together AI (open-weight models)
Source: https://www.together.ai/pricing (Serverless Inference table). Cached-input prices are as shown in the table. No batch discount is stated for chat models, so none is applied.
- Groq was the first choice, but https://groq.com/pricing listed no per-token prices on 2026-12-21. It showed only "Talk to sales".
- Llama is not in Together's serverless chat table, so the open-weight line-up is Kimi, DeepSeek, GLM and Qwen.
- Kimi K3.1 Pro: input $2 / output $10, cached $0.20. Checked 2026-12-21.
- DeepSeek V4.1 Flash 1214: input $0.24 / output $0.96, cached $0.0048. Checked 2026-12-21.
- GLM-5.3-Flash: input $0.15 / output $0.50, cached $0.03. Checked 2026-12-21.
- Qwen3.5 9B: input $0.17 / output $0.25, no cached price. Checked 2026-12-21.

## Meterline committed capacity
- Flat 20% off list price, as stated in the brief. This is an assumption, not a published price.
