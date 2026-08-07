import { isNegative, type Review } from "./providers/types";

/**
 * All the numbers Relay shows or feeds into a prompt.
 *
 * These are computed here, in code — never by the AI. Language models are
 * unreliable at arithmetic, so we do the maths and hand the model the finished
 * figures to write a sentence around.
 */
export interface ReviewStats {
  total: number;
  /** Mean rating, rounded to one decimal place. 0 when there are no reviews. */
  averageRating: number;
  /** Whole-number percentage of reviews rated 4 or 5 stars. */
  percentFourPlus: number;
  /** How many reviews are 1 or 2 stars. */
  negativeCount: number;
}

export function computeStats(reviews: Review[]): ReviewStats {
  const total = reviews.length;

  if (total === 0) {
    return { total: 0, averageRating: 0, percentFourPlus: 0, negativeCount: 0 };
  }

  const sum = reviews.reduce((acc, review) => acc + review.rating, 0);
  const fourPlus = reviews.filter((review) => review.rating >= 4).length;

  return {
    total,
    averageRating: Math.round((sum / total) * 10) / 10,
    percentFourPlus: Math.round((fourPlus / total) * 100),
    negativeCount: reviews.filter(isNegative).length,
  };
}
