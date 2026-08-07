import { NextResponse } from "next/server";
import { reviewProvider } from "@/lib/providers/sample";
import { isNegative } from "@/lib/providers/types";
import { generateText, LlmError } from "@/lib/llm";
import { actionSink } from "@/lib/actions/sink";
import { getBusinessProfile, type BusinessProfile } from "@/lib/business";

/**
 * POST /api/winback   body: { "reviewId": "r-004" }
 *
 * Drafts a personalised public response to one negative review, and records a
 * "winback_drafted" event through the ActionSink.
 *
 * We look the review up through the provider rather than trusting review text
 * sent from the browser — the browser can't be relied on to send the real thing.
 */

/**
 * The rules are mostly fixed, but how the reply invites contact and signs off
 * depends on what the owner has told us about their business (see lib/business.ts).
 * Nothing is invented: if we don't have a phone number, the draft doesn't
 * pretend to have one.
 */
function buildSystem(profile: BusinessProfile): string {
  const contactRule = profile.contact
    ? `- Invite them to get in touch, using this wording for the contact details exactly as written: "${profile.contact}".`
    : `- Invite them to contact the owner directly, without naming a specific phone number or email address.`;

  const signOffRule = profile.ownerName
    ? `- End with a sign-off on its own final line, exactly: "— ${profile.ownerName}${
        profile.name ? `, ${profile.name}` : ""
      }".`
    : `- Do not add a signature or sign-off.`;

  return `You draft public replies to negative customer reviews, written in the first person as${
    profile.name ? ` the owner of ${profile.name}` : " the business owner"
  }.

Rules:
- 80 to 120 words, not counting any sign-off.
- Acknowledge the customer by first name and name their specific complaint in your own words, so it is obvious you read the review.
- Apologise once, sincerely and briefly. Do not grovel, do not repeat the apology, and do not be defensive or make excuses.
- Offer one concrete way to put it right (for example: reviewing what happened, arranging a return visit, correcting the invoice).
${contactRule}
- NEVER invent a phone number, email address, website, or opening hours. Use only details given to you above.
- Make no promises you cannot keep. Never offer a discount, refund, credit, or freebie. A general "we'd like to make this right" is fine.
- Warm, professional, human. No corporate jargon, no marketing language, no emoji.
${signOffRule}
- Return only the reply text. No subject line, no placeholders in square brackets, no notes or commentary.`;
}

export async function POST(request: Request) {
  let reviewId: unknown;
  try {
    const body = await request.json();
    reviewId = body?.reviewId;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (typeof reviewId !== "string" || !reviewId) {
    return NextResponse.json({ error: "A reviewId is required." }, { status: 400 });
  }

  const review = (await reviewProvider.getReviews()).find((r) => r.id === reviewId);

  if (!review) {
    return NextResponse.json({ error: "That review no longer exists." }, { status: 404 });
  }

  if (!isNegative(review)) {
    return NextResponse.json(
      { error: "Win-back drafts are only for 1- and 2-star reviews." },
      { status: 400 },
    );
  }

  const prompt = `Draft a reply to this review.

Reviewer: ${review.author}
Rating: ${review.rating} out of 5 stars
Date: ${review.date}
Review: "${review.text}"`;

  try {
    const draft = await generateText({
      system: buildSystem(getBusinessProfile()),
      prompt,
      maxTokens: 400,
    });

    // This is the hook a CRM integration will hang off in a later phase.
    await actionSink.record({
      type: "winback_drafted",
      reviewId: review.id,
      metadata: { author: review.author, rating: review.rating },
      occurredAt: new Date().toISOString(),
    });

    return NextResponse.json({ draft });
  } catch (error) {
    const message =
      error instanceof LlmError ? error.message : "Couldn't draft a response. Please try again.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
