import { NextResponse } from "next/server";
import { reviewProvider } from "@/lib/providers/sample";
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

  const reviews = await reviewProvider.getReviews(filtersForStars(stars));

  return NextResponse.json({ reviews, stats: computeStats(reviews) });
}
