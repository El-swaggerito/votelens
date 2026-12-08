import { parsePollingUnitCode } from "./pollingUnit";

/**
 * Validation for reminder sign-ups. Pure, so the API route stays thin and the
 * rules are tested.
 */

/** Bump this whenever the consent wording on /follow or /privacy changes. */
export const CONSENT_VERSION = "2026-12-07";

export type SubscriptionChannel = "whatsapp" | "email";

export type Subscription = {
  unitCode: string;
  channel: SubscriptionChannel;
  /** E.164 phone number for WhatsApp, lower-cased address for email. */
  contact: string;
  consentVersion: string;
};

export type SubscriptionValidation =
  | { ok: true; subscription: Subscription }
  | { ok: false; error: string };

/**
 * Normalizes a Nigerian mobile number to E.164 (+234…).
 * Accepts 0803 123 4567, 2348031234567, +234 803 123 4567 and similar.
 */
export function normalizeNigerianMobile(input: string): string | null {
  const digits = input.replace(/[\s\-().]/g, "");
  let national: string;

  if (/^\+?234\d{10}$/.test(digits)) {
    national = digits.replace(/^\+?234/, "");
  } else if (/^0\d{10}$/.test(digits)) {
    national = digits.slice(1);
  } else {
    return null;
  }

  // Nigerian mobile ranges start 70x, 80x, 81x, 90x, 91x.
  return /^[789][01]\d{8}$/.test(national) ? `+234${national}` : null;
}

export function normalizeEmail(input: string): string | null {
  const email = input.trim().toLowerCase();
  if (email.length > 254) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

export function validateSubscription(body: unknown): SubscriptionValidation {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Send the polling unit, channel and contact as JSON." };
  }

  const { unitCode, channel, contact, consent } = body as Record<string, unknown>;

  if (consent !== true) {
    return { ok: false, error: "Tick the consent box so we can store your contact." };
  }

  if (typeof unitCode !== "string") {
    return { ok: false, error: "Enter your polling unit code." };
  }
  const unit = parsePollingUnitCode(unitCode);
  if (!unit.ok) {
    return { ok: false, error: unit.error };
  }

  if (channel !== "whatsapp" && channel !== "email") {
    return { ok: false, error: "Choose WhatsApp or email." };
  }

  if (typeof contact !== "string" || !contact.trim()) {
    return { ok: false, error: channel === "whatsapp" ? "Enter your WhatsApp number." : "Enter your email address." };
  }

  const normalizedContact =
    channel === "whatsapp" ? normalizeNigerianMobile(contact) : normalizeEmail(contact);

  if (!normalizedContact) {
    return {
      ok: false,
      error:
        channel === "whatsapp"
          ? "Enter a Nigerian mobile number, for example 0803 123 4567."
          : "Enter a valid email address.",
    };
  }

  return {
    ok: true,
    subscription: {
      unitCode: unit.normalized,
      channel,
      contact: normalizedContact,
      consentVersion: CONSENT_VERSION,
    },
  };
}
