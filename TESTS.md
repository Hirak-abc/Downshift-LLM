# Tests

Run everything with `npm run test` (Vitest, about 1 second). CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs lint, type-check and tests on every push to `main`.

Run one file with `npx vitest run <file>`.

## Cost engine: `src/lib/engine/engine.test.ts`

| Test | What it proves |
| --- | --- |
| listCost › prices input and output tokens per 1M at list price | Base math: 1,000 requests × (1,000 × $8 + 500 × $40) / 1M = $28 |
| listCost › switches to long-context rates above the threshold | Claude Haiku 5.5 uses its higher price above 100K input tokens |
| cachedCost › charges one write per cache window and reads for the rest | Caching math worked by hand: 8,640 five-minute windows, so 8,640 writes at the write price and reads for the rest |
| cachedCost › never costs more than not caching | Low traffic, where every request writes, falls back to the uncached price |
| cachedCost › ignores prefixes below the provider minimum | Prefixes under 1,024 tokens get no caching savings |
| batchedCost › discounts only the share that can wait | 100% / 50% batchable traffic, and a model with no batch API |
| evaluateLine › **does not double-count** | Lever savings add up exactly to current minus final cost, and caching savings are priced on the recommended model, not on the model being replaced |
| evaluateLine › only recommends models that meet the quality requirement | "Must stay frontier" code generation only gets tier-1 options |
| evaluateLine › never recommends a legacy model | GPT-4o users are moved to current models only |
| evaluateLine › routes the assumed easy share to a cheaper model… | Routing applies for "frontier" lines, but not for "cheapest that works" |
| evaluateLine › applies the Meterline discount after every other lever | The 20% commit is applied to the final optimised cost |
| evaluateLine › keeps the current model when it is already the cheapest | No pointless switch, and the "already the cheapest" reason is shown |
| evaluateWorkload › reports an honest low band | An efficient workload saving under $50/month gets the "low" band |
| evaluateWorkload › totals lines and lever contributions consistently | Lever totals add up to monthly savings, and annual savings are 12 × monthly |
| bandFor › uses the $50 and $1,000 thresholds | Savings bands match the brief |

## Catalogue and tiers: `src/lib/pricing/catalog.test.ts`

| Test | What it proves |
| --- | --- |
| covers every provider with a flagship and a small current model | Every provider meets the brief's coverage requirement |
| has unique ids and sane prices | No duplicate ids, prices are positive, cache reads are cheaper than input |
| backs every tier with a benchmark score or a written note | No unexplained tier placement |
| maps Intelligence Index scores onto three tiers | The 50 / 33 boundaries |
| promotes classification and summarisation by one tier | The task adjustment, which never goes past tier 1 |

## Workload schema: `src/lib/domain.test.ts`

| Test | What it proves |
| --- | --- |
| accepts a well-formed line | The shared zod schema accepts valid input |
| rejects shares outside 0–1 and negative volumes | Range validation |
| rejects unknown task types | Enum validation |

_Coming in Milestone 3: tests that validate LLM intake output._
