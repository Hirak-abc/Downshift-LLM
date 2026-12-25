# Unit economics

Downshift is free. It earns its keep by producing qualified leads for Meterline's committed capacity. So the two questions are: what does a report cost to serve, and what is a lead worth?

## Cost to serve
Measured from how the system is built ([ARCHITECTURE.md](ARCHITECTURE.md)); infrastructure prices are each vendor's list price at the time of writing, to be checked before relying on them.

| Step | Cost per use | Why |
| --- | --- | --- |
| Landing page view | ~$0 | Statically prerendered, served from Vercel's CDN |
| Calculation | **$0** | The engine runs in the user's browser |
| AI fill-in (optional) | **~$0.001 typical, $0.006 worst case** | ~1,200 input and ~250 output tokens on Gemini 3.5 Flash-Lite ($0.30 / $2.50 per 1M). Free tier today, so $0 |
| Share link | ~$0 | One small Postgres insert |
| Lead + email | ~$0 marginal | One report and one lead insert, one transactional email |

**Fixed costs.** $0 today: Vercel hobby, Supabase free, Resend free and Gemini free tiers. At real traffic, assume paid plans for hosting, database and email of roughly **$65 a month** together.

**At 10,000 reports a day (~300k a month)**, assuming 30% use AI fill-in:
- AI: 90k calls × ~$0.001 ≈ $90 a month, and never more than $150 a month, because the daily cap is $5.
- Fixed: ~$65 a month.
- **Total: about $155–215 a month, or under $0.001 per report.**

The LLM is the only cost that grows with usage, and it is capped by design.

## What a lead is worth
Meterline's real margins aren't public, so the numbers below are **assumptions**, chosen to show the shape of the model. They are not forecasts.

| Assumption | Value | Basis |
| --- | --- | --- |
| Reports in the over-$1k-savings band | 5% | A guess. Our three conversations were all far below it; this is the first number to measure |
| Of those, quote requests | 2% | Typical for a free-tool lead form with a clear offer |
| Quote → closed customer | 5% | Conservative for an inbound lead with a known saving |
| Committed spend per customer | $10k / month | The low end of the band where savings pass $1k a month |
| Meterline gross margin on capacity | 10% | Placeholder |

At 300k reports a month: 15,000 high-band reports → **300 quote requests** → **15 new customers** → 15 × $10k × 10% = **$15k a month in new gross profit**, against about $215 a month in costs.
- **Cost per lead:** ~$215 / 300 ≈ **$0.72**
- **Cost per customer:** ~$215 / 15 ≈ **$14**

## Sensitivity
- **Break-even is one customer.** A single closed customer covers several months of costs, so the model holds even if every conversion rate is 10× worse.
- **The number that matters is the high-band share.** If almost no one who finds the tool spends enough to save $1k a month, as in our first three conversations, Meterline gets few leads however cheap the reports are. That is a distribution problem, not a cost problem, and it is why [GTM.md](GTM.md) puts direct outreach to bigger spenders in the plan.
- **Costs can't run away.** The LLM cap is clamped to $5 a day in code, and every other cost is close to flat.

## What we'd measure first
1. The share of reports in each savings band.
2. The quote-request rate in the high band.
3. Real Gemini cost per call (from `usageMetadata`) against the $0.001 estimate.
