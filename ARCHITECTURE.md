# Architecture

Downshift is one Next.js app on Vercel, with Supabase (Postgres) for storage and rate limits, Gemini for the optional plain-English intake, and Resend for email. The cost engine runs in the browser, so the core calculation needs no server at all.

## System diagram

```mermaid
flowchart LR
  subgraph Browser
    UI[Landing page + calculator]
    ENG[Cost engine<br/>pure TypeScript]
    LS[(localStorage<br/>workload draft)]
    UI <--> ENG
    UI <--> LS
  end

  subgraph Vercel["Vercel (Next.js 16)"]
    INTAKE["/api/intake"]
    LEADS["/api/leads"]
    REPORTS["/api/reports"]
    PAGE["/r/[id] page<br/>+ OG / Twitter images"]
  end

  subgraph Supabase["Supabase Postgres"]
    RL[(rate_limits<br/>llm_spend)]
    RT[(reports<br/>no PII)]
    LT[(leads)]
  end

  GEM[Gemini API]
  RES[Resend API]

  UI -- "plain-English description" --> INTAKE
  INTAKE -- "rate limit + budget reserve" --> RL
  INTAKE -- "JSON-schema request" --> GEM
  UI -- "workload + email" --> LEADS
  UI -- "workload" --> REPORTS
  LEADS --> RL
  LEADS --> RT
  LEADS --> LT
  LEADS -- "report link" --> RES
  REPORTS --> RL
  REPORTS --> RT
  PAGE -- "read workload, re-run engine" --> RT
```

## Data flow
1. **Describe.** The user fills in the form, or types a description. With AI fill-in, `/api/intake` checks the kill switch, input length, per-IP rate limit and daily budget, then asks Gemini for JSON matching a schema. The answer is validated with zod, clamped, and shown in the form with "estimated" marks for the user to review. Nothing is stored.
2. **Calculate.** The engine runs in the browser on the reviewed workload. No request leaves the browser for this step, and the draft is kept in `localStorage`.
3. **Share or email (optional).** "Copy share link" posts the workload to `/api/reports`, which re-validates it and stores it under a random 10-character id. A lead form posts the workload and email to `/api/leads`, which stores a report and a lead, then emails the link through Resend.
4. **View a shared report.** `/r/[id]` loads the stored workload and re-runs the same engine on the server, so the page, its metadata and its social card always agree.

## Stack choice
| Choice | Why | Trade-off |
| --- | --- | --- |
| **Next.js (App Router) on Vercel** | One codebase for the static landing page, API routes, server-rendered report pages and generated OG images. Free hobby tier, deploys from GitHub. | Tied to Vercel's serverless model; long-running jobs (price-drop alerts) will need a cron or queue. |
| **Engine in the browser** | Instant results, zero server cost per calculation, works even when every backend service is down. | The catalogue ships to the client (a few KB); prices update only on deploy. |
| **Supabase Postgres** | Atomic rate limits and budget reservation as SQL functions; row-level security keeps leads private; free tier is plenty. | Every guarded request makes one or two database round-trips. |
| **Gemini Flash-Lite for intake** | Native JSON-schema output, low price, and a free tier, so the real cost today is $0. | A second vendor; the intake is optional, so its outage only disables AI fill-in. |
| **Resend over its REST API** | Simple transactional email; plain `fetch`, no SDK dependency. | The test sender only reaches the account owner; a verified domain is needed for launch. |
| **zod everywhere** | One schema shared by the form, the LLM validator, every API route and the engine. | None worth mentioning. |

## LLM cost bounds
Only the intake calls an LLM. Everything else is plain code.
- **Per call, worst case:** the prompt plus the maximum 1,500-character description, with 2x headroom on the token estimate, plus the 2,048-token output cap, at Gemini 3.5 Flash-Lite list price ($0.30 in / $2.50 out per 1M tokens): **about $0.006**. This is the amount reserved against the daily cap before each call.
- **Per call, typical:** about 1,200 input tokens and 200–300 output tokens: **about $0.001**.
- **Per day:** hard-capped by `LLM_DAILY_BUDGET_USD` (default $2), clamped in code to **at most $5**. Because the reservation is the worst case, $5 covers at least ~830 AI fill-ins a day, and real spend is roughly a sixth of what is reserved.
- **Per IP:** 5 calls a minute and 30 a day, so one user can't drain the budget.
- **Today:** the key is on Google's free tier, so actual spend is $0.

## Handling 10,000 reports a day
"Reports" here means calculations. What each part of the system does at that volume:

