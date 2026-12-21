# Tests

Run everything: `npm run test` (Vitest). CI runs lint, type-check and tests on every push to `main`.

| File | Covers |
| --- | --- |
| `src/lib/domain.test.ts` | Workload line schema accepts valid input and rejects out-of-range shares, negative volumes and unknown task types |

_More to come: cost engine (Milestone 2) and LLM output validation (Milestone 3)._
