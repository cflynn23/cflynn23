/**
 * Checks that Google's review format is translated into Relay's correctly.
 *
 * Run it with:   npm run check:google
 *
 * This needs no Google account and no credentials — it runs the mapping over
 * data/google-sample-response.json, which mirrors the shape Google's API
 * returns, including the awkward cases (anonymous reviewers, reviews with no
 * text, ratings Google couldn't determine).
 *
 * It won't catch Google changing their API. It will catch us breaking the
 * mapping, which is the failure we can actually do something about.
 */
import { mapGoogleReview } from "../lib/providers/google.ts";
import raw from "../data/google-sample-response.json" with { type: "json" };

let failures = 0;

function check(description: string, actual: unknown, expected: unknown) {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a === b) {
    console.log(`  ok   ${description}`);
  } else {
    console.log(`  FAIL ${description}\n         expected ${b}\n         got      ${a}`);
    failures++;
  }
}

console.log("Mapping Google reviews into Relay's format:\n");

const mapped = raw.reviews.map(mapGoogleReview);
const kept = mapped.filter((review) => review !== null);

check("6 reviews in, 4 usable out", kept.length, 4);
check("unusable ones are dropped, not mangled", [mapped[3], mapped[4]], [null, null]);

const [first, anonymous, noComment] = kept;

check('"FIVE" becomes 5', first?.rating, 5);
check("timestamp becomes a plain date", first?.date, "2026-07-29");
check("display name is kept", first?.author, "Marcus Bell");

check("anonymous reviewer gets a readable name", anonymous?.author, "Anonymous");
check('"ONE" becomes 1', anonymous?.rating, 1);

check("star-only review keeps its rating", noComment?.rating, 4);
check("star-only review has empty text, not undefined", noComment?.text, "");
check("padded display names are trimmed", noComment?.author, "Priya Raghavan");

console.log(
  failures === 0
    ? "\nAll checks passed.\n"
    : `\n${failures} check(s) failed.\n`,
);

process.exit(failures === 0 ? 0 : 1);
