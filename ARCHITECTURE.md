# Architecture

_The system diagram, data flow, stack choice, LLM cost bounds and the 10k-reports-a-day plan arrive in Milestone 5. The cost engine is described below._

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
