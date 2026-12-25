"use client";

import { useState } from "react";
import type { WorkloadLine } from "@/lib/domain";

type State =
  | { state: "idle" }
  | { state: "saving" }
  | { state: "ready"; url: string; copied: boolean }
  | { state: "error"; message: string };

/**
 * Saves the workload as a public report the first time it's clicked, then copies
 * the link. Remount it (via `key`) whenever the workload changes.
 */
export function ShareReport({ lines }: { lines: WorkloadLine[] }) {
  const [s, setS] = useState<State>({ state: "idle" });

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setS({ state: "ready", url, copied: true });
    } catch {
      // Clipboard blocked (permissions, http): the link is still shown to copy by hand.
      setS({ state: "ready", url, copied: false });
    }
  }

  async function share() {
    if (s.state === "ready") return copy(s.url);
    setS({ state: "saving" });
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lines }),
        signal: AbortSignal.timeout(15_000),
      });
      const body = (await res.json().catch(() => null)) as { ok?: boolean; url?: string; message?: string } | null;
      if (res.ok && body?.ok && body.url) await copy(body.url);
      else setS({ state: "error", message: body?.message ?? "Couldn't create a link. Please try again." });
    } catch {
      setS({ state: "error", message: "We couldn't reach the server. Please try again." });
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={share}
        disabled={s.state === "saving"}
        className="inline-flex h-11 items-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 text-sm font-semibold text-ink shadow-sm hover:border-neutral-400 hover:bg-paper disabled:opacity-60"
      >
        {s.state === "saving" ? "Creating link…" : s.state === "ready" && s.copied ? "✓ Link copied" : "Copy share link"}
      </button>
      <span role="status" className="min-w-0 text-sm text-neutral-600">
        {s.state === "ready" && (
          <>
            <input
              readOnly
              value={s.url}
              aria-label="Share link"
              onFocus={(e) => e.currentTarget.select()}
              className="h-9 w-72 max-w-full rounded-md border border-neutral-200 bg-paper px-2 font-mono text-xs text-neutral-800"
            />
            <span className="ml-2">Anyone with the link sees the numbers, never your email.</span>
          </>
        )}
        {s.state === "error" && <span className="text-red-700">{s.message}</span>}
      </span>
    </div>
  );
}
