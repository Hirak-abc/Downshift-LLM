# tasks.md — LLM Cost Optimizer (Meterline Round 1)

Product name: **Downshift**. Repo: github.com/Hirak-abc/Downshift-LLM

**Assumed window:** brief received 2026-12-21 → deadline 2026-12-27, 11:59 PM IST.
Rule from the brief: commits on **at least 5 distinct calendar days**. Push each milestone on a different day, and write that day's `BUILD_LOG.md` entry yourself.

Legend: `[ ]` todo · `[x]` done · 🙋 = needs something from you

---

## Milestone 1 — Foundations (scaffold, tooling, CI, doc skeletons)
- [x] Next.js (App Router) + TypeScript (strict) + Tailwind project
- [x] ESLint, type-check, Vitest set up with `lint`, `typecheck`, `test` scripts
- [x] `.github/workflows/ci.yml`: lint + type-check + test on every push to `main`
- [x] Core domain types (providers, models, task types, quality requirement, workload line)
- [x] `.env.example` listing every environment variable (no secrets in the repo)
- [x] All required root Markdown files created as skeletons
- [x] Placeholder landing page that builds
- [x] 🙋 Create a public GitHub repo, `git init`, commit, push, and check that CI is green

## Milestone 2 — Pricing data + deterministic cost engine
- [x] Model catalogue: 6 providers (OpenAI, Anthropic, Google, Mistral, DeepSeek, Together AI open-weight), 30 models incl. legacy; DeepSeek only offers 2
- [x] Prices checked against official pricing pages this week (input, output, cache write/read, batch)
- [x] Quality tiers per task type, with a public source for each placement
- [x] Engine: current cost → downgrade → routing → caching → batch → Meterline 20% commit, applied in that order with no double counting
- [x] Top-3 alternative options per line, plus a one-sentence reason
- [x] 23 unit tests (15 engine), including one that proves levers are not double-counted
- [x] `PRICING_SOURCES.md`, `MODEL_TIERS.md` filled in
- [x] 🙋 Spot-check a few prices yourself (reviewers spot-check them)

## Milestone 3 — Workload form + AI plain-English intake
- [x] Multi-line workload form with all required fields; state saved in localStorage
- [x] `/api/intake` server route: LLM → JSON → zod schema validation
- [x] Review step: extracted fields are editable, inferred values are marked
- [x] Fallback to the manual form on timeout, error or invalid JSON; works with AI disabled
- [x] Abuse protection: per-IP rate limit, max input length, hard daily spend cap (≤ $5/day)
- [x] 17 tests on LLM output validation and the endpoint (40 total)
- [x] `PROMPTS.md` filled in
- [x] 🙋 LLM API key, and Supabase project (URL + service key)
- [x] 🙋 Run `supabase/migrations/0001_abuse_protection.sql` in the Supabase SQL Editor

## Milestone 4 — Results, lead capture, sharing
- [x] Results page: headline numbers, per-line breakdown, top-3 comparison, lever chart, source link on every model
- [x] 8 tests on the results view and pricing-source links (48 total)
- [x] Above $1,000/month savings → prominent Meterline CTA; below $50/month → honest "you're efficient" + price-drop alert signup
- [x] `/api/leads` endpoint + `leads` table: server recomputes savings, per-IP rate limit, honeypot, fails closed; 11 tests (59 total)
- [x] Lead form (email + optional company, role, spend band) saved in Supabase, rate-limited; "Email me this report" offered at every savings level
- [x] 🙋 Run `supabase/migrations/0002_leads.sql` in the Supabase SQL Editor (after 0001)
- [x] Transactional email via Resend with the report link (every lead saves a report; if sending fails the lead is kept and the link is shown on screen)
- [x] Public report URL `/r/[id]` with email and company stripped: `reports` table never holds them; unguessable 10-char ids; "Copy share link" button; noindex; 16 tests (75 total)
- [x] 🙋 Run `supabase/migrations/0003_reports.sql` in the Supabase SQL Editor (after 0002)
- [x] Dynamic Open Graph image showing the savings figure, plus Twitter/X card tags (generic card for the home page and unknown reports); 9 tests (84 total)
- [x] 🙋 Run `supabase/migrations/0004_report_leads.sql` in the Supabase SQL Editor (after 0003)
- [x] 🙋 Resend API key (and a verified sender domain, or Resend's test sender)

## Milestone 5 — Polish, deploy, write-ups
- [x] Landing page from `LANDING_COPY.md`; accessibility pass; Lighthouse mobile ≥ 85/90/90 (measured on the production build: 93 / 100 / 100 / 100 for performance, accessibility, best practices, SEO)
- [x] Deploy to Vercel with env vars set (live at https://downshift-llm-one.vercel.app; share links, social cards, AI intake and email checked on the live site)
- [x] `README.md`, `ARCHITECTURE.md` (Mermaid diagram), `TESTS.md`
- [x] Drafts of `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, `LANDING_COPY.md`
- [x] 🙋 Vercel deploy (connect the GitHub repo)
- [x] Screenshots in `docs/` (taken from the live site)
- [x] 🙋 Demo video link (https://youtu.be/drtGA6Sfn-E)
- [ ] 🙋 **3 real customer conversations** → `CUSTOMER_CONVERSATIONS.md` (must be real people; I can't write these)
- [ ] 🙋 `BUILD_LOG.md` (your real hours each day) and `RETRO.md` (your own answers; I can give you facts to draw on)
- [ ] 🙋 Submit the Google Form
