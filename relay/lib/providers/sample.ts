import rawReviews from "@/data/sample-reviews.json";
import type { Review, ReviewFilters, ReviewProvider } from "./types";

/**
 * Phase 1 provider: reads the bundled JSON file of fake Google-style reviews.
 *
 * This is the ONLY file in the app that touches sample-reviews.json. Everything
 * else goes through the ReviewProvider interface, so when the real Google
 * Business Profile connector lands we only change the export at the bottom.
 */
export class SampleReviewProvider implements ReviewProvider {
  async getReviews(filters?: ReviewFilters): Promise<Review[]> {
    const min = filters?.minStars ?? 1;
    const max = filters?.maxStars ?? 5;

    return (rawReviews as Review[])
      .filter((review) => review.rating >= min && review.rating <= max)
      .sort((a, b) => b.date.localeCompare(a.date)); // newest first
  }
}

/**
 * The single instance the rest of the app imports.
 * Phase 2: change this line to `new GoogleBusinessProfileProvider(...)`.
 */
export const reviewProvider: ReviewProvider = new SampleReviewProvider();
