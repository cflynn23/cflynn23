import { NextResponse } from "next/server";
import { reviewProvider } from "@/lib/providers/sample";
import { isNegative, type Review } from "@/lib/providers/types";
import { filtersForStars, parseStars } from "@/lib/filters";
import { computeStats } from "@/lib/stats";
import { generateText, LlmError } from "@/lib/llm";

/**
 * POST /api/summary   body: { "stars": 4 }  or  { "stars": null } for all
 *
 * Produces a 4-sentence AI summary of whatever the current star filter shows.
 * We re-fetch the reviews here rather than trusting whatever the browser sends,
 * and we do all the arithmetic in code before the prompt is written.
 */

const SYSTEM = `You write short, plain-spoken summaries of customer reviews for small business owners.

Rules you must follow exactly:
- Write EXACTLY four sentences. No more, no fewer.
- Return only those four sentences as one paragraph. No headings, bullets, labels, or preamble.
- Never invent or recalculate statistics. Use only figures given to you, exactly as written, including any decimal point.
- You are writing for the business owner. Address them directly as "you" — never "the owner" or "the business".
- Be specific about what customers actually said. Avoid vague filler like "customers are generally satisfied".
- Write in plain English, no jargon or marketing language.`;

/** Trim very long reviews so a big filter doesn't blow up the prompt. */
function formatReview(review: Review): string {
  const text = review.text.length > 400 ? `${review.text.slice(0, 400)}…` : review.text;
  return `- ${review.rating} stars, ${review.author} (${review.date}): ${text}`;
}

export async function POST(request: Request) {
  let stars: number | null = null;
  try {
    const body = await request.json();
    stars = parseStars(body?.stars);
  } catch {
    // No body, or unparseable body — treat as "All reviews".
  }

  const reviews = await reviewProvider.getReviews(filtersForStars(stars));
  const stats = computeStats(reviews);

  if (stats.total === 0) {
    return NextResponse.json({
      summary: "There are no reviews matching this filter yet, so there is nothing to summarise.",
    });
  }

  const positives = reviews.filter((review) => review.rating >= 4);
  const negatives = reviews.filter(isNegative);

  // Each sentence gets its own instruction, adapted to what this filter
  // actually contains. E.g. filtering to 5 stars only means there are no
  // negative reviews for sentence 3 to draw on.
  // One decimal place, so the summary reads "4.0" like the stat card does.
  const averageRating = stats.averageRating.toFixed(1);

  const sentenceInstructions = [
    `Sentence 1 — state this figure word for word and nothing else statistical: "${stats.percentFourPlus}% of these ${stats.total} reviews are 4 stars or higher" (the average rating is ${averageRating} out of 5, which you may also mention — write it with the decimal place exactly as shown).`,

    positives.length > 0
      ? `Sentence 2 — the main reasons customers are happy, drawn from the 4- and 5-star reviews below.`
      : `Sentence 2 — say plainly that this selection contains no 4- or 5-star reviews, so there is no positive feedback to draw on.`,

    negatives.length > 0
      ? `Sentence 3 — the single most common complaint across the ${negatives.length} negative (1-2 star) review${negatives.length === 1 ? "" : "s"} below. Name the specific problem, do not list several.`
      : `Sentence 3 — say plainly that this selection contains no negative (1-2 star) reviews, so there is no recurring complaint to report.`,

    `Sentence 4 — one concrete, practical action you recommend they take next, based on what you just described. Address them as "you", for example "Set up..." or "You could...".`,
  ].join("\n");

  const prompt = `Here are ${stats.total} customer reviews${
    stars ? ` (filtered to ${stars}-star reviews only)` : ""
  }:

${reviews.map(formatReview).join("\n")}

Pre-calculated figures — use these exactly, do not recalculate anything:
- Total reviews: ${stats.total}
- Average rating: ${averageRating} out of 5
- Percentage rated 4 stars or higher: ${stats.percentFourPlus}%
- Negative reviews (1-2 stars): ${stats.negativeCount}

Write your four sentences as follows:
${sentenceInstructions}`;

  try {
    const summary = await generateText({ system: SYSTEM, prompt, maxTokens: 500 });
    return NextResponse.json({ summary });
  } catch (error) {
    const message =
      error instanceof LlmError ? error.message : "Couldn't generate a summary. Please try again.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
