import Link from "next/link";

export default function ReportNotFound() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-20 text-center sm:px-6">
      <p className="text-sm font-semibold tracking-wide text-emerald-800 uppercase">Downshift</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">We couldn&apos;t find that report.</h1>
      <p className="mt-3 text-neutral-600">
        The link may be mistyped, or the report may use a model we no longer list. You can rebuild it in a minute.
      </p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-lg bg-neutral-900 px-5 py-3 text-sm font-semibold text-white hover:bg-neutral-700"
      >
        Calculate your savings
      </Link>
    </main>
  );
}
