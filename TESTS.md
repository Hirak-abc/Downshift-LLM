# Tests

Run everything with `npm run test` (Vitest, about 1 second). There are **84 tests in 12 files**. CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs lint, type-check and tests on every push to `main` and on every pull request.

Every endpoint test replaces Supabase, Gemini and Resend with test doubles, so the suite runs in CI without any keys.

> **Windows note:** run the tests from `G:\Credex` (capital drive letter). From `g:\Credex` every suite fails with "Vitest failed to find the runner", because the lowercase path makes Vitest load twice.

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

## Results view: `src/lib/report-view.test.ts`
| Test | What it proves |
| --- | --- |
| leverRows › lists the four self-serve levers in engine order, then the optional commit | The chart shows levers in the order they're applied, with Meterline's commit kept apart |
| leverRows › self-serve rows add up to the headline monthly saving | The chart and the headline can never disagree |
| savingsShare › is 0 for a zero-spend workload instead of NaN | No "NaN%" on screen for an empty workload |
| savingsShare › is between 0 and 1 for a normal workload | The percentage cut is sane |
| stepRows › starts at today's cost and ends at the optimised cost… | The step-by-step table chains exactly from one step to the next |
| stepRows › only shows a routing step when the engine routes | No empty "Route 30%" row for lines that aren't routed |

## Pricing source links: `src/lib/pricing/sources.test.ts`
| Test | What it proves |
| --- | --- |
| links every provider to the same official page PRICING_SOURCES.md cites | The "pricing" links on the results page match the documented sources |
| uses the check date PRICING_SOURCES.md states | The "prices checked on" date shown to users matches the docs |

## Leads endpoint: `src/app/api/leads/route.test.ts`
| Test | What it proves |
| --- | --- |
| stores a lead with savings recomputed by the server, not sent by the client | A `monthlySavings` field sent by the browser is ignored; the stored figure comes from the engine. Email is lowercased and trimmed |
| accepts an email-only price alert | Optional fields really are optional |
| rejects a bad email / unknown kind / no workload / unknown model / unknown role / non-JSON body | Bad input never reaches the rate limiter, the database or the email sender |
| pretends to succeed for bots that fill the honeypot, and stores nothing | Bots get no signal; nothing is saved or sent |
| refuses when rate-limited | 429, and nothing is saved |
| fails closed when the database is unavailable | If the rate limiter, the report insert or the lead insert fails, the user gets a clear 503 and no email is sent |
| emails the report link to the address given, and records that it was sent | The email goes to the submitted address, with the report link in HTML and text |
| keeps the lead and returns the link when the email fails | A Resend failure never loses the lead; the link is returned for the UI to show |
| records 'not attempted' when email isn't configured | `email_sent` is `null`, not `false`, when there is no API key |

## Reports endpoint: `src/app/api/reports/route.test.ts`
| Test | What it proves |
| --- | --- |
| stores only the workload and returns the public link | Even if the browser sends an email or company, they never reach `createReport` |
| rejects no lines / an unknown model / a malformed line / a non-JSON body | Validation runs before the rate limiter and the database |
| refuses when rate-limited | 429 |
| fails closed when the database is unavailable | 503 with a clear reason |

## Report ids and links: `src/lib/reports.test.ts`
| Test | What it proves |
| --- | --- |
| makes 10-character base-62 ids that the schema and the database check accept | The id format matches the `reports.id` check constraint |
| does not repeat across many draws | 5,000 ids, no collisions |
| uses every character of the alphabet | Rejection sampling leaves no character out (no modulo bias) |
| ReportIdSchema › rejects malformed ids, including `../../etc/` | Bad ids never reach the database query |
| reportUrl › joins the site URL and path without a double slash | Email and share links are well-formed whatever `NEXT_PUBLIC_SITE_URL` ends with |

## Report emails: `src/lib/email/report-email.test.ts`
| Test | What it proves |
| --- | --- |
| puts the report link and the figures in both the HTML and text (for each lead kind) | Every email carries the link and the three figures, in both formats |
| leads with the savings figure for an emailed report | The subject line shows the number people care about |
| escapes the link in HTML | A hostile URL can't inject markup |
| does not promise a sales call in a price-alert email | Low-savings users are told plainly there are no sales calls |

## Checked by hand (not automated)
- **Lighthouse, mobile, production build** (`npm run build && npm start`): 93 performance, 100 accessibility, 100 best practices, 100 SEO.
- **End to end with real services:** calculated a workload, created a share link and opened it, submitted "Email me this report", received the email and opened its link; the `leads` row shows `email_sent = true`.
- **Report pages:** unknown, malformed and path-traversal ids all return 404 with `noindex`.
- **Social cards:** the savings card and the generic card render at 1200×630; `og:image`, `twitter:card` and `twitter:image` are in the page head.

