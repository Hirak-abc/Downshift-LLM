# Tests

Run everything with `npm run test` (Vitest, about 1 second). There are 40 tests. CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs lint, type-check and tests on every push to `main`.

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

## LLM output validation: `src/lib/intake/schema.test.ts`

| Test | What it proves |
| --- | --- |
| accepts a valid response and keeps the LLM's inferred marks | The happy path, with values passed through unchanged |
| rejects text that is not JSON | Chatty or non-JSON output is refused, so the UI falls back to the manual form |
| rejects JSON that does not match the schema | Unknown task types, wrong top-level keys and string-typed numbers are refused |
| reports an empty extraction as 'no workload' | Off-topic or injected text gets its own message, not a generic error |
| replaces unknown model ids and fills nulls with defaults | Invented model ids never reach the engine; defaults are marked estimated |
| clamps out-of-range numbers and converts percentages | Negative, fractional and 0–100 values are normalised and marked estimated |
| marks the model as inferred when the user's text never names it | The code checks the text itself instead of trusting the LLM's `inferred` list |
| caps the number of lines | At most 10 lines are accepted |
| descriptionNamesModel › matches ids and names… | Model-name detection ignores case and punctuation |

## Intake endpoint: `src/app/api/intake/route.test.ts`
Gemini and Supabase are replaced with test doubles, so these tests run in CI without keys.

| Test | What it proves |
| --- | --- |
| returns validated lines on the happy path | End-to-end request → validated lines |
| falls back with a clear message when the LLM output is invalid | Invalid output returns `bad_output` (502), and the UI shows the manual form |
| falls back on timeout | A timeout returns a clear `timeout` reason |
| works as 'disabled' when the AI is switched off | `AI_INTAKE_ENABLED=false` never calls the LLM |
| rejects over-long input before spending anything | The length check runs before the rate limit and the LLM call |
| refuses when rate limited or over the daily budget | Neither case reaches the LLM |
| never lets the daily cap exceed $5 | A misconfigured env var can't raise the hard cap |

## Docs stay in sync: `src/lib/intake/prompts-doc.test.ts`
| Test | What it proves |
| --- | --- |
| contains the exact system prompt the code sends | PROMPTS.md shows the real prompt |
