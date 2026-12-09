import type { CodeError } from "../pollingUnit";
import { en, type FollowText } from "./en";
import { ha } from "./ha";
import { ig } from "./ig";
import { yo } from "./yo";

/**
 * Languages for /follow. English is the reviewed original; the others are
 * drafts until a native speaker has checked them (see `reviewed`).
 */
export const LOCALES = ["en", "ha", "yo", "ig"] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_INFO: Record<Locale, { text: FollowText; reviewed: boolean }> = {
  en: { text: en, reviewed: true },
  ha: { text: ha, reviewed: false },
  yo: { text: yo, reviewed: false },
  ig: { text: ig, reviewed: false },
};

/**
 * A calendar date (YYYY-MM-DD, Nigerian) as "Sat, 16 Jan 2027" in the page's
 * language. Built from the dictionary rather than Intl: many browsers ship
 * no Hausa, Yoruba or Igbo date data and would silently fall back to English.
 */
export function formatDate(text: FollowText, isoDate: string) {
  const [year, month, day] = isoDate.split("-").map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return `${text.date.weekdays[weekday]}, ${day} ${text.date.months[month - 1]} ${year}`;
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** A rejected polling-unit code, explained in the page's language. */
export function codeErrorText(text: FollowText, error: CodeError) {
  const errors = text.unit.errors;
  switch (error.reason) {
    case "empty":
      return errors.empty;
    case "shape":
      return errors.shape;
    case "part-format":
      return errors.partFormat(error.part ?? 1, error.width ?? 2);
    case "part-zero":
      return errors.partZero(error.part ?? 1);
    case "state":
      return errors.state;
  }
}

export type { FollowText };
