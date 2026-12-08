import type { MessageSender } from "./emailSender";
import { availableChannels, type FollowConfig } from "./followConfig";
import { alreadyActiveMessage, confirmationMessage } from "./messages";
import { validateSubscription, type SubscriptionChannel } from "./subscription";
import type { SubscriptionStore } from "./subscriptionStore";
import {
  CONFIRM_TOKEN_MAX_AGE_HOURS,
  createConfirmToken,
  hashToken,
  looksLikeConfirmToken,
  rateLimitKey,
  verifyUnsubscribeToken,
} from "./tokens";

/**
 * Double opt-in for reminders: sign up -> confirmation message -> confirm.
 * Every function returns an HTTP-shaped result so the routes stay thin, and
 * takes its store and sender as arguments so the flow is tested with fakes.
 *
 * Contacts are personal data: they never appear in a log line or a response.
 */
export type ServiceResult = {
  status: number;
  body: { ok: true; unitCode?: string } | { error: string; code?: string };
};

export type SignupDeps = {
  config: FollowConfig;
  hasOperatorDetails: boolean;
  operatorName: string;
  store: SubscriptionStore | null;
  senders: Partial<Record<SubscriptionChannel, MessageSender>>;
  log?: (message: string) => void;
};

/** Limits per fixed window. Contact limits stop the form being used to spam someone. */
export const RATE_LIMITS = {
  ip: { windowSeconds: 60 * 60, maxHits: 10 },
  contact: { windowSeconds: 24 * 60 * 60, maxHits: 3 },
} as const;

const NOT_SWITCHED_ON: ServiceResult = {
  status: 503,
  body: { error: "Reminders are not switched on yet.", code: "unavailable" },
};

const TRY_AGAIN: ServiceResult = {
  status: 500,
  body: { error: "We couldn't do that just now. Please try again." },
};

function logFailure(deps: SignupDeps, step: string, error: unknown) {
  const log = deps.log ?? ((message: string) => console.error(message));
  // Our own errors carry only a status code; never log the error object itself.
  log(`follow ${step} failed: ${error instanceof Error ? error.message : "unknown error"}`);
}

export async function startSignup(
  deps: SignupDeps,
  body: unknown,
  clientIp: string,
): Promise<ServiceResult> {
  const channels = availableChannels(deps.config, deps.hasOperatorDetails);
  const { store, config } = deps;
  if (channels.length === 0 || !store || !config.tokenSecret || !config.siteUrl) {
    return NOT_SWITCHED_ON;
  }

  const result = validateSubscription(body);
  if (!result.ok) {
    return { status: 400, body: { error: result.error } };
  }
  const subscription = result.subscription;

  const sender = deps.senders[subscription.channel];
  if (!channels.includes(subscription.channel) || !sender) {
    return {
      status: 503,
      body: {
        error: "Reminders by WhatsApp aren't available yet. Choose email instead.",
        code: "channel_unavailable",
      },
    };
  }

  try {
    const ipAllowed = await store.hitRateLimit(
      rateLimitKey("ip", clientIp, config.tokenSecret),
      RATE_LIMITS.ip.windowSeconds,
      RATE_LIMITS.ip.maxHits,
    );
    const contactAllowed =
      ipAllowed &&
      (await store.hitRateLimit(
        rateLimitKey("contact", `${subscription.channel}:${subscription.contact}`, config.tokenSecret),
        RATE_LIMITS.contact.windowSeconds,
        RATE_LIMITS.contact.maxHits,
      ));

    if (!contactAllowed) {
      return {
        status: 429,
        body: { error: "Too many sign-up attempts. Please try again later.", code: "rate_limited" },
      };
    }
  } catch (error) {
    logFailure(deps, "rate limit", error);
    return TRY_AGAIN;
  }

  const { token, hash } = createConfirmToken();
  const context = {
    unitCode: subscription.unitCode,
    operatorName: deps.operatorName,
    siteUrl: config.siteUrl,
  };

  try {
    const state = await store.startSignup(subscription, hash);
    const message =
      state === "active"
        ? alreadyActiveMessage(context)
        : confirmationMessage({
            ...context,
            confirmUrl: `${config.siteUrl}/follow/confirm?token=${token}`,
            validHours: CONFIRM_TOKEN_MAX_AGE_HOURS,
          });
    await sender.send(subscription.contact, message);
  } catch (error) {
    logFailure(deps, "sign-up", error);
    return TRY_AGAIN;
  }

  // Same answer whether or not the contact was already signed up, so this
  // endpoint can't be used to find out who is subscribed.
  return { status: 202, body: { ok: true, unitCode: subscription.unitCode } };
}

export async function confirmSignup(deps: SignupDeps, body: unknown): Promise<ServiceResult> {
  if (!deps.store) return NOT_SWITCHED_ON;

  const token = (body as { token?: unknown } | null)?.token;
  if (!looksLikeConfirmToken(token)) {
    return { status: 400, body: { error: "This confirmation link isn't valid.", code: "invalid" } };
  }

  try {
    const unitCode = await deps.store.confirmSignup(hashToken(token), CONFIRM_TOKEN_MAX_AGE_HOURS);
    if (!unitCode) {
      return {
        status: 410,
        body: {
          error: "This link has expired or was already used. Sign up again on the Follow My Vote page.",
          code: "expired",
        },
      };
    }
    return { status: 200, body: { ok: true, unitCode } };
  } catch (error) {
    logFailure(deps, "confirm", error);
    return TRY_AGAIN;
  }
}

export async function unsubscribe(deps: SignupDeps, token: unknown): Promise<ServiceResult> {
  if (!deps.store || !deps.config.tokenSecret) return NOT_SWITCHED_ON;

  const id = verifyUnsubscribeToken(token, deps.config.tokenSecret);
  if (!id) {
    return { status: 400, body: { error: "This unsubscribe link isn't valid.", code: "invalid" } };
  }

  try {
    await deps.store.deleteSubscription(id);
    return { status: 200, body: { ok: true } };
  } catch (error) {
    logFailure(deps, "unsubscribe", error);
    return TRY_AGAIN;
  }
}
