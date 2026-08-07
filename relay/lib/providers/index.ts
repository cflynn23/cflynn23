import type { Review, ReviewFilters, ReviewProvider } from "./types";
import { SampleReviewProvider } from "./sample";
import { GoogleBusinessProfileProvider, readGoogleCredentials } from "./google";

/**
 * Picks which source reviews come from. This is the swap point the whole
 * ReviewProvider interface exists for — everything else in the app imports
 * `reviewProvider` from here and never knows or cares which one it got.
 *
 * Set REVIEW_SOURCE=google in .env.local to use a real Google Business
 * Profile. Anything else (or nothing) uses the bundled sample reviews.
 */

/** Something is wrong with the setup, not with Google. Safe to show the user. */
export class ProviderConfigError extends Error {}

function chooseProvider(): ReviewProvider {
  if (process.env.REVIEW_SOURCE?.trim().toLowerCase() !== "google") {
    return new SampleReviewProvider();
  }

  const credentials = readGoogleCredentials();
  if (!credentials) {
    // Failing loudly here is deliberate: silently serving sample data while
    // you believe you're looking at real reviews is the worse outcome.
    throw new ProviderConfigError(
      "REVIEW_SOURCE is set to google, but the Google credentials are missing. " +
        "Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN, " +
        "GOOGLE_ACCOUNT_ID and GOOGLE_LOCATION_ID in .env.local, then restart the app.",
    );
  }

  return new GoogleBusinessProfileProvider(credentials);
}

let chosen: ReviewProvider | null = null;

/**
 * The provider is chosen on first use rather than when this file loads.
 *
 * That matters: if it were chosen at import time, a misconfigured setup would
 * blow up while Next.js was still loading the route, before any of our error
 * handling could run — the user would get a blank 500 instead of a message
 * telling them which environment variable is missing.
 */
export const reviewProvider: ReviewProvider = {
  async getReviews(filters?: ReviewFilters): Promise<Review[]> {
    if (!chosen) chosen = chooseProvider();
    return chosen.getReviews(filters);
  },
};
