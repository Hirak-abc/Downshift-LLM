# Downshift

**Find out what your LLM API bill should be.** Downshift is a free calculator for engineers and founders who pay for LLM APIs. Describe your workload in plain English or a short form, and it shows which cheaper models, prompt caching and batch pricing would cut your bill, by how much, and where every price comes from.

- **Live app:** https://downshift-llm-one.vercel.app
- **Demo video (2 min):** https://youtu.be/drtGA6Sfn-E

![Landing page](docs/screenshot-landing.png)
![The form after the plain-English intake, with AI guesses marked "estimated"](docs/screenshot-form.png)
![Results: today's cost, the cost after the changes, and with a Meterline commit](docs/screenshot-calculator-results.png)
![Where the savings come from, and the line-by-line breakdown](docs/screenshot-breakdown.png)
![A shared report page](docs/screenshot-results.png)

## What it does
- **Two ways in.** Fill in a form (model, task, volume, prompt sizes, how much is cached or can wait), or describe it in plain English and let AI fill in the form for you to review. Fields the AI guessed are marked "estimated".
- **Deterministic savings.** A tested TypeScript engine, not an LLM, prices your workload across 23 current models from 6 providers. It applies four levers in a fixed order (switch model → route easy requests → prompt caching → batch) so no dollar is counted twice.
- **Shows its working.** Headline savings, a lever chart, a step-by-step table per workload line, and the top 3 alternatives with quality tier, trade-off and a link to the provider's official pricing page.
- **Honest at both ends.** Above $1,000/month in savings, a Meterline committed-capacity quote form. Below $50/month, "you're already running efficiently" and a price-drop alert instead of a sales pitch.
- **Share and email.** Public report links at `/r/<id>` that never contain your email or company, with a social card showing the savings figure, and "Email me this report" at every savings level.
- **Protected.** Per-IP rate limits, a hard daily LLM spend cap of at most $5, a honeypot on forms, and every guard fails closed.

## Quick start

Requires Node 22+.

```bash
npm install
cp .env.example .env.local   # fill in the keys (see below)
npm run dev                  # http://localhost:3000
npm run check                # lint + type-check + 84 tests
```

The calculator works with no keys at all. The keys turn on AI fill-in, sharing, lead capture and email.

### Database
Create a Supabase project, then run the migrations in order in **SQL Editor → New query**:
1. [`0001_abuse_protection.sql`](supabase/migrations/0001_abuse_protection.sql): rate limits and the LLM budget
2. [`0002_leads.sql`](supabase/migrations/0002_leads.sql): leads
3. [`0003_reports.sql`](supabase/migrations/0003_reports.sql): shareable reports
4. [`0004_report_leads.sql`](supabase/migrations/0004_report_leads.sql): the "email me this report" lead kind

### Environment variables
| Variable | Needed for | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Share links, emails, social cards | Your deployed URL, e.g. `https://downshift.vercel.app`. Defaults to `http://localhost:3000` |
| `LLM_API_KEY` | AI fill-in | Gemini key from Google AI Studio |
| `LLM_MODEL` | AI fill-in (optional) | Defaults to `gemini-3.5-flash-lite` |
| `AI_INTAKE_ENABLED` | AI fill-in | `true` to enable; anything else turns it off |
| `LLM_DAILY_BUDGET_USD` | AI fill-in | Daily spend cap; clamped in code to at most $5 |
| `SUPABASE_URL` | Sharing, leads, rate limits | From Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Sharing, leads, rate limits | Server-only secret; never expose it to the browser |
| `RESEND_API_KEY` | Email | Leave empty to skip email; leads are still saved |
| `EMAIL_FROM` | Email | `onboarding@resend.dev` only delivers to your own Resend email; verify a domain for real users |

## Deploy to Vercel
1. Push the repo to GitHub.
2. In Vercel: **Add New → Project → Import** the repo. The Next.js preset needs no changes.
3. Under **Environment Variables**, add every variable from the table above. Set `NEXT_PUBLIC_SITE_URL` to the Vercel URL. If you don't know it yet, deploy once, copy the URL, set it, then redeploy, because it's read at build time.
4. Click **Deploy**. Then check: the landing page loads, a calculation works, "Copy share link" opens a report, and "Email me this report" arrives.

## Decisions
Five trade-offs that shaped the product:

1. **No LLM touches a number.** The AI only turns a description into form fields, which the user reviews. All savings come from a deterministic, unit-tested engine. An LLM would be faster to build and easier to demo, but it can't be audited, and a cost tool that might invent a number is worse than none.
2. **Levers applied in a fixed order, each on what the last one left.** Model switch first (it sets the price of everything else), then routing, caching, batch, and Meterline's commit last. Independent estimates per lever would look bigger, but they double-count: caching savings on a model we're telling you to leave aren't real. A test proves the levers add up exactly.
3. **Conservative by default.** Routing assumes only 30% of requests can go to a smaller model, caching is never applied where it would cost more, and the page says plainly that we assume you pay list price today. Under-promising costs us a few impressive screenshots; over-promising would cost trust the first time someone checks.
4. **Fail closed, and reserve the worst case.** If the database can't confirm a request is within limits, the AI refuses rather than risk the budget, and each call reserves its maximum possible cost before running. This over-counts spend and limits AI calls per day, but makes the $5 cap a guarantee instead of an estimate. The calculator itself still works with every service down.
5. **Privacy by schema, not by filtering.** Shareable reports live in a table with no email or company columns, ids are unguessable, and pages are `noindex`. Reports store the workload and recompute on view rather than snapshotting results, so the page and its social card always agree; the cost is that numbers move if the catalogue changes.

## Docs
| File | What's in it |
| --- | --- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | System diagram, data flow, stack, LLM cost bounds, the 10k-reports-a-day plan, engine and guard details |
| [PRICING_SOURCES.md](PRICING_SOURCES.md) | Every price and the official page it came from |
| [MODEL_TIERS.md](MODEL_TIERS.md) | How each model's quality tier was set, with sources |
| [PROMPTS.md](PROMPTS.md) | The intake prompt, verbatim, and how its output is validated |
| [TESTS.md](TESTS.md) | What each of the 84 tests proves, plus manual checks |
| [LANDING_COPY.md](LANDING_COPY.md) | Landing page copy and the reasoning behind it |
| [GTM.md](GTM.md) · [UNIT_ECONOMICS.md](UNIT_ECONOMICS.md) · [METRICS.md](METRICS.md) | Go-to-market, unit economics, metrics |
| [CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md) | Notes from real user conversations |
| [BUILD_LOG.md](BUILD_LOG.md) · [RETRO.md](RETRO.md) | Daily build log and end-of-week retro |

## License
See [LICENSE](LICENSE).
