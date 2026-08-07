import Anthropic from "@anthropic-ai/sdk";

/**
 * Thin wrapper around the Anthropic API.
 *
 * IMPORTANT: this file must only ever be imported from server-side code
 * (files under app/api/). The API key lives in an environment variable and
 * must never reach the browser.
 */

/**
 * The model Relay uses. Sonnet is the sweet spot for this kind of short,
 * well-specified writing task: fast and cheap, plenty smart enough.
 * Change this one string to try a different model.
 */
export const MODEL = "claude-sonnet-5";

/** Thrown when generation fails, with a message that is safe to show a user. */
export class LlmError extends Error {}

interface GenerateOptions {
  /** Instructions about the role and rules — the "how". */
  system: string;
  /** The actual request, including the review data — the "what". */
  prompt: string;
  /** Ceiling on response length. These prompts ask for a paragraph or so. */
  maxTokens?: number;
}

/**
 * Sends one prompt to Claude and returns the plain-text reply.
 * Throws LlmError with a friendly message if anything goes wrong.
 */
export async function generateText({
  system,
  prompt,
  maxTokens = 600,
}: GenerateOptions): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    throw new LlmError(
      "No API key found. Copy .env.example to .env.local, add your ANTHROPIC_API_KEY, and restart the dev server.",
    );
  }

  const client = new Anthropic({ apiKey });

  let response;
  try {
    response = await client.messages.create({
      model: MODEL,
      max_tokens: maxTokens,
      // These are short, tightly-specified writing tasks, so we turn off
      // extended reasoning to keep responses fast and cheap.
      thinking: { type: "disabled" },
      system,
      messages: [{ role: "user", content: prompt }],
    });
  } catch (error) {
    // Turn SDK errors into something we're happy to show a business owner.
    if (error instanceof Anthropic.AuthenticationError) {
      throw new LlmError(
        "Your API key was rejected. Check ANTHROPIC_API_KEY in .env.local.",
      );
    }
    if (error instanceof Anthropic.RateLimitError) {
      throw new LlmError("Too many requests right now. Wait a moment and try again.");
    }
    if (error instanceof Anthropic.APIConnectionError) {
      throw new LlmError("Couldn't reach the AI service. Check your internet connection.");
    }
    console.error("[relay:llm] unexpected error", error);
    throw new LlmError("Something went wrong generating that. Please try again.");
  }

  // Claude can decline a request; there'd be no text to read if so.
  if (response.stop_reason === "refusal") {
    throw new LlmError("The AI declined to write a response for this review.");
  }

  // The response is a list of blocks; we only care about the text ones.
  const text = response.content
    .filter((block) => block.type === "text")
    .map((block) => (block as { text: string }).text)
    .join("")
    .trim();

  if (!text) {
    throw new LlmError("The AI returned an empty response. Please try again.");
  }

  return text;
}
