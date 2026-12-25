import type { ReactNode } from "react";
import { PROVIDER_LABELS, QUALITY_REQUIREMENT_LABELS, TASK_TYPE_LABELS } from "@/lib/domain";
import { ASSUMPTIONS, type LineResult, type Report } from "@/lib/engine/engine";
import { formatUsd } from "@/lib/format";
import { PRICES_CHECKED_ON, PRICING_SOURCE_URLS } from "@/lib/pricing/sources";
import { leverRows, savingsShare, stepRows, TIER_LABELS } from "@/lib/report-view";
import { LeverChart } from "./LeverChart";

interface Props {
  report: Report;
  /** Rendered inside the high/low savings panel (Meterline CTA, price-drop alert). */
  bandAction?: ReactNode;
  /** Rendered at the foot of the headline card (share link). */
  shareAction?: ReactNode;
  /** "shared" words the headline for someone viewing another person's report. */
  variant?: "own" | "shared";
}

const card = "rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8";
const pct = (x: number) => `${Math.round(x * 100)}%`;

export function Results({ report, bandAction, shareAction, variant = "own" }: Props) {
  const { totals, band } = report;
  const share = savingsShare(report);

  return (
    <section aria-labelledby="results-heading" className="space-y-6">
      <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <div className="bg-ink px-6 py-8 text-white sm:px-8 sm:py-10">
          <p className="text-sm font-medium text-white/60">{variant === "shared" ? "Shared report" : "Your results"}</p>
          <h2 id="results-heading" className="mt-2 font-display text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">
            {totals.monthlySavings >= 0.005 ? (
              <>
                {variant === "shared" ? "This workload could save" : "You could save"}{" "}
                <span className="whitespace-nowrap text-accent-line tabular-nums">{formatUsd(totals.monthlySavings)}</span> a month.
              </>
            ) : (
              "We found no savings on this workload."
            )}
          </h2>
          {totals.monthlySavings >= 0.005 && (
            <p className="mt-3 text-lg text-white/70">
              That&apos;s <span className="font-semibold text-white tabular-nums">{formatUsd(totals.annualSavings)}</span> a
              year, {pct(share)} off today&apos;s bill, with changes you can make yourself.
            </p>
          )}
        </div>

        <div className="p-6 sm:p-8">
          <dl className="grid gap-6 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-neutral-200">
            <Stat label="Today" value={totals.currentMonthly} note="List price, as you call it now" tone="signal" />
            <Stat label="After the changes below" value={totals.optimisedMonthly} note="Self-serve: no contract needed" tone="accent" />
            <Stat
              label="With Meterline commit"
              value={totals.withMeterlineMonthly}
              note={`Another ${pct(ASSUMPTIONS.commitDiscount)} off: ${formatUsd(totals.commitMonthly)}/mo`}
            />
          </dl>

          <p className="mt-6 rounded-lg bg-paper px-4 py-3 text-sm text-neutral-600">
            We assume you pay list price today, with no caching or batching. If you already use them, your real savings
            are smaller than shown.
          </p>
          {shareAction && <div className="mt-6 border-t border-neutral-100 pt-6">{shareAction}</div>}
        </div>
      </div>

      {band !== "normal" && <BandPanel report={report}>{bandAction}</BandPanel>}

      <div className={card}>
        <h3 className="font-display text-2xl font-semibold tracking-tight">Where the savings come from</h3>
        <p className="mt-2 mb-6 text-sm text-neutral-600">
          Monthly savings by lever, in the order they are applied. Each lever works on what the one before it left,
          so nothing is counted twice.
        </p>
        <LeverChart rows={leverRows(report)} total={totals.monthlySavings} />
        {(report.leverTotals.modelSwitch < -0.005 || report.leverTotals.routing < -0.005) && (
          <p className="mt-4 text-sm text-neutral-600">
            A hatched bar is a step that costs more on its own, at list price. We recommend it because it makes caching
            or batch save more, so the total still comes out lower.
          </p>
        )}
      </div>

      <div className="space-y-4">
        <h3 className="pt-2 font-display text-2xl font-semibold tracking-tight">Line by line</h3>
        {report.lines.map((line, i) => (
          <LineCard key={line.lineId} line={line} index={i} />
        ))}
      </div>

      <p className="text-sm text-neutral-600">
        Prices checked on {PRICES_CHECKED_ON} against each provider&apos;s official pricing page, linked beside every
        model above. Quality tiers come from public benchmarks.
      </p>
    </section>
  );
}

function Stat({ label, value, note, tone }: { label: string; value: number; note: string; tone?: "signal" | "accent" }) {
  const color = tone === "signal" ? "text-signal" : tone === "accent" ? "text-accent" : "text-ink";
  return (
    <div className="sm:px-6 sm:first:pl-0 sm:last:pr-0">
      <dt className="text-sm font-medium text-neutral-600">{label}</dt>
      <dd className={`mt-1 font-display text-3xl font-semibold tracking-tight tabular-nums ${color}`}>
        {formatUsd(value)}
        <span className="ml-0.5 font-sans text-base font-normal text-neutral-500">/mo</span>
      </dd>
      <dd className="mt-1 text-sm text-neutral-500">{note}</dd>
    </div>
  );
}