| Part | Load at 10k/day | Holds up? | What to change |
| --- | --- | --- | --- |
| **Calculation** | 10k engine runs | Yes: they happen in browsers | Nothing |
| **Landing page** | ~10k+ page views | Yes: statically prerendered, served from Vercel's CDN | Nothing |
| **AI intake** | If ~30% use it: ~3,000 calls/day | **No, as built.** Worst-case reservation lets ~830 calls fit under $5/day | Read Gemini's `usageMetadata` after each call and refund the unused part of the reservation, so the cap tracks real spend (~$0.001/call → ~4,000+ calls under $5). Past that, AI fill-in falls back to the form by design |
| **Share links and leads** | If ~10% share and ~3% leave an email: ~1,000 reports + ~300 leads/day | Yes: a few thousand small inserts a day is trivial for Postgres | Nothing |
| **Rate-limit table** | One upsert per guarded request | Yes, but `hit_rate_limit` also deletes old windows on every call | Move cleanup to a daily `pg_cron` job, and add an index on `window_start` |
| **Email** | ~300 emails/day | **No, on Resend's free tier**, which caps daily sends | Move to a paid Resend plan and a verified domain |
| **OG images** | One render per new share, when a social site first fetches it | Yes | Add long `Cache-Control` headers so crawlers and CDNs reuse renders |
| **Serverless functions** | A few thousand short invocations/day | Yes, within Vercel hobby limits; Pro if traffic grows further | — |

The two real limits at 10k/day are the LLM reservation logic and the email plan. Both are a configuration or a small code change, not a redesign.

## Cost engine

Code: [src/lib/engine/engine.ts](src/lib/engine/engine.ts). It is pure, deterministic TypeScript, and no LLM touches any number.

### Lever order

Each lever is applied to the result of the previous one. Each lever's saving is the cost before it minus the cost after it, so the savings add up exactly to the total and nothing is counted twice. A test proves this.

1. **Model switch.**
   - **What happens:** every model that meets the line's quality requirement is priced with caching and batch already applied, and the cheapest one wins. The user's current model is always a candidate, so we never recommend a pointless switch.
   - **Why it comes first:** the model decides the price of every other lever. Caching savings on a model we are telling you to leave are not real savings.
2. **Routing.**
   - **What happens:** an assumed **30%** of requests go to the cheapest model that is at least tier 2 for the task. That happens only if it beats keeping those requests on the target model, and never for "cheapest that works" lines, which are already on the cheapest model.
   - **Why 30%:** it is a deliberately conservative figure. Published router work, such as RouteLLM by Ong et al. (2024), reports routing larger shares while keeping most quality. But we can't see the user's traffic, and over-promising here hurts trust more than under-promising.
3. **Prompt caching.**
   - **What happens:** the repeated prefix is priced at cache-read rates. Each 5-minute cache window pays one write at the cache-write rate.
   - **Assumptions:** traffic is spread across the month, and 5 minutes is the shortest default TTL among the providers. Prefixes under 1,024 tokens are not cached. Caching is never applied where it would cost more, which happens at low traffic.
4. **Batch.** The share of traffic that can wait 24 hours gets the provider's batch discount. For DeepSeek, which has no batch API, that is its 50% off-peak rate.
5. **Meterline commit.** A flat 20% off the remaining bill, as the brief specifies, shown separately from the self-serve savings.

### Other assumptions
- **Current spend is list price.** We assume the user caches nothing and batches nothing today. Users who already do will see savings that are too high; the results page will say so.
- **Long-context pricing** applies to the whole request when its input passes the provider's threshold (OpenAI 272K, Gemini 3.1 Pro 200K, Claude Haiku 5.5 100K).
- **Context-window limits are not checked yet.** A 500K-token prompt could be routed to a model that cannot take it.

## AI intake and abuse protection

Code: [src/app/api/intake/route.ts](src/app/api/intake/route.ts), [src/lib/server/guards.ts](src/lib/server/guards.ts), [supabase/migrations/0001_abuse_protection.sql](supabase/migrations/0001_abuse_protection.sql).

A request to `/api/intake` passes these checks in order, cheapest first. A request that fails one never reaches the next, and never reaches the LLM.

