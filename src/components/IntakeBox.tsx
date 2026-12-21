"use client";

import { useState } from "react";
import { MAX_DESCRIPTION_CHARS, type IntakeResult } from "@/lib/intake/schema";

type Status = { kind: "idle" } | { kind: "loading" } | { kind: "error"; message: string } | { kind: "done"; count: number };

interface Props {
  description: string;
  onDescriptionChange: (v: string) => void;
  onExtracted: (result: IntakeResult) => void;
}

const EXAMPLE =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

const CLIENT_TIMEOUT_MS = 20_000;

export function IntakeBox({ description, onDescriptionChange, onExtracted }: Props) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const tooShort = description.trim().length < 10;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (tooShort) return;
    setStatus({ kind: "loading" });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ description }),
        signal: controller.signal,
      });
      const body = (await res.json().catch(() => null)) as
        | ({ ok: true } & IntakeResult)
        | { ok: false; message: string }
        | null;
      if (!body) throw new Error("bad response");
      if (!body.ok) {
        setStatus({ kind: "error", message: body.message });
        return;
      }
      onExtracted({ lines: body.lines, inferred: body.inferred });
      setStatus({ kind: "done", count: body.lines.length });
    } catch {
      setStatus({
        kind: "error",
        message: controller.signal.aborted
          ? "The AI took too long to answer. Please use the form below."
          : "AI fill-in is unavailable right now. Please use the form below.",
      });
    } finally {
      clearTimeout(timer);
    }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
      <label htmlFor="intake" className="block text-base font-semibold">
        Describe your LLM usage in plain English
      </label>
      <p id="intake-help" className="mt-1 text-sm text-neutral-600">
        We&apos;ll fill in the form for you. You review every value before anything is calculated.
      </p>
      <textarea
        id="intake"
        aria-describedby="intake-help intake-count"
        value={description}
        onChange={(e) => onDescriptionChange(e.target.value)}
        maxLength={MAX_DESCRIPTION_CHARS}
        rows={4}
        placeholder={EXAMPLE}
        className="mt-3 w-full resize-y rounded-lg border border-neutral-300 p-3 text-sm focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 focus:outline-none"
      />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={tooShort || status.kind === "loading"}
          className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {status.kind === "loading" ? "Reading your description…" : "Fill in the form for me"}
        </button>
        {description.trim() === "" && (
          <button
            type="button"
            onClick={() => onDescriptionChange(EXAMPLE)}
            className="text-sm font-medium text-emerald-800 underline underline-offset-2"
          >
            Use an example
          </button>
        )}
        <span id="intake-count" className="ml-auto text-xs text-neutral-500">
          {description.length}/{MAX_DESCRIPTION_CHARS}
        </span>
      </div>
      <div aria-live="polite" className="mt-3 text-sm">
        {status.kind === "error" && (
          <p role="alert" className="rounded-lg bg-amber-50 p-3 text-amber-900">
            {status.message}
          </p>
        )}
        {status.kind === "done" && (
          <p className="rounded-lg bg-emerald-50 p-3 text-emerald-900">
            Filled in {status.count} workload {status.count === 1 ? "line" : "lines"} below. Values marked{" "}
            <strong>estimated</strong> are our guesses: please check them.
          </p>
        )}
      </div>
    </form>
  );
}
