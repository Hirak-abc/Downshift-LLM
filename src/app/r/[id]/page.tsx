import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MeterlineCta, PriceAlertSignup } from "@/components/results/BandActions";
import { SiteFooter, SiteHeader } from "@/components/landing/Landing";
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
    <>
      <SiteHeader />
      <main id="main" className="flex-1 bg-paper">
        <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <p className="mb-6 text-sm text-neutral-600">
            Shared report · created {dateFormat.format(new Date(stored.createdAt))} ·{" "}
            <Link href="/#calculator" className="font-semibold text-accent underline-offset-4 hover:underline">
              Run your own numbers
            </Link>
          </p>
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
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