1. **Kill switch.** If `AI_INTAKE_ENABLED` is not `true`, the endpoint returns `disabled` and the UI points to the manual form.
2. **Input length.** Descriptions must be 10 to 1,500 characters, checked by zod on the server and with `maxLength` on the textarea.
3. **Per-IP rate limit.** 5 calls a minute and 30 a day. Counters live in Postgres (`hit_rate_limit`, an atomic upsert) and are keyed by a salted SHA-256 hash of the IP; raw IPs are never stored.
4. **Hard daily spend cap.**
   - **How it's enforced:** before each call, the worst-case cost of that call is reserved atomically (`reserve_llm_budget`). The worst case is the prompt plus the max input with 2x headroom, plus the max 2,048 output tokens, at the model's list price: about $0.006. The reservation is refused if it would take today's (UTC) total over the cap.
   - **The cap:** `LLM_DAILY_BUDGET_USD` (default $2). The code clamps it to at most **$5**, so a bad env var can't break the brief's rule.
   - **Why reserve the worst case:** it over-counts real spend, which is the safe direction for a cap.
   - **At the cap:** for the rest of the UTC day the endpoint returns `budget_exhausted`, and the UI says "AI fill-in has hit its daily limit. The form below works the same way." Nothing else breaks.
5. **Timeout.** The server aborts the Gemini call after 15 seconds and the browser gives up after 20.
6. **Output validation.** JSON → zod schema → clamping and defaults ([PROMPTS.md](PROMPTS.md)). Anything invalid returns `bad_output` and the UI falls back to the manual form.

**Fail closed.** If Supabase is unreachable, the limits can't be checked, so the AI is refused (`unavailable`). The calculator itself runs entirely in the browser, so the tool keeps working with the AI off.

**Key on the free tier.** The Gemini key is on Google's free tier, so the real cost is $0. The cap is there for the moment billing is turned on.

## Lead capture

Code: [src/app/api/leads/route.ts](src/app/api/leads/route.ts), [src/lib/leads.ts](src/lib/leads.ts), [supabase/migrations/0002_leads.sql](supabase/migrations/0002_leads.sql).

One endpoint, `/api/leads`, stores three kinds of lead in the `leads` table: "Email me this report" (offered at every savings level), a Meterline quote request (shown when savings pass $1,000 a month) and a price-drop alert signup (shown when savings are under $50 a month).

- **Savings are recomputed on the server.** The browser sends its workload, never its numbers. The route validates the workload and re-runs the engine, so a stored lead can't carry made-up savings.
- **Checks, cheapest first:** zod validation (email, kind, optional company/role/spend band, 1–10 known models) → honeypot field (bots get `ok` and nothing is stored) → per-IP rate limit of 3 a minute and 10 a day (the same `hit_rate_limit` function as the intake) → insert.
- **Fail closed.** If Supabase is unreachable the form says so and nothing is lost silently.
- **Every lead gets a report and an email.** The route saves the workload as a report (see below), stores the lead with its `report_id`, then sends one email through Resend's REST API with the report link ([src/lib/email/report-email.ts](src/lib/email/report-email.ts), [src/lib/server/email.ts](src/lib/server/email.ts)). The email body holds only numbers the server computed and a URL it built, never user-typed text.
- **A failed email never loses a lead.** The lead is saved first. If Resend is down, or `RESEND_API_KEY` isn't set, the user sees the report link on screen instead, and `email_sent` records `false` (failed) or `null` (not configured).
- **Privacy.** Row-level security is on with no policies, so only the server's service key can read leads. IPs are stored only as the salted hash used for rate limiting.

## Shareable reports

Code: [src/app/api/reports/route.ts](src/app/api/reports/route.ts), [src/app/r/[id]/page.tsx](src/app/r/[id]/page.tsx), [src/lib/server/reports.ts](src/lib/server/reports.ts), [supabase/migrations/0003_reports.sql](supabase/migrations/0003_reports.sql).

- **No personal data by design.** The `reports` table holds the workload and its totals. Email and company live only in `leads`, so the public `/r/<id>` page can't show them, whatever the code does.
- **Unguessable ids.** 10 random base-62 characters (about 59 bits, via `crypto.getRandomValues` with rejection sampling), so report URLs can't be enumerated.
- **Recomputed on view.** The page re-runs the engine on the stored workload. The page, its metadata and the Open Graph image always agree. If a model is later removed from the catalogue, the report shows "not found" instead of wrong numbers.
- **Not indexed.** Report pages send `noindex`: they are shared by link, not meant to be found by search.
- **Same guards as the other endpoints.** zod validation and known models only, then a per-IP limit of 10 a minute and 60 a day, failing closed if Supabase is down.
- **Social cards.** `opengraph-image.tsx` and `twitter-image.tsx` in `src/app/r/[id]/` render a 1200×630 card with the savings figure, using `next/og`. The home page has a generic card, which unknown report ids also get. Both carry `twitter:card = summary_large_image`.

