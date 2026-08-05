/**
 * Where Relay records that something meaningful happened.
 *
 * Phase 1 just logs to the server console. Later this is where a CRM
 * integration plugs in (create a task in HubSpot, log an activity in
 * Salesforce, fire a webhook) without touching any of the calling code.
 */

/** The kinds of event Relay can record. Add new members as features land. */
export type ActionEvent = {
  /** A win-back response was drafted for a negative review. */
  type: "winback_drafted";
  /** Which review the draft was for. */
  reviewId: string;
  /** Anything else worth knowing about the event. Free-form on purpose. */
  metadata?: Record<string, unknown>;
  /** ISO timestamp of when it happened. */
  occurredAt: string;
};

export interface ActionSink {
  record(event: ActionEvent): Promise<void>;
}

/** Phase 1 implementation: print it and move on. */
export class ConsoleActionSink implements ActionSink {
  async record(event: ActionEvent): Promise<void> {
    console.log("[relay:action]", JSON.stringify(event));
  }
}

/**
 * The single instance the app imports.
 * Phase 2+: swap for a CrmActionSink here and nothing else changes.
 */
export const actionSink: ActionSink = new ConsoleActionSink();
