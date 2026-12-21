# Model quality tiers

Tiers are defined in code in [src/lib/pricing/catalog.ts](src/lib/pricing/catalog.ts); this file explains them. Tier 1 is the best.

| Requirement | Accepts |
| --- | --- |
| Must stay frontier | Tier 1 only |
| Good enough is fine | Tier 1 or 2 |
| Cheapest that works | Any tier |

## Method

1. **Base tier from one benchmark.** The base tier comes from the [Artificial Analysis Intelligence Index](https://artificialanalysis.ai/leaderboards/models), read on 2026-12-21. It is a composite of independent evals, run by a third party, and covers models from every provider in the catalogue.
   - **Tier 1:** score of 50 or more. That is at least 80% of the top score (62).
   - **Tier 2:** 33 to 49.
   - **Tier 3:** below 33.
2. **Fallback: LMArena.** Where Artificial Analysis lists no score, the [LMArena Text leaderboard](https://arena.ai/leaderboard/text) is used, read on 2026-12-21.
3. **Task adjustment.** Classification/extraction and summarisation move up one tier (a tier-2 model counts as tier 1 there). This is a judgment call; see below.

## Placements

| Model | AA Index | Arena text | Base tier | Source / note |
|---|---|---|---|---|
| Claude Fable 5.2 | 62 | 1506 | 1 | AA leaderboard |
| GPT-6.3 Astra | 61 | 1552 | 1 | AA leaderboard |
| Gemini 4 Neon | 59 | 1514 | 1 | AA leaderboard |
| Claude Opus 5.5 | 55 | 1503 | 1 | AA leaderboard |
| Gemini 4 Carbon | 55 | 1528 | 1 | AA leaderboard |
| GPT-6.2 Sol | 54 | – | 1 | AA leaderboard |
| Claude Sonnet 5.5 | 52 | – | 1 | AA leaderboard |
| Gemini 4 Hydrogen | 50 | – | 1 | AA leaderboard (on the boundary) |
| GPT-6.1 Terra | 47 | – | 2 | AA leaderboard |
| Kimi K3.1 Pro (Together) | 43 | – | 2 | AA leaderboard |
| DeepSeek V4.1 Flash (DeepSeek and Together) | 38 | – | 2 | AA leaderboard (1214 build) |
| Mistral 5 Flash | 37 | – | 2 | AA leaderboard |
| Claude Haiku 5.5 | 34 | – | 2 | AA leaderboard |
| Mistral 5 Nano | 33 | – | 2 | AA leaderboard (on the boundary) |
| Gemini 3.8 Flash | – | 1497 (#13) | 2, **1 for chat** | No AA score. Its Arena text score is 6 Elo below Claude Opus 5.5, so it is tier 1 for chat only, where Arena measures exactly that. |
| DeepSeek V4 Pro | – | 1459 | 2 | No AA score. Arena text is below Gemini 3.8 Flash. |
| GLM-5.3-Flash (Together) | 26 | – | 3 | AA leaderboard |
| GPT-6 Luna | 24 | – | 3 | AA leaderboard |
| Mistral Large 4 | 24 | – | 3 | AA leaderboard ("High" variant) |
| Gemini 3.5 Flash-Lite | – | – | 3 | No score. Google's smallest current model. |
| Mistral Small 4 | – | – | 3 | No score (the non-reasoning variant is listed without one). |
| Qwen3.5 9B (Together) | – | – | 3 | No score. 9B parameters. |
| Legacy: GPT-5.5, GPT-4.1, GPT-4o, Claude Sonnet 4.6, Gemini 3.1 Pro | – | – | 2 | Not on current leaderboards. These can be entered as a user's current model but are never recommended. |
| Legacy: GPT-4o mini, Claude Haiku 4.5 | – | – | 3 | As above. |

## Where I used judgment

- **The tier boundaries.** 50 and 33 are my cut-offs, not a standard. Two models sit on a boundary (Gemini 4 Hydrogen at 50, Mistral 5 Nano at 33), and moving a cut-off by one point would change their tier. Results show the tier next to every recommendation so users can see this.
- **One score for all tasks.** The AA leaderboard page showed only the overall Intelligence Index, not its coding or agentic sub-indices. So code generation, RAG and agentic work use the overall score. A model that is strong at coding but average overall may be under-placed.
- **Easier tasks move up a tier.** Classification/extraction and summarisation are short, well-specified tasks where small models close most of the gap to frontier models, so their tier moves up by one. This is not backed by a single benchmark. It is the assumption most likely to be wrong for hard extraction (long legal documents, nested schemas), and those users should pick "must stay frontier".
- **Reasoning-effort variants.** Leaderboards list "Max", "High" or "xHigh" variants. I used the listed score as the model's score, though at default settings a model may score lower.
- **Models without scores.** Each was placed by its provider's positioning (the smallest model in its line-up). Being tier 3, they are only recommended under "cheapest that works", or under "good enough" for classification and summarisation.
