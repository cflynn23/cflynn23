import type { Review, ReviewFilters, ReviewProvider } from "./types";

/**
 * Phase 2 provider: reads real reviews from a Google Business Profile.
 *
 * Two things worth knowing before you touch this file:
 *
 * 1. Reviews live on the OLD API. Google split the Business Profile APIs into
 *    several new v1 services (Business Information, Account Management), but
 *    reviews were never moved — they are still only on the legacy v4 endpoint
 *    at mybusiness.googleapis.com. This trips up almost everyone.
 *
 * 2. It needs approval. You must apply to Google for access to the Business
 *    Profile APIs and be approved before any of this returns data. See the
 *    "Connecting Google" section of the README.
 *
 * This talks to Google directly with fetch rather than pulling in Google's SDK —
 * it's two HTTP calls, and the SDK is a large dependency for very little gain.
 */

/** The credentials this provider needs, all from environment variables. */
export interface GoogleCredentials {
  clientId: string;
  clientSecret: string;
  /** Long-lived token obtained once via the OAuth consent flow. */
  refreshToken: string;
  /** Numeric account id, e.g. "123456789". */
  accountId: string;
  /** Numeric location id for the specific business listing. */
  locationId: string;
}

/** The shape Google returns. Only the fields Relay actually uses. */
interface GoogleReview {
  /** Optional here because we can't assume Google always sends it — see mapGoogleReview. */
  reviewId?: string;
  reviewer?: {
    displayName?: string;
    isAnonymous?: boolean;
  };
  /** "ONE" | "TWO" | "THREE" | "FOUR" | "FIVE" | "STAR_RATING_UNSPECIFIED" */
  starRating?: string;
  /** Absent when someone left a star rating with no written review. */
  comment?: string;
  /** RFC 3339 timestamp, e.g. "2026-07-29T09:12:33.123Z". */
  createTime?: string;
}

interface GoogleReviewsResponse {
  reviews?: GoogleReview[];
  nextPageToken?: string;
}

/** Google sends star ratings as words, not numbers. */
const STAR_RATINGS: Record<string, number> = {
  ONE: 1,
  TWO: 2,
  THREE: 3,
  FOUR: 4,
  FIVE: 5,
};

/**
 * Turns one Google review into Relay's Review shape.
 *
 * Exported so it can be checked against a recorded Google response without
 * needing live credentials — see scripts/check-google-mapping.ts.
 *
 * Returns null for anything unusable: reviews with no id, or with a rating
 * Google couldn't determine (STAR_RATING_UNSPECIFIED). Better to drop those
 * than to let a 0-star review skew the stats.
 */
export function mapGoogleReview(raw: GoogleReview): Review | null {
  if (!raw.reviewId) return null;

  const rating = STAR_RATINGS[raw.starRating ?? ""];
  if (!rating) return null;

  return {
    id: raw.reviewId,
    // Anonymous reviewers arrive with no display name.
    author: raw.reviewer?.displayName?.trim() || "Anonymous",
    rating,
    // Google sends a full timestamp; Relay only shows the date.
    date: (raw.createTime ?? "").slice(0, 10),
    // Star-only reviews have no text. Kept, because they still count toward
    // the stats — they just have nothing to summarise or reply to.
    text: raw.comment?.trim() ?? "",
  };
}

export class GoogleBusinessProfileProvider implements ReviewProvider {
  private readonly credentials: GoogleCredentials;

  constructor(credentials: GoogleCredentials) {
    this.credentials = credentials;
  }

  /**
   * Exchanges the long-lived refresh token for a short-lived access token.
   * Google's access tokens last about an hour, so we fetch a fresh one per
   * request rather than caching — simpler, and the cost is one extra call.
   */
  private async getAccessToken(): Promise<string> {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: this.credentials.clientId,
        client_secret: this.credentials.clientSecret,
        refresh_token: this.credentials.refreshToken,
        grant_type: "refresh_token",
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(
        `Google rejected the refresh token (HTTP ${response.status}). ` +
          `Check GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REFRESH_TOKEN. ${detail}`,
      );
    }

    const data = (await response.json()) as { access_token?: string };
    if (!data.access_token) {
      throw new Error("Google returned no access token.");
    }
    return data.access_token;
  }

  async getReviews(filters?: ReviewFilters): Promise<Review[]> {
    const accessToken = await this.getAccessToken();
    const { accountId, locationId } = this.credentials;

    const collected: Review[] = [];
    let pageToken: string | undefined;

    // Google returns reviews in pages. Keep asking until there are no more.
    // The page cap is a safety net so a listing with thousands of reviews
    // can't hang the dashboard.
    for (let page = 0; page < 20; page++) {
      const url = new URL(
        `https://mybusiness.googleapis.com/v4/accounts/${accountId}/locations/${locationId}/reviews`,
      );
      url.searchParams.set("pageSize", "50");
      if (pageToken) url.searchParams.set("pageToken", pageToken);

      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (!response.ok) {
        const detail = await response.text();
        throw new Error(
          `Google returned HTTP ${response.status} fetching reviews. ` +
            `A 403 usually means your project hasn't been approved for the ` +
            `Business Profile APIs yet; a 404 usually means the account or ` +
            `location id is wrong. ${detail}`,
        );
      }

      const data = (await response.json()) as GoogleReviewsResponse;

      for (const raw of data.reviews ?? []) {
        const review = mapGoogleReview(raw);
        if (review) collected.push(review);
      }

      if (!data.nextPageToken) break;
      pageToken = data.nextPageToken;
    }

    // Google has no rating filter on this endpoint, so filtering and sorting
    // happen here — same behaviour as the sample provider.
    const min = filters?.minStars ?? 1;
    const max = filters?.maxStars ?? 5;

    return collected
      .filter((review) => review.rating >= min && review.rating <= max)
      .sort((a, b) => b.date.localeCompare(a.date));
  }
}

/**
 * Reads Google credentials from the environment.
 * Returns null if any are missing, so the app can fall back to sample data
 * instead of failing at startup.
 */
export function readGoogleCredentials(): GoogleCredentials | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN?.trim();
  const accountId = process.env.GOOGLE_ACCOUNT_ID?.trim();
  const locationId = process.env.GOOGLE_LOCATION_ID?.trim();

  if (!clientId || !clientSecret || !refreshToken || !accountId || !locationId) {
    return null;
  }

  return { clientId, clientSecret, refreshToken, accountId, locationId };
}
