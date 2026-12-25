# Metrics

## North star
**Qualified quote requests per week**: Meterline quote requests from reports showing over $1,000 a month in savings.

It joins the user's win (a large, credible saving) with the business's (a lead worth talking to), and traffic alone can't inflate it.

## Funnel
| Step | Metric | Why it matters |
| --- | --- | --- |
| Visit → start | % of visitors who edit a field or type a description | Is the landing page clear enough to try? |
| Start → calculate | % who click "Calculate my savings" | Is the form too much work? |
| Calculate → act | % who share, email or request a quote | Did the result feel worth acting on? |
| Band mix | % of reports in the low, normal and high savings bands | Are we reaching people who can save meaningfully? |
| High band → quote | % of high-band reports that request a quote | Does the Meterline offer land? |

## Quality and trust
- **AI fill-in success rate:** `ok` responses against `bad_output`, `timeout` and `no_workload`. A falling rate means the prompt or the model needs work.
- **Estimated fields changed:** how often users edit fields the AI guessed. High rates mean the guesses are poor.
- **Source-link clicks:** how often users open a pricing link. A sign people check our numbers, which is what we want.
- **Email delivery:** the share of leads with `email_sent = true`.
- **Shared-report views:** visits to `/r/<id>` per report created, which shows whether sharing spreads.

## Guardrails
- **LLM spend per day** (`llm_spend` table): must stay under the cap; days that hit it mean AI fill-in fell back to the form.
- **Rate-limit refusals per day:** a spike means abuse or a limit set too tight.
- **Intake latency (p95)** and API error rates: the AI should never make the page feel slow.
- **Price freshness:** days since `PRICES_CHECKED_ON`; over 30 means a price check is due.

## What's measured today, and what's missing
**Already recorded:** reports and leads with their current spend and savings (`reports`, `leads`), from which the band follows, plus lead kind, email delivery (`email_sent`), daily LLM spend and calls (`llm_spend`), and rate-limit counters. The band mix, quote requests and email delivery can be read from the database now.

**Not yet recorded:** the top of the funnel (visits, starts, calculations) and source-link clicks, because calculations happen in the browser and send nothing. The next step is privacy-friendly, cookie-free event counting, such as Vercel Analytics custom events: `calculate`, `share`, `email`, `quote_open`, `source_click`. No third-party trackers and no personal data in events.

## First targets (assumptions to test, not forecasts)
- 40% of visitors who start go on to calculate.
- 15% of calculations lead to a share or an email.
- 2% of high-band reports request a quote.
- AI fill-in succeeds on at least 90% of real descriptions.
