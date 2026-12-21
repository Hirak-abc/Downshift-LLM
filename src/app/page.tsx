import { Calculator } from "@/components/Calculator";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 sm:py-16">
      <header className="mb-10">
        <p className="text-sm font-semibold tracking-wide text-emerald-800 uppercase">Downshift</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
          You&apos;re probably overpaying for LLM tokens.
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-neutral-600">
          Describe your workload and see which cheaper models, prompt caching and batch pricing would cut your API
          bill. Every price links to its source. No login.
        </p>
      </header>
      <Calculator />
    </main>
  );
}
