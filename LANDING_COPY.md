# Landing copy

The copy on the live landing page ([src/components/landing/Landing.tsx](src/components/landing/Landing.tsx)). Model and provider counts, the routing share, the commit discount and the price-check date are read from the code, so the page can't drift from the engine.

## Hero
- **Headline:** You're probably overpaying for LLM tokens.
- **Subheadline:** Describe your workload in plain English or a short form. Downshift shows which cheaper models, prompt caching and batch pricing would cut your API bill, and by how much.
- **Primary CTA:** Calculate my savings (scrolls to the calculator)
- **Secondary CTA:** How it works →
- **At a glance:** 6 providers · 23 current models · Every price sourced · Free, no login
- **Hero picture:** a real example report, priced live by the engine and marked "Example": a customer-support bot on Claude Opus 5.5, 150k requests a month, "must stay frontier". It shows the monthly saving, today's cost struck through, the four lever bars, and the recommendation.

## Calculator
- **Heading:** Calculate your savings
- **Intro:** Describe it in plain English, or fill in the form. It takes about two minutes, and nothing is sent anywhere until you choose to share it.
- **AI box:** "Describe it in plain English" (tagged "Fastest"), then "or fill in the form yourself".

**Why this headline:** it names the reader's suspicion rather than the product. Everyone we spoke to had been surprised by an AI bill, so "probably overpaying" matches what they already feel, and the subheadline says how we prove it.

## How it works
1. **Describe your workload.** Type it in plain English ("a support bot on GPT, about 50k chats a month") or fill in the form: model, task, volume and prompt sizes.
2. **We price every option.** Plain code, no AI, checks all 23 current models and prices every one that meets your quality bar, with caching and batch applied.
3. **Get a plan you can act on.** See which model to switch to, what caching and batch save, and a source link for every price. Share it or email it to yourself.

## Four ways your bill comes down
Applied in this order, each on what the one before it left, so no dollar of savings is counted twice. Each lever shows its saving on the hero example as a bar.
1. **Switch model.** The cheapest current model that meets the quality you need for the task, judged on public benchmarks.
2. **Route easy requests.** Send an assumed 30% of simple requests to a smaller model that is still good enough. Deliberately conservative.
3. **Prompt caching.** Repeated prompt prefixes billed at cache-read rates, often 90% cheaper. Never applied where it would cost more.
4. **Batch pricing.** Traffic that can wait up to 24 hours gets the provider's batch or off-peak discount, typically 50% off.

## Social proof
**Not mocked.** These are real quotes from the December 2026 user conversations ([CUSTOMER_CONVERSATIONS.md](CUSTOMER_CONVERSATIONS.md)), shared with permission and anonymised to initials, as participants agreed.

> "It's like using many small vehicles instead of one taxi to reach from one place to another, thus saving cost drastically."
> S., software engineer at a seed-stage startup

> "Downshift provides a proper description of all AI models' uses."
> B.M., solo developer

## FAQ
- **How accurate are the savings?** The maths uses each provider's official list prices, checked on December 21, 2026. Two assumptions matter: we assume you pay list price today with no caching or batching, and that 30% of requests could be routed to a smaller model. If you already cache or batch, your real savings are smaller. The results page shows every step, so you can check the working.
- **Does an AI decide the numbers?** No. AI is only used to turn a plain-English description into form fields, which you review before calculating. Every number comes from plain, tested code.
- **Does it cover image or video generation?** Not yet. Downshift prices text models billed per token. Image and video generation are priced differently (per image, per second) and aren't included.
- **What happens to my data?** Your workload is saved in your browser. It reaches our servers only if you use AI fill-in (your description is sent to Google's Gemini to extract the fields and isn't stored), share a report, or ask us to email it. Shared reports never include your email or company. We don't sell data or send newsletters.
- **What is Meterline?** Meterline sells committed LLM capacity. We model it as a flat 20% off your optimised bill, shown separately from the changes you can make yourself. It's optional: every self-serve saving works without it.
- **Where do the prices come from?** Each provider's official pricing page, listed model by model in PRICING_SOURCES.md. Every model on the results page links to its source.

**Why the image/video question is there:** all three people we spoke to said their biggest cost surprise was image or video generation, which Downshift doesn't price. Saying so up front is more honest than letting them find out after filling in the form.

## Footer
- **Line:** See what your bill should be.
- **CTA:** Calculate my savings
- **Links:** Pricing sources · Quality tiers · Source code · "Prices checked" date

## Results-page copy by savings band
- **Over $1,000/month:** "At this spend, committed capacity pays for itself." + "Get my Meterline quote →"
- **Under $50/month:** "You're already running efficiently." + "Want to know when a model that fits this workload gets cheaper?" (price-drop alert signup)
- **Every band:** "Copy share link" and "Email me this report"
