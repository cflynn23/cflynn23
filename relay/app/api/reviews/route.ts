import { NextResponse } from "next/server";
import { reviewProvider, ProviderConfigError } from "@/lib/providers";
import { filtersForStars, parseStars } from "@/lib/filters";
import { computeStats } from "@/lib/stats";

/**
 * GET /api/reviews?stars=4   (omit `stars`, or pass "all", for every review)
 *
 * Returns the filtered reviews plus the stats for that same filter, so the
 * dashboard never has to do its own maths.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const stars = parseStars(searchParams.get("stars"));

  try {
    const reviews = await reviewProvider.getReviews(filtersForStars(stars));
    return NextResponse.json({ reviews, stats: computeStats(reviews) });
  } catch (error) {
    // Reaching a real review source can fail in ways sample data never does —
    // expired tokens, unapproved API access, a wrong location id. Show the
    // reason rather than a blank page. The full detail goes to the terminal.
    console.error("[relay:reviews] provider failed", error);

    // A setup mistake names the setting to fix and is safe to show. Anything
    // else could contain response detail from Google, so it stays in the
    // terminal and the user gets a pointer to it.
    const message =
      error instanceof ProviderConfigError
        ? error.message
        : "Couldn't load reviews from the connected source. Check the terminal running the app for details.";

    return NextResponse.json({ error: message }, { status: 502 });
  }
}
