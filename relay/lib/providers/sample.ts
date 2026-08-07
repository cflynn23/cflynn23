import rawReviews from "@/data/sample-reviews.json";
import type { Review, ReviewFilters, ReviewProvider } from "./types";

/**
 * Sample provider: reads the bundled JSON file of fake Google-style reviews.
 * This is what runs until you connect a real Google Business Profile.
 *
 * This is the ONLY file in the app that touches sample-reviews.json.
 * Which provider is actually used is decided in ./index.ts.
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
