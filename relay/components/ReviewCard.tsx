"use client";

import { useState } from "react";
import { Stars } from "./Stars";
import { formatDate } from "@/lib/date";
import { isNegative, type Review } from "@/lib/providers/types";

/**
 * One review. Negative reviews (1-2 stars) also get the win-back draft panel:
 * a button that asks the AI for a reply, then shows it with copy and
 * regenerate controls.
 */
export function ReviewCard({ review }: { review: Review }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function generateDraft() {
    setLoading(true);
    setError(null);
    setCopied(false);

    try {
      const response = await fetch("/api/winback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId: review.id }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Couldn't draft a response. Please try again.");
      } else {
        setDraft(data.draft);
      }
    } catch {
      setError("Couldn't reach the server. Check that the app is still running.");
    } finally {
      setLoading(false);
    }
  }

  async function copyDraft() {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Couldn't copy automatically — select the text and copy it manually.");
    }
  }

  return (
    <li className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Stars rating={review.rating} />
        <span className="font-medium text-slate-900">{review.author}</span>
        <span className="text-sm text-slate-400">{formatDate(review.date)}</span>
      </div>

      <p className="mt-3 leading-relaxed text-slate-700">{review.text}</p>

      {isNegative(review) && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          {!draft && !loading && (
            <button
              type="button"
              onClick={generateDraft}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
            >
              Draft Win-Back Response
            </button>
          )}

          {loading && <p className="text-sm text-slate-500">Writing a response…</p>}

          {draft && !loading && (
            <div className="rounded-lg bg-slate-50 p-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                Suggested reply
              </div>
              <p className="mt-2 whitespace-pre-wrap leading-relaxed text-slate-800">{draft}</p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={copyDraft}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  {copied ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  onClick={generateDraft}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  Regenerate
                </button>
              </div>
            </div>
          )}

          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        </div>
      )}
    </li>
  );
}
