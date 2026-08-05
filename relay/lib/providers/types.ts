/**
 * The contract between Relay and *any* source of reviews.
 *
 * Phase 1 has one implementation (SampleReviewProvider, backed by a JSON file).
 * Phase 2 will add a GoogleBusinessProfileProvider that talks to Google's API.
 * Because the rest of the app only ever imports `reviewProvider` from
 * ./sample and calls `getReviews()`, swapping implementations is a one-line
 * change — no page or API route needs to know where reviews come from.
 */

/** A single review, normalised into a shape Relay understands. */
export interface Review {
  /** Stable unique id. Real providers supply their own; we invent them for samples. */
  id: string;
  /** Display name of the reviewer, e.g. "Marcus Bell". */
  author: string;
  /** Star rating, 1 through 5. */
  rating: number;
  /** Date the review was left, as an ISO date string ("2026-07-29"). */
  date: string;
  /** The review body. */
  text: string;
}

/** Optional narrowing applied by the provider before it returns reviews. */
export interface ReviewFilters {
  /** Only return reviews with a rating >= this value. */
  minStars?: number;
  /** Only return reviews with a rating <= this value. */
  maxStars?: number;
}

export interface ReviewProvider {
  /**
   * Returns reviews newest-first. Async on purpose: a real connector will make
   * a network call here, so callers are already written to await it.
   */
  getReviews(filters?: ReviewFilters): Promise<Review[]>;
}

/** A 1- or 2-star review. Used everywhere we talk about "negative" reviews. */
export const NEGATIVE_MAX_STARS = 2;

export function isNegative(review: Review): boolean {
  return review.rating <= NEGATIVE_MAX_STARS;
}
