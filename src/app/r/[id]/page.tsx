import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MeterlineCta, PriceAlertSignup } from "@/components/results/BandActions";
import { Results } from "@/components/results/Results";
import { evaluateWorkload } from "@/lib/engine/engine";
import { formatUsd } from "@/lib/format";
import { reportPath } from "@/lib/reports";
import { getReport } from "@/lib/server/reports";

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" });

export async function generateMetadata({ params }: PageProps<"/r/[id]">): Promise<Metadata> {
  const { id } = await params;
  const stored = await getReport(id);
  if (!stored) return { title: "Report not found · Downshift", robots: { index: false } };
  const { totals } = evaluateWorkload(stored.lines);
  const title = `This LLM workload could save ${formatUsd(totals.monthlySavings)} a month · Downshift`;
  const description = `From ${formatUsd(totals.currentMonthly)} to ${formatUsd(totals.optimisedMonthly)} a month with cheaper models, prompt caching and batch pricing. Every price linked to its source.`;
  return {
    title,
    description,
    alternates: { canonical: reportPath(id) },
    // Reports are shared by link, not meant to be found by search.
    robots: { index: false, follow: true },
    openGraph: { title, description, url: reportPath(id), type: "article" },
    // Images come from opengraph-image.tsx / twitter-image.tsx in this folder; setting them here would override those.
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function SharedReportPage({ params }: PageProps<"/r/[id]">) {
  const { id } = await params;
  const stored = await getReport(id);
  if (!stored) notFound();
  const report = evaluateWorkload(stored.lines);

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
      <header className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
        <Link href="/" className="text-sm font-semibold tracking-wide text-emerald-800 uppercase">
          Downshift
        </Link>
        <p className="text-sm text-neutral-600">Created {dateFormat.format(new Date(stored.createdAt))}</p>
      </header>

      <Results
        report={report}
        variant="shared"
        bandAction={
          report.band === "high" ? (
            <MeterlineCta lines={stored.lines} />
          ) : report.band === "low" ? (
            <PriceAlertSignup lines={stored.lines} />
          ) : null
        }
      />

      <aside className="mt-8 rounded-2xl bg-neutral-900 p-6 text-white">
        <h2 className="text-xl font-semibold">What would your LLM bill look like?</h2>
        <p className="mt-2 text-neutral-300">
          Describe your workload in plain English or fill in a short form. Free, no login, every price linked to its
          source.
        </p>
        <Link
          href="/"
          className="mt-4 inline-block rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-neutral-900 hover:bg-neutral-100"
        >
          Run your own numbers →
        </Link>
      </aside>
    </main>
  );
}
