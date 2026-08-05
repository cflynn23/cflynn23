import type { ReviewStats } from "@/lib/stats";

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="text-2xl font-semibold tabular-nums text-slate-900">{value}</div>
      <div className="mt-1 text-sm text-slate-500">{label}</div>
    </div>
  );
}

/** The four headline numbers for whatever the current filter shows. */
export function StatsRow({ stats }: { stats: ReviewStats }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <Stat label="Total reviews" value={String(stats.total)} />
      <Stat
        label="Average rating"
        value={stats.total === 0 ? "—" : `${stats.averageRating.toFixed(1)}`}
      />
      <Stat
        label="4 stars or higher"
        value={stats.total === 0 ? "—" : `${stats.percentFourPlus}%`}
      />
      <Stat label="Negative (1–2 ★)" value={String(stats.negativeCount)} />
    </div>
  );
}
