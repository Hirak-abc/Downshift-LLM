/**
 * Landing-page sections around the calculator. Server components: no JS shipped.
 * Copy is mirrored in LANDING_COPY.md; keep the two in step.
 */
import Link from "next/link";
import { PROVIDERS, type WorkloadLine } from "@/lib/domain";
import { ASSUMPTIONS, evaluateWorkload } from "@/lib/engine/engine";
import { formatUsd } from "@/lib/format";
import { MODELS } from "@/lib/pricing/catalog";
import { PRICES_CHECKED_ON } from "@/lib/pricing/sources";
import { leverRows } from "@/lib/report-view";

const REPO = "https://github.com/Hirak-abc/Downshift-LLM";
const currentModels = MODELS.filter((m) => !m.legacy).length;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const container = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";

const checkedOn = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(
  new Date(`${PRICES_CHECKED_ON}T00:00:00Z`),
);

/** A real workload priced by the real engine: the hero's picture and the levers' example. */
const EXAMPLE_LINE: WorkloadLine = {
  id: "example",
  label: "Customer-support bot",
  modelId: "claude-opus-5-5",
  requestsPerMonth: 150_000,
  inputTokens: 3500,
  outputTokens: 400,
  taskType: "chat",
  quality: "frontier",
  cachedPrefixShare: 0.6,
  batchableShare: 0.1,
};
const example = evaluateWorkload([EXAMPLE_LINE]);
const exampleLine = example.lines[0];
const exampleLevers = leverRows(example).filter((r) => !r.optional);
const exampleMax = Math.max(...exampleLevers.map((r) => r.value));

