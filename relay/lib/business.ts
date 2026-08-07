/**
 * Who the business is. Used to make win-back drafts specific — so a reply can
 * say "call me on 021 555 0123" instead of a vague "please get in touch".
 *
 * These come from environment variables rather than a committed file so real
 * contact details never end up in git. All three are optional: if they're not
 * set the app still works, the drafts are just less specific.
 *
 * Server-side only (it reads process.env).
 */
export interface BusinessProfile {
  /** Trading name, e.g. "Flynn & Co". */
  name: string | null;
  /** The owner's first name, used to sign off drafts. */
  ownerName: string | null;
  /**
   * How a customer should reach the owner, written as you'd want it to appear
   * in a reply — e.g. "call or text me on 021 555 0123" or
   * "email me at connor@example.com".
   */
  contact: string | null;
}

/** Treats empty or whitespace-only environment variables as "not set". */
function read(name: string): string | null {
  const value = process.env[name]?.trim();
  return value ? value : null;
}

export function getBusinessProfile(): BusinessProfile {
  return {
    name: read("RELAY_BUSINESS_NAME"),
    ownerName: read("RELAY_OWNER_NAME"),
    contact: read("RELAY_CONTACT_METHOD"),
  };
}
