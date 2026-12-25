import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/landing/Landing";

export default function ReportNotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1 bg-paper">
        <div className="mx-auto w-full max-w-2xl px-4 py-24 text-center sm:px-6">
          <h1 className="font-display text-4xl font-semibold tracking-tight">We couldn&apos;t find that report.</h1>
          <p className="mt-4 text-lg text-neutral-600">
            The link may be mistyped, or the report may use a model we no longer list. You can rebuild it in a minute.
          </p>
          <Link
            href="/#calculator"
            className="mt-8 inline-flex h-12 items-center rounded-lg bg-accent px-6 font-semibold text-white hover:bg-accent-strong"
          >
            Calculate your savings
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