function Mark({ className = "" }: { className?: string }) {
  // A bill stepping down: the wordmark's symbol.
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect width="24" height="24" rx="6" fill="currentColor" />
      <path d="M6 7h4v4h4v4h4" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SiteHeader() {
  const links = [
    ["/#how-it-works", "How it works"],
    ["/#faq", "FAQ"],
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/95 text-white backdrop-blur">
      <nav aria-label="Main" className={`${container} flex h-16 items-center justify-between gap-4`}>
        <Link href="/" className="flex items-center gap-2.5 rounded-md">
          <Mark className="h-7 w-7 text-accent" />
          <span className="font-display text-xl font-semibold tracking-tight">Downshift</span>
        </Link>
        <ul className="flex items-center gap-1 text-sm sm:gap-2">
          {links.map(([href, text]) => (
            <li key={href} className="hidden sm:block">
              <Link href={href} className="rounded-md px-3 py-2 text-white/75 hover:text-white">
                {text}
              </Link>
            </li>
          ))}
          <li>
            <Link
              href="/#calculator"
              className="ml-2 inline-flex h-10 items-center rounded-lg bg-white px-4 font-semibold text-ink hover:bg-white/90"
            >
              Calculate savings
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}

export function Hero() {
  const facts = [`${PROVIDERS.length} providers`, `${currentModels} current models`, "Every price sourced", "Free, no login"];
  return (
    <section id="top" aria-labelledby="hero-heading" className="bg-ink text-white">
      <div className={`${container} grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-16 lg:py-24`}>
        <div>
          <h1 id="hero-heading" className="font-display text-[2.5rem] leading-[1.05] font-semibold tracking-tight text-balance sm:text-5xl lg:text-[3.5rem]">
            You&apos;re probably overpaying for LLM tokens.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">
            Describe your workload in plain English or a short form. Downshift shows which cheaper models, prompt
            caching and batch pricing would cut your API bill, and by how much.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a
              href="#calculator"
              className="inline-flex h-12 items-center rounded-lg bg-white px-6 text-base font-semibold text-ink hover:bg-white/90"
            >
              Calculate my savings
            </a>
            <a
              href="#how-it-works"
              className="inline-flex h-12 items-center rounded-lg px-4 text-base font-semibold text-white/85 hover:text-white"
            >
              How it works →
            </a>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/65" aria-label="At a glance">
            {facts.map((f) => (
              <li key={f} className="flex items-center gap-2">
                <svg viewBox="0 0 16 16" aria-hidden="true" className="h-4 w-4 text-accent-line">
                  <path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                {f}
              </li>
            ))}
          </ul>
        </div>
        <ExampleReport />
      </div>
    </section>
  );
}

/** The hero's picture: a real report for a sample workload, priced by the same engine users get. */
function ExampleReport() {
  const { totals } = example;
  return (
    <figure
      aria-label="Example report for a sample workload"
      className="rounded-2xl bg-white p-6 text-ink shadow-[0_40px_80px_-30px_rgba(0,0,0,0.6)] ring-1 ring-black/5 sm:p-7"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold">{EXAMPLE_LINE.label}</p>
          <p className="mt-0.5 text-sm text-neutral-500">
            {exampleLine.current.name} · {(EXAMPLE_LINE.requestsPerMonth / 1000).toFixed(0)}k requests/mo · must stay frontier
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent-strong">Example</span>
      </div>

      <p className="mt-6 text-sm text-neutral-500">You could save</p>
      <p className="font-display text-5xl font-semibold tracking-tight text-accent sm:text-6xl">
        {formatUsd(totals.monthlySavings)}
        <span className="ml-1 font-sans text-lg font-medium text-neutral-500">/mo</span>
      </p>
      <p className="mt-2 text-sm text-neutral-600">
        <span className="text-signal line-through decoration-signal/60">{formatUsd(totals.currentMonthly)}</span>
        <span aria-hidden="true"> → </span>
        <span className="sr-only"> down to </span>
        <span className="font-semibold text-ink">{formatUsd(totals.optimisedMonthly)}</span> a month
      </p>

      <ul className="mt-6 space-y-2.5 border-t border-neutral-100 pt-5">
        {exampleLevers.map((r) => (
          <li key={r.key} className="grid grid-cols-[8.5rem_minmax(0,1fr)_4.5rem] items-center gap-3 text-sm">
            <span className="text-neutral-600">{r.label}</span>
            <span className="h-2 rounded-full bg-neutral-100">
              <span className="block h-2 rounded-full bg-accent" style={{ width: `${Math.max((r.value / exampleMax) * 100, 2)}%` }} />
            </span>
            <span className="text-right font-medium tabular-nums">{formatUsd(r.value)}</span>
          </li>
        ))}
      </ul>

      <figcaption className="mt-5 rounded-lg bg-paper px-3 py-2.5 text-sm text-neutral-700">
        Switch to <span className="font-semibold text-ink">{exampleLine.target.name}</span>
        {exampleLine.router && (
          <>
            , route {pct(ASSUMPTIONS.routingEasyShare)} to <span className="font-semibold text-ink">{exampleLine.router.name}</span>
          </>
        )}
        , cache the system prompt and batch what can wait.
      </figcaption>
    </figure>
  );
}

export function CalculatorBand({ children }: { children: React.ReactNode }) {
  return (
    <section id="calculator" aria-labelledby="calculator-heading" className="scroll-mt-16 bg-paper">
      <div className={`${container} py-16 sm:py-20`}>
        <div className="mb-10 max-w-2xl">
          <h2 id="calculator-heading" className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Calculate your savings
          </h2>
          <p className="mt-3 text-lg text-neutral-600">
            Describe it in plain English, or fill in the form. It takes about two minutes, and nothing is sent anywhere
            until you choose to share it.
          </p>
        </div>
        {children}
      </div>
    </section>
  );
}

export function HowItWorks() {
  const steps = [
    {
      title: "Describe your workload",
      body: "Type it in plain English (\"a support bot on GPT, about 50k chats a month\") or fill in the form: model, task, volume and prompt sizes.",
    },
    {
      title: "We price every option",
      body: `Plain code, no AI, checks all ${currentModels} current models and prices every one that meets your quality bar, with caching and batch applied.`,
    },
    {
      title: "Get a plan you can act on",
      body: "See which model to switch to, what caching and batch save, and a source link for every price. Share it or email it to yourself.",
    },
  ];
  return (
    <section id="how-it-works" aria-labelledby="how-heading" className="scroll-mt-16 bg-white">
      <div className={`${container} py-16 sm:py-20`}>
        <h2 id="how-heading" className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          How it works
        </h2>
        <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
          {steps.map((s, i) => (
            <li key={s.title} className="relative">
              <div className="flex items-center gap-4">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent font-display text-lg font-semibold text-white"
                >
                  {i + 1}
                </span>
                {i < steps.length - 1 && <span aria-hidden="true" className="hidden h-px flex-1 bg-accent-line md:block" />}
              </div>
              <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 leading-relaxed text-neutral-600">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Levers() {
  const copy: Record<string, string> = {
    modelSwitch: "The cheapest current model that meets the quality you need for the task, judged on public benchmarks.",
    routing: `Send an assumed ${pct(ASSUMPTIONS.routingEasyShare)} of simple requests to a smaller model that is still good enough. Deliberately conservative.`,
    caching: "Repeated prompt prefixes billed at cache-read rates, often 90% cheaper. Never applied where it would cost more.",
    batch: "Traffic that can wait up to 24 hours gets the provider's batch or off-peak discount, typically 50% off.",
  };
  return (
    <section aria-labelledby="levers-heading" className="border-t border-neutral-200 bg-white">
      <div className={`${container} grid gap-12 py-16 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:gap-16`}>
        <div>
          <h2 id="levers-heading" className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Four ways your bill comes down
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-neutral-600">
            Applied in this order, each on what the one before it left, so no dollar of savings is counted twice.
          </p>
          <p className="mt-6 text-sm text-neutral-500">
            Bars show the example above: {formatUsd(example.totals.currentMonthly)} →{" "}
            {formatUsd(example.totals.optimisedMonthly)} a month.
          </p>
        </div>
        <ol className="divide-y divide-neutral-200 border-y border-neutral-200">
          {exampleLevers.map((r, i) => (
            <li key={r.key} className="grid gap-3 py-6 sm:grid-cols-[minmax(0,1fr)_10rem] sm:gap-8">
              <div>
                <h3 className="font-semibold">
                  <span className="mr-2 text-neutral-400 tabular-nums">{i + 1}</span>
                  {r.label}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">{copy[r.key]}</p>
              </div>
              <div className="self-center">
                <p className="text-right font-display text-xl font-semibold tabular-nums">−{formatUsd(r.value)}</p>
                <span className="mt-2 block h-1.5 rounded-full bg-neutral-100">
                  <span
                    className="block h-1.5 rounded-full bg-accent"
                    style={{ width: `${Math.max((r.value / exampleMax) * 100, 2)}%` }}
                  />
                </span>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Real quotes from December 2026 user conversations, anonymised as agreed (see CUSTOMER_CONVERSATIONS.md). */
export function Quotes() {
  const quotes = [
    {
      text: "It's like using many small vehicles instead of one taxi to reach from one place to another, thus saving cost drastically.",
      who: "S.",
      role: "Software engineer, seed-stage startup",
    },
    {
      text: "Downshift provides a proper description of all AI models' uses.",
      who: "B.M.",
      role: "Solo developer",
    },
  ];
  return (
    <section aria-labelledby="quotes-heading" className="bg-accent-strong text-white">
      <div className={`${container} py-16 sm:py-20`}>
        <h2 id="quotes-heading" className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          What early users said
        </h2>
        <p className="mt-3 text-white/70">From user conversations in December 2026. Shared with permission, initials only.</p>
        <div className="mt-12 grid gap-12 md:grid-cols-2">
          {quotes.map((q) => (
            <figure key={q.who}>
              <blockquote className="font-display text-2xl leading-snug font-medium sm:text-[1.7rem]">
                <span aria-hidden="true" className="text-accent-line">&ldquo;</span>
                {q.text}
                <span aria-hidden="true" className="text-accent-line">&rdquo;</span>
              </blockquote>
              <figcaption className="mt-5 text-sm">
                <span className="font-semibold">{q.who}</span>
                <span className="text-white/65"> · {q.role}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Faq() {
  const items: { q: string; a: React.ReactNode }[] = [
    {
      q: "How accurate are the savings?",
      a: (
        <>
          The maths uses each provider&apos;s official list prices, checked on {checkedOn}. Two assumptions matter: we
          assume you pay list price today with no caching or batching, and that {pct(ASSUMPTIONS.routingEasyShare)} of
          requests could be routed to a smaller model. If you already cache or batch, your real savings are smaller. The
          results page shows every step, so you can check the working.
        </>
      ),
    },
    {
      q: "Does an AI decide the numbers?",
      a: "No. AI is only used to turn a plain-English description into form fields, which you review before calculating. Every number comes from plain, tested code.",
    },
    {
      q: "Does it cover image or video generation?",
      a: "Not yet. Downshift prices text models billed per token. Image and video generation are priced differently (per image, per second) and aren't included.",
    },
    {
      q: "What happens to my data?",
      a: "Your workload is saved in your browser. It reaches our servers only if you use AI fill-in (your description is sent to Google's Gemini to extract the fields and isn't stored), share a report, or ask us to email it. Shared reports never include your email or company. We don't sell data or send newsletters.",
    },
    {
      q: "What is Meterline?",
      a: `Meterline sells committed LLM capacity. We model it as a flat ${pct(ASSUMPTIONS.commitDiscount)} off your optimised bill, shown separately from the changes you can make yourself. It's optional: every self-serve saving works without it.`,
    },
    {
      q: "Where do the prices come from?",
      a: (
        <>
          Each provider&apos;s official pricing page, listed model by model in{" "}
          <a href={`${REPO}/blob/main/PRICING_SOURCES.md`} className="font-medium text-accent underline underline-offset-2">
            PRICING_SOURCES.md
          </a>
          . Every model on the results page links to its source.
        </>
      ),
    },
  ];
  return (
    <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-16 bg-paper">
      <div className={`${container} grid gap-10 py-16 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16`}>
        <div>
          <h2 id="faq-heading" className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Questions
          </h2>
          <p className="mt-4 text-neutral-600">
            Every assumption is written down in the{" "}
            <a href={`${REPO}#readme`} className="font-medium text-accent underline underline-offset-2">
              project docs
            </a>
            .
          </p>
        </div>
        <div className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white">
          {items.map((item) => (
            <details key={item.q} className="group px-5 sm:px-6">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold [&::-webkit-details-marker]:hidden">
                {item.q}
                <svg
                  viewBox="0 0 16 16"
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-neutral-500 transition-transform group-open:rotate-180"
                >
                  <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </summary>
              <p className="max-w-3xl pb-5 leading-relaxed text-neutral-600">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SiteFooter() {
  const links = [
    [`${REPO}/blob/main/PRICING_SOURCES.md`, "Pricing sources"],
    [`${REPO}/blob/main/MODEL_TIERS.md`, "Quality tiers"],
    [REPO, "Source code"],
  ];
  return (
    <footer className="bg-ink text-white">
      <div className={`${container} flex flex-col gap-10 py-14 md:flex-row md:items-end md:justify-between`}>
        <div className="max-w-md">
          <p className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">See what your bill should be.</p>
          <Link
            href="/#calculator"
            className="mt-6 inline-flex h-12 items-center rounded-lg bg-white px-6 font-semibold text-ink hover:bg-white/90"
          >
            Calculate my savings
          </Link>
        </div>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70">
          {links.map(([href, text]) => (
            <li key={href}>
              <a href={href} className="hover:text-white">
                {text}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="border-t border-white/10">
        <div className={`${container} flex flex-wrap items-center justify-between gap-3 py-5 text-sm text-white/55`}>
          <span className="flex items-center gap-2">
            <Mark className="h-5 w-5 text-accent" />
            Downshift
          </span>
          <span>Prices checked {checkedOn}</span>
        </div>
      </div>
    </footer>
  );
}
