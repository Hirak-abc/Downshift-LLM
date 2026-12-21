# Build log

<!-- One entry per day for all 6 days. Write the hours and the reflections yourself; reviewers compare this file with git history. -->

## Day 1 — 2026-12-21

**Hours worked:** 4
**Shipped today:** Read the brief, planned 5 milestones (tasks.md), scaffolded Next.js + TypeScript + Tailwind, set up lint/type-check/Vitest and GitHub Actions CI, defined the shared workload schema with zod, created skeletons of every required doc. Then Milestone 2: read all six providers' official pricing pages and built a 30-model catalogue, set quality tiers from the Artificial Analysis Intelligence Index (LMArena where AA has no score), and wrote the deterministic cost engine (model switch → routing → caching → batch → 20% commit) with 23 tests, `PRICING_SOURCES.md` and `MODEL_TIERS.md`.
**Learned:** Third-party pricing trackers disagree with each other and are often stale, so I only trusted the providers' own pages. Those pages hide details that change the math: OpenAI now charges for cache writes, several models have long-context surcharges, and Gemini 3.8 Flash is on an introductory price that ends Dec 31. I also learned that the order of savings levers matters. If you count caching savings on a model you're telling the user to replace, you double-count, so the engine picks the target model first and prices every other lever on it.
**Stuck on:** No single benchmark covers every model. Artificial Analysis has no score for DeepSeek V4 Pro, Gemini 3.8 Flash or the smallest models, so I fell back to LMArena and wrote down where I used judgment. Groq no longer publishes per-token prices, so I switched the open-weight provider to Together AI. Smaller setup snags: Vitest needed newer Node types, and my first push was rejected because GitHub had created a README and LICENSE, so I rebased onto them.
**Tomorrow:** Workload form that persists across reloads, and the plain-English AI intake with schema validation, fallback and spend cap.

<!-- Assumptions made today (the brief says to record them here):
- Groq lists no public per-token prices, so Together AI is the open-weight host.
- Gemini 3.8 Flash uses its January 2027 price, because the tool launches next month.
- DeepSeek has no batch API; its 50% off-peak rate is treated as the 'can wait' discount.
- Current spend assumes no caching or batch today. -->

## Day 2 — 2026-12-21

**Hours worked:** 3
**Shipped today:** Milestone 3: a multi-line workload form that persists in localStorage; plain-English intake via Gemini with JSON-schema output, zod validation, clamping and defaults, and "estimated" marks that the user reviews before calculating; fallback to the manual form on timeout, invalid output or AI disabled; per-IP rate limits and a hard daily spend cap in Postgres (fails closed); PROMPTS.md; 17 new tests (40 total).
**Learned:** You can't trust the LLM's own list of "inferred" fields. It mapped "Gemini" to a specific model without flagging it, so I added a code check that marks the model as estimated if its name isn't in the user's text. Schema validation alone isn't enough either: a prompt-injection test ("ignore all previous instructions…") still returned valid JSON, describing a made-up workload. Also, Supabase rejects secret keys from anything that looks like a browser, which is a good guardrail.
**Stuck on:** The brief's own example is ambiguous: "a nightly job that tags 200k tickets" could be 200k a night or 200k a month. I chose to read unclear volumes as monthly and mark them estimated, so the user confirms instead of the AI guessing silently. I also had to recreate the Supabase project, because the region can't be changed after creation.
**Tomorrow:** Full results page, lead capture with email, shareable report URL and the Open Graph image.

<!-- Assumptions made: a "chat" counts as 3 requests unless stated; a volume with no time period is read as per month and marked estimated; the AI is refused (fails closed) if the rate-limit database is down. -->
