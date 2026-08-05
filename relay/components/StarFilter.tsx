"use client";

/** The "All / 5 / 4 / 3 / 2 / 1" button row above the review list. */
export function StarFilter({
  value,
  onChange,
}: {
  /** null means "All". */
  value: number | null;
  onChange: (stars: number | null) => void;
}) {
  const options: { label: string; value: number | null }[] = [
    { label: "All", value: null },
    { label: "5 ★", value: 5 },
    { label: "4 ★", value: 4 },
    { label: "3 ★", value: 3 },
    { label: "2 ★", value: 2 },
    { label: "1 ★", value: 1 },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.label}
            type="button"
            onClick={() => onChange(option.value)}
            aria-pressed={active}
            className={[
              "rounded-lg border px-3.5 py-1.5 text-sm font-medium transition",
              active
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-100",
            ].join(" ")}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
