# Customer conversations

Three phone conversations with developers who pay for LLM APIs, held in December 2026. Before each call, the participant filled in a short screener. During the call I took notes in a private form. All three agreed to be quoted anonymously, so they appear here by initials only. Quotes are their exact words. Everything else is summarised from my notes.

## Conversation 1: B.M.
- **Who:** B.M., solo developer, working on a side project and a startup
- **Date:** 25 December 2026, by phone
- **Approx. monthly LLM spend:** under $100 (Anthropic, and open-weight models through Together AI or Groq)
- **Uses LLMs for:** code generation, AI agents and multi-step workflows
- **Quote:**
  - "Downshift provides a proper description of all Ai's models uses."

B.M. picks a model by trying each one on the task and keeping whichever gives the best result. The last time the bill surprised them was **image generation** for their startup: every flyer costs more than 20 rupees, which pushes them over budget. They have already tried cheaper models, prompt caching, batch pricing and shorter prompts. What stops them from switching models is worry about quality, and being tied to their existing setup.

After seeing a Downshift report for their workload, the most useful part for them was the description of what each model is suited for. They said they trust the estimates, because when they had tested models one by one for a similar task, their results matched Downshift's. They would consider a committed-capacity deal, but only after seeing results first. They rated Downshift 4 out of 5.

- **Most surprising thing:** what they valued most was the description of each model's strengths, more than the savings figure.
- **What it changed in the product:** nothing directly. See the summary at the end for what the three calls changed together.

## Conversation 2: P.
- **Who:** P., software engineer at a pre-seed / seed startup
- **Date:** 25 December 2026, by phone
- **Approx. monthly LLM spend:** under $100 (OpenAI, Anthropic, and open-weight models through Together AI or Groq)
- **Uses LLMs for:** chatbots and customer support, classification and data extraction, summarisation, code generation, agents
- **Quote:**
  - "Good Idea."

P. doesn't choose the models; that is already decided at their startup, and they go with it. The cost that stood out was **flyer generation**, which is far higher than expected. They have tried every lever Downshift covers: cheaper models, caching, batch pricing, routing between models, and shorter prompts. They hesitate to switch because of quality, the effort of migrating, and being tied to their existing setup.

They found the report useful because it clearly said which model suits their task better. They trust the estimates, and said a tool like this makes it easier for small startups to see where they can cut costs and still get good results. They would consider a committed-capacity deal. They rated Downshift 5 out of 5.

- **Most surprising thing:** they had already tried every lever and still found image costs too high. Text tokens weren't their main problem.
- **What it changed in the product:** see the summary.

## Conversation 3: S.
- **Who:** S., software engineer at a pre-seed / seed startup
- **Date:** _to confirm: the notes form says 15/12/2026_, by phone
- **Approx. monthly LLM spend:** under $100 (Anthropic, and open-weight models through Together AI or Groq)
- **Uses LLMs for:** chatbots and customer support, code generation
- **Quote:**
  - "Its like using many small vehicles instead of one taxi to reach from one place to another thus saving cost drastically."

S. decides which model to use by asking an LLM which one is best for the task. The cost that surprised them was **video generation**. Like P., they have tried cheaper models, caching, batch pricing, routing and shorter prompts. Their reasons for not switching were the longest list of the three: quality, migration effort, vendor lock-in, and reliability or latency.

They found the report useful because it made it easier to decide which model is better, and they trust the estimates because the explanation is very clear. They would consider a committed-capacity deal. They rated Downshift 5 out of 5.

- **Most surprising thing:** their cost had gone over budget, and their analogy for routing (many small vehicles instead of one taxi) explained the idea better than my own copy did.
- **What it changed in the product:** see the summary.

## What the three conversations changed
- **Image and video costs.** For all three, the biggest cost pain was image or video generation, not text tokens. Downshift only prices text models billed per token. I added a FAQ entry that says this plainly, and per-image and per-second pricing is the clearest next feature.
- **Model descriptions.** Two of the three valued the per-model explanation (what each model is good for and why it was picked) more than the dollar figure. That supports keeping the quality tier, the trade-off line and the source link next to every recommendation.
- **Trust comes from matching their own tests.** B.M. trusted the numbers because they matched their own testing. It confirms that linking every price to its source, and keeping the engine deterministic and tested, is worth doing.
- **Limits of this sample.** All three spend under $100 a month, so none of them would see the Meterline offer, which needs more than $1,000 a month in savings. The committed-capacity answers ("yes") are untested intent from small spenders.
