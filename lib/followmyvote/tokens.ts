import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Tokens for confirming and stopping reminders. Server-side only.
 *
 * - Confirmation tokens are random and single-use. Only their SHA-256 hash is
 *   stored, so a database leak can't be used to confirm anyone.
 * - Unsubscribe tokens are `<subscription id>.<HMAC of the id>`. They need no
 *   storage, so the reminder sender can put a working "stop" link in every
 *   message without the database holding a usable secret.
 * - Rate-limit keys are HMACs too, so IP addresses and contacts are never
 *   stored in the counter table.
 */

/** How long a confirmation link works. */
export const CONFIRM_TOKEN_MAX_AGE_HOURS = 48;

export function createConfirmToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Cheap shape check before touching the database. */
export function looksLikeConfirmToken(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);
}

function hmac(secret: string, purpose: string, value: string) {
  return createHmac("sha256", secret).update(`${purpose}:${value}`).digest("base64url");
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export function createUnsubscribeToken(subscriptionId: string, secret: string) {
  return `${subscriptionId}.${hmac(secret, "unsubscribe", subscriptionId)}`;
}

/** Returns the subscription id if the token is genuine, otherwise null. */
export function verifyUnsubscribeToken(token: unknown, secret: string): string | null {
  if (typeof token !== "string" || token.length > 200) return null;
  const [id, signature, ...rest] = token.split(".");
  if (rest.length > 0 || !id || !signature || !UUID.test(id)) return null;

  const expected = Buffer.from(hmac(secret, "unsubscribe", id));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given) ? id : null;
}

export function rateLimitKey(kind: "ip" | "contact", value: string, secret: string) {
  return `${kind}:${hmac(secret, "rate-limit", value)}`;
}
