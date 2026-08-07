"use client";

import { useCallback, useEffect, useState } from "react";
import { StarFilter } from "@/components/StarFilter";
import { StatsRow } from "@/components/StatsRow";
import { ReviewCard } from "@/components/ReviewCard";
import type { Review } from "@/lib/providers/types";
import type { ReviewStats } from "@/lib/stats";

const EMPTY_STATS: ReviewStats = {
  total: 0,
  averageRating: 0,
  percentFourPlus: 0,
  negativeCount: 0,
};

export default function Dashboard() {
  // null = "All". Anything else is an exact star rating.
  const [stars, setStars] = useState<number | null>(null);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<ReviewStats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [summary, setSummary] = useState<string | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  // Reviews and stats both come from /api/reviews, which asks the
  // ReviewProvider. The browser never reads the sample data directly.
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setLoadError(null);

      try {
        const query = stars === null ? "" : `?stars=${stars}`;
        const response = await fetch(`/api/reviews${query}`);
        const data = await response.json();
        if (cancelled) return;

        if (!response.ok) {
          // e.g. a connected Google account whose token has expired.
          setReviews([]);
          setStats(EMPTY_STATS);
          setLoadError(data.error ?? "Couldn't load reviews.");
          return;
        }

        setReviews(data.reviews);
        setStats(data.stats);
      } catch {
        if (!cancelled) setLoadError("Couldn't load reviews. Is the dev server still running?");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    // Changing the filter invalidates any summary already on screen.
    setSummary(null);
    setSummaryError(null);

    return () => {
      cancelled = true;
    };
  }, [stars]);

  const generateSummary = useCallback(async () => {
    setSummaryLoading(true);
    setSummaryError(null);
    setSummary(null);

    try {
      const response = await fetch("/api/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stars }),
      });
      const data = await response.json();

      if (!response.ok) {
        setSummaryError(data.error ?? "Couldn't generate a summary. Please try again.");
      } else {
        setSummary(data.summary);
      }
    } catch {
      setSummaryError("Couldn't reach the server. Check that the app is still running.");
    } finally {
      setSummaryLoading(false);
    }
  }, [stars]);

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-4xl px-6 py-5">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Relay</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            See what customers are saying, and win back the unhappy ones.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-6 py-8">
        <StarFilter value={stars} onChange={setStars} />

        <StatsRow stats={stats} />

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-slate-900">AI summary</h2>
              <p className="text-sm text-slate-500">
                What these {stats.total} review{stats.total === 1 ? "" : "s"} add up to, in four
                sentences.
              </p>
            </div>
            <button
              type="button"
              onClick={generateSummary}
              disabled={summaryLoading || loading || stats.total === 0}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {summaryLoading ? "Generating…" : "Generate Summary"}
            </button>
          </div>

          {summary && (
            <p className="mt-4 leading-relaxed text-slate-800">{summary}</p>
          )}
          {summaryError && <p className="mt-4 text-sm text-red-600">{summaryError}</p>}
        </section>

        <section>
          <h2 className="mb-3 font-semibold text-slate-900">Reviews</h2>

          {loading && <p className="text-sm text-slate-500">Loading reviews…</p>}
          {loadError && <p className="text-sm text-red-600">{loadError}</p>}

          {!loading && !loadError && reviews.length === 0 && (
            <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
              No reviews match this filter.
            </p>
          )}

          {!loading && reviews.length > 0 && (
            <ul className="space-y-3">
              {reviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