function BandPanel({ report, children }: { report: Report; children?: ReactNode }) {
  const { totals, band } = report;
  if (band === "high") {
    return (
      <div className="rounded-2xl bg-accent-strong p-6 text-white shadow-sm sm:p-8">
        <h3 className="font-display text-2xl font-semibold tracking-tight">At this spend, committed capacity pays for itself.</h3>
        <p className="mt-3 max-w-3xl text-white/80">
          You could save over ${ASSUMPTIONS.highSavingsUsd.toLocaleString("en-US")} a month on your own. Meterline&apos;s committed
          capacity takes another {formatUsd(totals.commitMonthly)} a month off, bringing the bill to{" "}
          {formatUsd(totals.withMeterlineMonthly)}/mo.
        </p>
        {children && <div className="mt-6">{children}</div>}
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
      <h3 className="font-display text-2xl font-semibold tracking-tight">You&apos;re already running efficiently.</h3>
      <p className="mt-3 max-w-3xl text-neutral-600">
        We found less than ${ASSUMPTIONS.lowSavingsUsd} a month to save, so switching models or rewiring
        how you call them isn&apos;t worth an engineer&apos;s time today. Prices drop often, so check again in a few
        months.
      </p>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

function LineCard({ line, index }: { line: LineResult; index: number }) {
  const saved = line.costs.current - line.costs.afterBatch;
  const switched = line.target.id !== line.current.id;
  const title = line.label.trim() || `Line ${index + 1}`;

  return (
    <article className={card} aria-labelledby={`${line.lineId}-title`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 id={`${line.lineId}-title`} className="text-lg font-semibold">
            {title}
          </h4>
          <p className="text-sm text-neutral-600">
            {TASK_TYPE_LABELS[line.taskType]} · {QUALITY_REQUIREMENT_LABELS[line.quality]}
          </p>
        </div>
        <p className="text-right text-sm text-neutral-600">
          <span className="tabular-nums">{formatUsd(line.costs.current)}</span> →{" "}
          <span className="font-semibold text-neutral-900 tabular-nums">{formatUsd(line.costs.afterBatch)}</span>/mo
          {saved >= 0.005 && line.costs.current > 0 && (
            <span className="mt-1 ml-auto block w-fit rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-strong">−{pct(saved / line.costs.current)}</span>
          )}
        </p>
      </div>

      <p className="mt-3 text-sm">
        <span className="font-medium">{line.current.name}</span>
        {switched && (
          <>
            {" → "}
            <span className="font-medium">{line.target.name}</span>
          </>
        )}
        {". "}
        <span className="text-neutral-700">{line.reason}</span>
      </p>
      {!line.currentMeetsRequirement && (
        <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
          ⚠ Heads up: {line.current.name} is {TIER_LABELS[line.current.tiers[line.taskType]].toLowerCase()} for this task,
          below what you asked for.
        </p>
      )}

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <table className="w-full self-start text-sm">
          <caption className="mb-3 text-left text-sm font-semibold text-neutral-800">
            Step by step
          </caption>
          <tbody>
            {stepRows(line).map((s, i) => (
              <tr key={s.label} className="border-t border-neutral-100 first:border-t-0">
                <th scope="row" className="py-1.5 pr-2 text-left font-normal text-neutral-700">
                  {s.label}
                </th>
                <td className="py-1.5 text-right tabular-nums">{formatUsd(s.cost)}</td>
                <td className="w-20 py-1.5 text-right text-neutral-600 tabular-nums">
                  {i === 0 ? "" : Math.abs(s.saving) < 0.005 ? "–" : s.saving > 0 ? `−${formatUsd(s.saving)}` : `+${formatUsd(-s.saving)}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="overflow-x-auto">
          <table className="w-full min-w-md text-sm">
            <caption className="mb-3 text-left text-sm font-semibold text-neutral-800">
              Top {line.options.length} options
            </caption>
            <thead>
              <tr className="text-left text-xs text-neutral-600">
                <th scope="col" className="pb-1 font-medium">Model</th>
                <th scope="col" className="pb-1 font-medium">Quality</th>
                <th scope="col" className="pb-1 text-right font-medium">Monthly*</th>
              </tr>
            </thead>
            <tbody>
              {line.options.map((o) => (
                <tr key={o.model.id} className="border-t border-neutral-100 align-top">
                  <td className="py-2 pr-3">
                    <span className="font-medium">{o.model.name}</span>
                    {o.model.id === line.target.id && (
                      <span className="ml-1.5 rounded bg-accent-soft px-1.5 py-0.5 text-[11px] font-semibold text-accent-strong">
                        Pick
                      </span>
                    )}
                    {o.model.id === line.current.id && o.model.id !== line.target.id && (
                      <span className="ml-1.5 rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] font-semibold text-neutral-700">
                        Current
                      </span>
                    )}
                    <span className="block text-xs text-neutral-600">
                      {PROVIDER_LABELS[o.model.provider]} ·{" "}
                      <a
                        href={PRICING_SOURCE_URLS[o.model.provider]}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline decoration-neutral-300 underline-offset-2 hover:text-neutral-900"
                      >
                        pricing<span className="sr-only"> for {PROVIDER_LABELS[o.model.provider]} (opens in a new tab)</span>
                      </a>
                    </span>
                    <span className="mt-0.5 block text-xs text-neutral-600">{o.tradeOff}</span>
                  </td>
                  <td className="py-2 pr-3 whitespace-nowrap text-neutral-700">{TIER_LABELS[o.model.tiers[line.taskType]]}</td>
                  <td className="py-2 text-right font-medium tabular-nums">{formatUsd(o.monthlyCost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-neutral-600">*With caching and batch applied; before routing and Meterline.</p>
        </div>
      </div>
    </article>
  );
}
