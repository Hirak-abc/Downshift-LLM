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

## Day 3 — 2026-12-23

**Hours worked:** 4
**Shipped today:** Most of Milestone 4. A full results page: headline savings, a lever chart in the order the engine applies them, a line-by-line breakdown with step-by-step costs, and the top 3 alternatives per line, each linked to the provider's official pricing page. Above $1,000/month in savings, a Meterline quote form; below $50, an honest "you're already running efficiently" note with a price-drop alert signup. Both go through a new `/api/leads` endpoint that recomputes the savings on the server, rate-limits per IP, catches bots with a honeypot and fails closed. Shareable report links at `/r/[id]`: the `reports` table has no email or company columns, ids are unguessable, and pages are `noindex`. 35 new tests (75 total).
**Learned:** why one savings step can show as an added cost, and why the chart shows it instead of hiding it. Also: never trust savings numbers sent from the browser, and keep email and company out of the reports table entirely.
**Stuck on:** the Vitest "failed to find the runner" error, caused by g: versus G:. Also: migration 0001 was already applied while tasks.md still listed it as todo, and the Supabase key can't create tables, so migrations have to be run by hand.
**Tomorrow:** run migrations 0002–0004, add the Resend key and test the email, commit to finish Milestone 4, start Milestone 5, line up the customer conversations.

## Day 4 — 2026-12-24

**Hours worked:** 4
**Shipped today:** Finished Milestone 4. "Email me this report" at every savings level; every lead (report, Meterline quote, price alert) now saves a report and emails its link through Resend, and if the email fails the lead is still saved and the link is shown on screen. Dynamic Open Graph and Twitter/X images showing the savings figure for shared reports, plus a generic card for the home page. Migration 0004 for the new lead kind and `email_sent`. 9 new tests (84 total). Opened and merged PR #2 with all of Milestone 4.
**Learned:** Resend's test sender only delivers to the email on your own Resend account, so a real domain is needed before launch. A failed email shouldn't lose a lead, so the lead is saved first and the email is sent after. Merging with "Squash and merge" would have collapsed the commits into one dated the merge day, so I used a merge commit to keep each day's commits.
**Stuck on:** Email links and preview images use `NEXT_PUBLIC_SITE_URL`, which is still `localhost`, so they only work for others once it's set in Vercel.
**Tomorrow:** Milestone 5: landing page, accessibility and Lighthouse pass, Vercel deploy. Share the screener form and book the three customer conversations.

## Day 5 — 2026-12-25

**Hours worked:** 2
**Shipped today:** Milestone 5. A real landing page (hero with an example report priced live by the engine, how it works, the four levers, real customer quotes, FAQ) and a full UI redesign: new palette, Literata headings, cleaner calculator and results, with shared report pages, social cards and emails matching. Lighthouse on mobile (production build): 94 performance, 100 accessibility, 100 best practices, 100 SEO, after fixing two grey labels that failed contrast. Wrote README, ARCHITECTURE, TESTS, GTM, UNIT*ECONOMICS, METRICS and LANDING_COPY. Deployed to Vercel at https://downshift-llm-one.vercel.app and checked the intake, share links, social cards and email on the live site. Ran the screener and three customer phone conversations. Merged PRs #3 and #4.
**Learned:** Passing lint, tests and accessibility checks doesn't mean a page looks good; my first UI passed everything and still looked like a template, so I had it redesigned. `NEXT_PUBLIC*`variables are baked in at build time, so after setting the site URL in Vercel I had to redeploy; before that, preview images pointed to localhost. Vercel keeps quotes as part of a value, unlike`.env.local`. From the conversations: all three people's biggest cost was image or video generation, which Downshift doesn't price, so I added that to the FAQ. I tested it on my own startup, Eddy, which makes flyers, and hit the same wall.
**Stuck on:** The customer conversations came late in the week, and all three spend under $100 a month, so the Meterline offer is untested with real buyers. My Resend API key showed in a screenshot, so it needs replacing.
**Tomorrow:** Confirm the details in CUSTOMER_CONVERSATIONS.md, finish RETRO.md, record the demo video, replace the Resend key, final commit, and submit the form.

## Day 6 — 2026-12-26

**Hours worked:** 2
**Shipped today:** Merged PR #5 (screenshots, customer conversations, Day 5 build log). Recorded a 2-minute narrated demo on the live site, covering the plain-English intake, reviewing the estimated values, results, the email, the Meterline quote, the savings chart, sharing and the FAQ, and published it at https://youtu.be/drtGA6Sfn-E. Added three more README screenshots taken from that recording, and kept the video file out of git. Drafted RETRO.md.
**Learned:** Recording the live site showed how much a flaky connection can break things. Twice a script file failed to download, so the page never became interactive and the AI fill-in looked "unavailable". The recording now checks the page is interactive before it starts and stops if the AI step fails. Changing one estimated value (the support bot's quality to "must stay frontier") turned an unrealistic 99% saving into a believable 88%, which is a good argument for making users review the AI's guesses.
**Stuck on:** Nothing blocking. The video uses a computer-generated voice, which I disclosed on YouTube.
**Tomorrow:** Final read-through of RETRO.md and every doc, check that CI is green on main, and submit the Google Form before the deadline.
