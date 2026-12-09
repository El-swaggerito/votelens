import type { Subscription } from "./subscription";

/**
 * Where reminder sign-ups are stored. Server-side only: it uses the Supabase
 * service-role key, which must never reach the browser.
 *
 * Talks to Supabase's REST endpoint (PostgREST) directly, so no client library
 * is needed. The functions it calls are defined in
 * supabase/migrations/20261208000000_follow_double_opt_in.sql.
 */
export type SignupState = "pending" | "active";

export type SubscriptionStore = {
  /** Counts one attempt for `key`; false once the limit for the window is passed. */
  hitRateLimit(key: string, windowSeconds: number, maxHits: number): Promise<boolean>;
  /** Stores a pending sign-up, or reports that it is already active. */
  startSignup(subscription: Subscription, confirmTokenHash: string): Promise<SignupState>;
  /** Activates the sign-up for this token. Returns its unit code, or null. */
  confirmSignup(confirmTokenHash: string, maxAgeHours: number): Promise<string | null>;
  /** Deletes a sign-up. Deleting one that no longer exists is not an error. */
  deleteSubscription(id: string): Promise<void>;
};

/** One active sign-up claimed for a reminder. */
export type ReminderRecipient = { subscriptionId: string; unitCode: string; contact: string };

/** What the reminder job needs (supabase/migrations/20261209000000_follow_reminders.sql). */
export type ReminderStore = {
  /** Marks up to `limit` sign-ups as having this reminder and returns them. */
  claimReminders(reminderId: string, channel: string, limit: number): Promise<ReminderRecipient[]>;
  /** Undoes claims whose message wasn't sent, so a later run retries them. */
  releaseReminders(reminderId: string, subscriptionIds: string[]): Promise<void>;
};

export class StoreError extends Error {
  constructor(operation: string, status: number) {
    // Status only: a response body could echo a contact back into our logs.
    super(`Supabase ${operation} failed with status ${status}`);
    this.name = "StoreError";
  }
}

export function createSupabaseStore(config: {
  url: string;
  serviceKey: string;
}): SubscriptionStore & ReminderStore {
  const headers = {
    apikey: config.serviceKey,
    Authorization: `Bearer ${config.serviceKey}`,
    "Content-Type": "application/json",
  };

  async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
    const response = await fetch(`${config.url}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers,
      body: JSON.stringify(args),
      cache: "no-store",
    });
    if (!response.ok) throw new StoreError(name, response.status);
    return (await response.json()) as T;
  }

  return {
    async hitRateLimit(key, windowSeconds, maxHits) {
      const allowed = await rpc<boolean>("follow_rate_limit_hit", {
        p_key: key,
        p_window_seconds: windowSeconds,
        p_max_hits: maxHits,
      });
      return allowed === true;
    },

    async startSignup(subscription, confirmTokenHash) {
      const state = await rpc<string>("follow_start_signup", {
        p_unit_code: subscription.unitCode,
        p_channel: subscription.channel,
        p_contact: subscription.contact,
        p_consent_version: subscription.consentVersion,
        p_confirm_token_hash: confirmTokenHash,
      });
      if (state !== "pending" && state !== "active") {
        throw new Error("Unexpected sign-up state from Supabase");
      }
      return state;
    },

    async confirmSignup(confirmTokenHash, maxAgeHours) {
      const unitCode = await rpc<string | null>("follow_confirm_signup", {
        p_confirm_token_hash: confirmTokenHash,
        p_max_age_hours: maxAgeHours,
      });
      return typeof unitCode === "string" ? unitCode : null;
    },

    async claimReminders(reminderId, channel, limit) {
      const rows = await rpc<unknown>("follow_claim_reminders", {
        p_reminder_id: reminderId,
        p_channel: channel,
        p_limit: limit,
      });
      if (!Array.isArray(rows)) throw new Error("Unexpected reminder claim from Supabase");
      return rows.flatMap((row: Record<string, unknown>) =>
        typeof row?.subscription_id === "string" &&
        typeof row.unit_code === "string" &&
        typeof row.contact === "string"
          ? [{ subscriptionId: row.subscription_id, unitCode: row.unit_code, contact: row.contact }]
          : [],
      );
    },

    async releaseReminders(reminderId, subscriptionIds) {
      if (subscriptionIds.length === 0) return;
      const response = await fetch(`${config.url}/rest/v1/rpc/follow_release_reminders`, {
        method: "POST",
        headers,
        body: JSON.stringify({ p_reminder_id: reminderId, p_subscription_ids: subscriptionIds }),
        cache: "no-store",
      });
      // A void function answers 204 (or 200 with null): don't parse the body.
      if (!response.ok) throw new StoreError("follow_release_reminders", response.status);
    },

    async deleteSubscription(id) {
      const response = await fetch(
        `${config.url}/rest/v1/follow_subscriptions?id=eq.${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          headers: { ...headers, Prefer: "return=minimal" },
          cache: "no-store",
        },
      );
      if (!response.ok) throw new StoreError("delete", response.status);
    },
  };
}
