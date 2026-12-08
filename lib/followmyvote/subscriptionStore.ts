import type { Subscription } from "./subscription";

/**
 * Where reminder sign-ups are stored. Server-side only: it reads the Supabase
 * service-role key, which must never reach the browser.
 *
 * Uses Supabase's REST endpoint (PostgREST) directly so no client library is
 * needed. Configure with SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY, and create
 * the table with supabase/migrations/20261207000000_follow_subscriptions.sql.
 */
export type SubscriptionStore = {
  save(subscription: Subscription): Promise<void>;
};

export class StoreNotConfiguredError extends Error {
  constructor() {
    super("Reminder storage is not configured.");
    this.name = "StoreNotConfiguredError";
  }
}

export function getSubscriptionStore(env: NodeJS.ProcessEnv = process.env): SubscriptionStore {
  const url = env.SUPABASE_URL?.replace(/\/+$/, "");
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return {
      async save() {
        throw new StoreNotConfiguredError();
      },
    };
  }

  return {
    async save(subscription) {
      const response = await fetch(
        `${url}/rest/v1/follow_subscriptions?on_conflict=unit_code,channel,contact`,
        {
          method: "POST",
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            "Content-Type": "application/json",
            // Signing up twice for the same unit is not an error.
            Prefer: "resolution=ignore-duplicates,return=minimal",
          },
          body: JSON.stringify({
            unit_code: subscription.unitCode,
            channel: subscription.channel,
            contact: subscription.contact,
            consent_version: subscription.consentVersion,
          }),
          cache: "no-store",
        },
      );

      if (!response.ok) {
        // Status only: the response body could echo the contact back.
        throw new Error(`Supabase insert failed with status ${response.status}`);
      }
    },
  };
}
