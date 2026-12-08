import { SITE_OPERATOR, hasOperatorDetails } from "../site";
import { createResendSender } from "./emailSender";
import { readFollowConfig } from "./followConfig";
import type { SignupDeps } from "./signupService";
import { createSupabaseStore } from "./subscriptionStore";

/** Wires the sign-up service to the real store and sender. Server-side only. */
export function getSignupDeps(env: NodeJS.ProcessEnv = process.env): SignupDeps {
  const config = readFollowConfig(env);
  return {
    config,
    hasOperatorDetails,
    operatorName: SITE_OPERATOR.name,
    store: config.supabase ? createSupabaseStore(config.supabase) : null,
    senders: config.email ? { email: createResendSender(config.email) } : {},
  };
}

/**
 * Best-effort client IP for rate limiting. On Vercel the platform sets
 * x-forwarded-for, and its first entry is the client. Elsewhere this header
 * can be spoofed, which only weakens the per-IP limit; the per-contact limit
 * still protects the people being signed up.
 */
export function clientIpFrom(headers: Headers) {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}

const MAX_BODY_CHARS = 2_000;

/** Reads a small JSON body. Returns undefined for anything too large or not JSON. */
export async function readSmallJson(request: Request): Promise<unknown> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_CHARS) return undefined;
  const raw = await request.text();
  if (raw.length > MAX_BODY_CHARS) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}
