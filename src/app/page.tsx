import { PROVIDER_LABELS, PROVIDERS } from "@/lib/domain";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-6 px-6 py-16">
      <p className="text-sm font-medium tracking-wide text-emerald-700 uppercase">TokenTrim</p>
      <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
        You&apos;re probably overpaying for LLM tokens.
      </h1>
      <p className="max-w-2xl text-lg text-neutral-600">
        Describe your workload and see which cheaper models, prompt caching and batch pricing
        would cut your API bill, with every price linked to its source.
      </p>
      <p className="text-sm text-neutral-500">
        Covers {PROVIDERS.map((p) => PROVIDER_LABELS[p]).join(", ")}. The calculator is coming
        soon.
      </p>
    </main>
  );
}
