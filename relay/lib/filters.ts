import type { ReviewFilters } from "./providers/types";

/**
 * The dashboard's star filter is a single choice: "All", or one exact rating.
 * This turns that choice into the min/max filter the provider expects, so the
 * API routes don't each reinvent it.
 *
 * `stars` is null (or anything that isn't 1-5) for "All".
 */
export function filtersForStars(stars: number | null): ReviewFilters | undefined {
  if (stars === null || !Number.isInteger(stars) || stars < 1 || stars > 5) {
    return undefined;
  }
  return { minStars: stars, maxStars: stars };
}

/** Reads a "stars" value out of a query string or JSON body. */
export function parseStars(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === "" || value === "all") {
    return null;
  }
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 5 ? parsed : null;
}
