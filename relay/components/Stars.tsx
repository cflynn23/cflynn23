/** Five stars, `rating` of them filled in. */
export function Stars({ rating }: { rating: number }) {
  return (
    <span
      className="text-base leading-none tracking-tight text-amber-500"
      aria-label={`${rating} out of 5 stars`}
    >
      {"★".repeat(rating)}
      <span className="text-slate-300">{"★".repeat(5 - rating)}</span>
    </span>
  );
}
