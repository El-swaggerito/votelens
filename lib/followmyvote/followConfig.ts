import {
  DEFAULT_NEAR_AI_BASE_URL,
  DEFAULT_NEAR_AI_MODEL,
  type NearAiConfig,
} from "./sheetReader";
import type { SubscriptionChannel } from "./subscription";

/**
 * Reminder sign-ups are switched on piece by piece through environment
 * variables (see .env.example). Server-side only: these include secrets.
 */
export type FollowConfig = {
  supabase: { url: string; serviceKey: string } | null;
  /** Signs unsubscribe links and rate-limit keys. */
  tokenSecret: string | null;
  /**
   * Public address of the site, used in links we send. Taken from config,
   * never from the request's Host header, so nobody can make us email links
   * to their own domain.
   */
  siteUrl: string | null;
  email: { resendApiKey: string; from: string } | null;
  /** AI reading of result-sheet photos. */
  nearAi: NearAiConfig | null;
  /** Vercel sends it as a Bearer token on scheduled calls to the reminder job. */
  cronSecret: string | null;
};

function clean(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function readSiteUrl(value: string | undefined) {
  const raw = clean(value);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    // Plain http only for local development.
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol !== "https:" && !(local && url.protocol === "http:")) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function readFollowConfig(env: NodeJS.ProcessEnv = process.env): FollowConfig {
  const supabaseUrl = clean(env.SUPABASE_URL)?.replace(/\/+$/, "");
  const serviceKey = clean(env.SUPABASE_SERVICE_ROLE_KEY);
  const tokenSecret = clean(env.FOLLOW_TOKEN_SECRET);
  const resendApiKey = clean(env.RESEND_API_KEY);
  const from = clean(env.FOLLOW_EMAIL_FROM);
  const nearAiKey = clean(env.NEAR_AI_API_KEY);
  const cronSecret = clean(env.CRON_SECRET);

  return {
    supabase: supabaseUrl && serviceKey ? { url: supabaseUrl, serviceKey } : null,
    // A short secret would make the HMACs guessable.
    tokenSecret: tokenSecret && tokenSecret.length >= 32 ? tokenSecret : null,
    siteUrl: readSiteUrl(env.SITE_URL),
    email: resendApiKey && from ? { resendApiKey, from } : null,
    nearAi: nearAiKey
      ? {
          apiKey: nearAiKey,
          model: clean(env.NEAR_AI_VISION_MODEL) ?? DEFAULT_NEAR_AI_MODEL,
          baseUrl: DEFAULT_NEAR_AI_BASE_URL,
        }
      : null,
    // Anyone who guesses it can trigger the job (which only sends what is due).
    cronSecret: cronSecret && cronSecret.length >= 32 ? cronSecret : null,
  };
}

/**
 * Channels people can sign up on right now. WhatsApp needs a WhatsApp Business
 * sender, which isn't built yet, so it is never offered.
 */
export function availableChannels(
  config: FollowConfig,
  hasOperatorDetails: boolean,
): SubscriptionChannel[] {
  if (!hasOperatorDetails || !config.supabase || !config.tokenSecret || !config.siteUrl) {
    return [];
  }
  return config.email ? ["email"] : [];
}
