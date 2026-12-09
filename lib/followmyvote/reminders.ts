import { daysUntil, formatNigerianDate, secondBallotFor } from "./calendar";
import { parsePollingUnitCode } from "./pollingUnit";

/**
 * Which reminders people who confirmed a sign-up get, and when.
 *
 * Deliberately few: five messages across the whole election, each tied to an
 * INEC date in calendar.ts and each about something the voter can do that day.
 * A reminder is sent on `sendOn` or, if the daily job missed that day, up to
 * `lastDay`; after that it is stale and skipped.
 */
export type ReminderId =
  | "register-check"
  | "presidential-eve"
  | "presidential-result"
  | "governorship-eve"
  | "governorship-result";

export type Reminder = {
  id: ReminderId;
  /** First day (in Nigeria) the reminder may go out. */
  sendOn: string;
  /** Last day it is still useful. */
  lastDay: string;
  /** The election it is about, if any; used in the wording. */
  electionDate?: string;
  /** Whether a voter at this unit should get it (the FCT has no 6 Feb election). */
  appliesTo(unitCode: string): boolean;
};

const everyone = () => true;
const votesOnSecondBallot = (unitCode: string) => {
  const parsed = parsePollingUnitCode(unitCode);
  return parsed.ok && secondBallotFor(parsed.code.state) !== null;
};

export const REMINDERS: readonly Reminder[] = [
  {
    id: "register-check",
    sendOn: "2026-12-15",
    lastDay: "2026-12-28",
    appliesTo: everyone,
  },
  {
    id: "presidential-eve",
    sendOn: "2027-01-14",
    lastDay: "2027-01-15",
    electionDate: "2027-01-16",
    appliesTo: everyone,
  },
  {
    id: "presidential-result",
    sendOn: "2027-01-17",
    lastDay: "2027-01-23",
    electionDate: "2027-01-16",
    appliesTo: everyone,
  },
  {
    id: "governorship-eve",
    sendOn: "2027-02-04",
    lastDay: "2027-02-05",
    electionDate: "2027-02-06",
    appliesTo: votesOnSecondBallot,
  },
  {
    id: "governorship-result",
    sendOn: "2027-02-07",
    lastDay: "2027-02-13",
    electionDate: "2027-02-06",
    appliesTo: votesOnSecondBallot,
  },
];

/** Reminders whose sending window includes today (in Nigeria). */
export function dueReminders(now: Date = new Date()): Reminder[] {
  return REMINDERS.filter(
    (reminder) => daysUntil(reminder.sendOn, now) <= 0 && daysUntil(reminder.lastDay, now) >= 0,
  );
}

export function electionDayLabel(reminder: Reminder) {
  return reminder.electionDate ? formatNigerianDate(reminder.electionDate) : null;
}
