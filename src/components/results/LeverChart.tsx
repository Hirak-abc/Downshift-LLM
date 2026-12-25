"use client";

import { useState } from "react";
import { formatUsd } from "@/lib/format";
import type { LeverRow } from "@/lib/report-view";

/**
 * Horizontal bars on one baseline, in the order the levers are applied.
 * One series, so one hue and no legend; the optional commit row is gray.
 */
export function LeverChart({ rows, total }: { rows: LeverRow[]; total: number }) {
  const [active, setActive] = useState<string | null>(null);
  const max = Math.max(...rows.map((r) => Math.abs(r.value)), 1e-9);

  return (
    <ul className="space-y-2" aria-label="Monthly savings by lever">
      {rows.map((r) => {
        const width = Math.max((Math.abs(r.value) / max) * 100, r.value === 0 ? 0 : 0.75);
        const negative = r.value < -0.005;
        const share = total > 0 && !r.optional && !negative ? Math.round((r.value / total) * 100) : null;
        const value = negative ? `+${formatUsd(-r.value)} cost` : formatUsd(r.value);
        const isActive = active === r.key;
        return (
          <li
            key={r.key}
            className={`relative grid grid-cols-[9.5rem_1fr] items-center gap-3 rounded-md px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-accent sm:grid-cols-[11rem_1fr] ${r.optional ? "mt-4 border-t border-dashed border-neutral-200 pt-4" : ""}`}
            tabIndex={0}
            aria-label={`${r.label}: ${value} a month. ${r.detail}`}
            onMouseEnter={() => setActive(r.key)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(r.key)}
            onBlur={() => setActive(null)}
          >
            <span className="text-sm text-neutral-700">{r.label}</span>
            <span className="flex min-w-0 items-center gap-2">
              <span className="relative h-3 flex-1 rounded-full bg-neutral-100">
                <span
                  className={`absolute inset-y-0 left-0 rounded-full ${
                    negative
                      ? "bg-[repeating-linear-gradient(45deg,#a3a3a3_0_3px,transparent_3px_6px)]"
                      : r.optional
                        ? "bg-neutral-400"
                        : "bg-accent"
                  } ${isActive ? "opacity-80" : ""}`}
                  style={{ width: `${width}%` }}
                />
              </span>
              <span className="w-24 shrink-0 text-right text-sm font-semibold text-ink tabular-nums">{value}</span>
            </span>
            {isActive && (
              <span
                role="tooltip"
                className="pointer-events-none absolute top-full left-40 z-10 mt-1 w-72 rounded-lg bg-ink px-3 py-2 text-xs leading-relaxed text-white shadow-lg sm:left-48"
              >
                <span className="font-semibold">
                  {r.label}: {value}/mo
                  {share !== null && ` · ${share}% of your savings`}
                </span>
                <br />
                {r.detail}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
