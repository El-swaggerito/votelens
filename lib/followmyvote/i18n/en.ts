import { ELECTION_CALENDAR } from "../calendar";
import type { SubscriptionChannel } from "../subscription";
import { READINESS_STEPS } from "../readiness";

/**
 * English text for the /follow page. The source of truth for the other
 * languages: each must have exactly these keys (checked by a test).
 *
 * The election dates and checklist steps keep their English wording in
 * calendar.ts and readiness.ts, next to the facts they describe.
 */
export const en = {
  languageName: "English",
  /** Month and weekday names (CLDR), so dates don't depend on the phone's language data. */
  date: {
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    weekdays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  },
  picker: { label: "Language" },
  /** Shown on every page in a translation nobody has reviewed yet. Empty for English. */
  draftNotice: "",
  /** Shown above parts of the page that are still English only. Empty for English. */
  englishOnly: "",

  hero: {
    kicker: "2027 general elections",
    title: "Follow your vote from the register to the result.",
    intro:
      "Get ready for election day, then check that the result INEC uploads for your polling unit matches the one announced at your unit. No account needed.",
  },

  countdown: {
    today: "Today",
    tomorrow: "Tomorrow",
    inDays: (days: number) => `In ${days} days`,
    complete: "The 2027 general election calendar is complete.",
    loading: "Loading the calendar…",
    source: "Dates from INEC's revised timetable for the 2027 general elections.",
  },

  milestones: Object.fromEntries(
    ELECTION_CALENDAR.map((milestone) => [milestone.id, milestone.label]),
  ) as Record<string, string>,

  unit: {
    yourUnit: "Your polling unit",
    change: "Change unit",
    wardCode: "Ward code",
    lgaCode: "LGA code",
    state: "State",
    whatYouVoteFor: "What you vote for here",
    firstBallot: "President and National Assembly",
    secondBallot: {
      "governorship-and-assembly": "Governorship and State House of Assembly",
      "assembly-only": "State House of Assembly only (your governorship election runs off-cycle)",
      none: "No election in the FCT on this date",
    },
    step: "Step 1",
    enterTitle: "Enter your polling unit code",
    helpBefore: "It is on your PVC and in your result on ",
    helpLink: "INEC's voter verification portal",
    helpAfter: ". We only keep the code, in this browser.",
    inputLabel: "Polling unit code",
    placeholder: "e.g. 24/09/05/011",
    submit: "Follow this unit",
    errors: {
      empty: "Enter your polling unit code.",
      shape:
        "A polling unit code has four parts: state, LGA, ward and unit (for example 24/09/05/011).",
      partFormat: (part: number, width: number) =>
        `Part ${part} of the code should be a number of up to ${width} digits.`,
      partZero: (part: number) => `Part ${part} of the code cannot be zero.`,
      state: "The first part of the code should be a state number from 01 to 37.",
    },
  },

  checklist: {
    step: "Step 2",
    title: "Your voting checklist",
    progress: (done: number, total: number) => `${done} of ${total} done`,
    progressLabel: "Checklist progress",
    phases: {
      before: "Before election day",
      "election-day": "On election day",
      after: "After the count",
    },
    steps: Object.fromEntries(
      READINESS_STEPS.map((step) => [
        step.id,
        { title: step.title, detail: step.detail, link: step.link?.label ?? "" },
      ]),
    ) as Record<string, { title: string; detail: string; link: string }>,
  },

  collationCard: {
    step: "Step 4 · at collation",
    title: "Check your ward's total",
    body: "Polling-unit results are added up at the ward collation centre. INEC will not publish ward totals on IReV in 2027, so compare the totals announced at the centre with your ward's polling-unit sheets on IReV.",
    cta: "Check a ward total",
    englishOnlyPage: "",
  },

  alerts: {
    optional: "Optional",
    title: "Get reminders for your unit",
    intro: "A reminder before each key date, and a message when your unit's result needs checking.",
    off: "Reminders aren't switched on yet. Everything else on this page works without them.",
    needUnit: "Enter your polling unit code in step 1 first.",
    doneTitle: (channel: SubscriptionChannel, unitCode: string) =>
      `Check your ${channel === "email" ? "email" : "WhatsApp"} to confirm reminders for ${unitCode}.`,
    doneBody:
      "Nothing is sent until you press the link in that message. It works for 48 hours. If it doesn't arrive, check your spam folder.",
    channelLegend: "How should we reach you?",
    contactLabel: { whatsapp: "WhatsApp number", email: "Email address" },
    consentBefore:
      "I agree that VoteLens can store this contact with my polling unit code to send me election reminders, as described in the ",
    consentLink: "privacy notice",
    consentAfter: ".",
    emailsInEnglish: "",
    sending: "Sending…",
    submit: "Send me a confirmation link",
    errors: {
      generic: "Something went wrong. Please try again.",
      network: "We couldn't reach VoteLens. Check your connection and try again.",
      rateLimited: "Too many sign-up attempts. Please try again later.",
      invalid: "Check the details you entered and try again.",
    },
  },

  footer:
    "VoteLens is an independent civic project and is not affiliated with INEC. Official information comes from INEC; use the INEC links on this page to confirm anything important.",
};

export type FollowText = typeof en;
