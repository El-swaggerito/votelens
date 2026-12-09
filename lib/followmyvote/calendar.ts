import { FCT_STATE_CODE } from "./pollingUnit";

/**
 * 2027 general election calendar, from INEC's revised timetable
 * (issued 26 Feb 2026 under the Electoral Act 2026) and INEC statements
 * up to 2 Dec 2026. Re-check against inecnigeria.org if INEC revises it again.
 */
export type CalendarMilestone = {
  id: string;
  /** Calendar date in Nigeria (WAT). */
  date: string;
  label: string;
};

export const ELECTION_CALENDAR: readonly CalendarMilestone[] = [
  {
    id: "certified-register",
    date: "2026-12-15",
    label: "INEC publishes the certified register of voters",
  },
  {
    id: "notice-of-poll",
    date: "2026-12-29",
    label: "INEC publishes the notice of poll",
  },
  {
    id: "presidential-campaigns-end",
    date: "2027-01-14",
    label: "Presidential and National Assembly campaigns end",
  },
  {
    id: "presidential-election",
    date: "2027-01-16",
    label: "Presidential and National Assembly elections",
  },
  {
    id: "governorship-election",
    date: "2027-02-06",
    label: "Governorship and State House of Assembly elections",
  },
];

/**
 * States whose governorship elections run off-cycle. They still vote for
 * State House of Assembly members on the general-election date.
 */
const OFF_CYCLE_GOVERNORSHIP_STATES = new Set([
  "04", // Anambra
  "06", // Bayelsa
  "12", // Edo
  "13", // Ekiti
  "16", // Imo
  "22", // Kogi
  "28", // Ondo
  "29", // Osun
]);

export type SecondBallot = "governorship-and-assembly" | "assembly-only";

/** What is on the second (6 Feb) ballot in this state; null in the FCT. */
export function secondBallotKind(stateCode: string): SecondBallot | null {
  // The FCT has no governor or state assembly.
  if (stateCode === FCT_STATE_CODE) return null;
  return OFF_CYCLE_GOVERNORSHIP_STATES.has(stateCode) ? "assembly-only" : "governorship-and-assembly";
}

/** English description of the second (6 Feb) ballot for a voter in this state. */
export function secondBallotFor(stateCode: string): string | null {
  switch (secondBallotKind(stateCode)) {
    case null:
      return null;
    case "assembly-only":
      return "State House of Assembly only (your governorship election runs off-cycle)";
    case "governorship-and-assembly":
      return "Governorship and State House of Assembly";
  }
}

const MS_PER_DAY = 86_400_000;
const WAT_OFFSET_MS = 3_600_000; // Nigeria is UTC+1 all year (no daylight saving).

function dayNumberInNigeria(instant: Date) {
  const shifted = new Date(instant.getTime() + WAT_OFFSET_MS);
  return Math.floor(
    Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) /
      MS_PER_DAY,
  );
}

function dayNumberOfDate(isoDate: string) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

/** Whole days from today (in Nigeria) to the given date. 0 = today. */
export function daysUntil(isoDate: string, now: Date = new Date()) {
  return dayNumberOfDate(isoDate) - dayNumberInNigeria(now);
}

/** The next milestone that is today or later, or null once the calendar is over. */
export function nextMilestone(now: Date = new Date()) {
  return ELECTION_CALENDAR.find((milestone) => daysUntil(milestone.date, now) >= 0) ?? null;
}

export function formatNigerianDate(isoDate: string) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}
