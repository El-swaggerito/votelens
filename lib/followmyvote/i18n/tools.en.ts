import type { CollationError } from "../collationForm";
import type { CollationLevel, IssueDetail, NumericField, ResultSource } from "../integrity";

/**
 * English text for the two checking tools (result check, ward check) and
 * their messages. Merged into `en` in en.ts; each language has one of these.
 *
 * `checks.issue` must say exactly what integrity.ts puts in `issue.message`
 * (a test compares them), so the English page reads the same either way.
 */
type IssueTexts = { [K in IssueDetail["kind"]]: (detail: Extract<IssueDetail, { kind: K }>) => string };
type ErrorTexts = {
  [K in Exclude<CollationError["kind"], "ward" | "unit-bad-code">]: (
    error: Extract<CollationError, { kind: K }>,
  ) => string;
};

const list = (items: string[]) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

const fields: Record<NumericField, string> = {
  registeredVoters: "registered voters",
  accreditedVoters: "accredited voters",
  rejectedVotes: "rejected votes",
  totalValidVotes: "total valid votes",
  totalVotesCast: "total votes cast",
};
const sources: Record<ResultSource, string> = {
  irev: "IReV upload",
  "pu-poster": "sheet posted at the unit",
  "agent-copy": "party agent's copy",
  announced: "announced figures",
  other: "other record",
};
const levels: Record<CollationLevel, string> = { ward: "ward", lga: "lga", state: "state" };
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const issue: IssueTexts = {
  "invalid-field": (d) => `The ${fields[d.field]} figure must be a whole number of zero or more.`,
  "invalid-party": (d) => `The figure for ${d.party} must be a whole number of zero or more.`,
  "no-votes": () => "No party figures were entered, so the sheet cannot be checked.",
  "sheet-partial": (d) =>
    `No figure was entered for ${list(d.parties)}, so the totals could only be partly checked.`,
  "valid-total": (d) =>
    d.lowerBound
      ? `The party figures entered already add up to ${d.sum}, more than the ${d.total} total valid votes on the sheet.`
      : `The party figures add up to ${d.sum}, but the sheet says total valid votes is ${d.total}.`,
  "cast-total": (d) =>
    d.lowerBound
      ? `Valid votes entered (${d.valid}) plus rejected votes (${d.rejected}) already make ${d.sum}, more than the ${d.total} total votes cast on the sheet.`
      : `Valid votes (${d.valid}) plus rejected votes (${d.rejected}) make ${d.sum}, but the sheet says total votes cast is ${d.total}.`,
  overvoting: (d) =>
    `${d.lowerBound ? "At least " : ""}${d.cast} votes were cast but only ${d.accredited} voters were accredited. Votes cast must not exceed accredited voters.`,
  "accredited-over-registered": (d) =>
    `${d.accredited} voters were accredited but only ${d.registered} are registered at this unit.`,
  "party-mismatch": (d) =>
    `${d.party}: ${d.expected} on the ${sources[d.reference]}, ${d.actual} on the ${sources[d.candidate]}.`,
  "field-mismatch": (d) =>
    `${capitalize(fields[d.field])}: ${d.expected} on the ${sources[d.reference]}, ${d.actual} on the ${sources[d.candidate]}.`,
  "compare-unread": (d) =>
    `${list(d.parties)} could not be compared: a figure was left blank on one of the records.`,
  coverage: (d) =>
    `Only ${d.counted} of ${d.expected} units are included, so higher announced figures may come from units not yet seen.`,
  "collation-below": (d) =>
    `${d.party}: the announced ${levels[d.level]} total (${d.announced}) is lower than the ${d.sum} votes in the units counted${d.final ? "" : " so far"}.`,
  "collation-above": (d) =>
    `${d.party}: the announced ${levels[d.level]} total (${d.announced}) is higher than the ${d.sum} votes in the units counted${d.final ? "" : " so far"}.`,
  "collation-unit-blank": (d) =>
    `${d.party}: ${d.units === 1 ? "1 unit has" : `${d.units} units have`} no figure, so its total was only partly checked.`,
  "collation-not-entered": (d) =>
    `No announced figure was entered for ${list(d.parties)}, so ${d.parties.length === 1 ? "it was" : "they were"} not checked.`,
};

const collationErrors: ErrorTexts = {
  "no-party": () => "Add at least one party.",
  "unnamed-party": (e) =>
    `Give party row ${list(e.rows.map(String))} a name, or clear its figures.`,
  "duplicate-party": (e) => `Each party should be listed once (${e.parties.join(", ")} appears twice).`,
  "bad-announced": () => "Some announced figures aren't whole numbers.",
  "no-announced": () => "Enter at least one announced ward figure.",
  "no-units": () => "Add at least one polling unit.",
  "unit-no-code": (e) => `Polling unit ${e.unit} needs its code.`,
  "unit-other-ward": (e) => `Polling unit ${e.code} isn't in ward ${e.ward}.`,
  "unit-twice": (e) => `Polling unit ${e.code} is entered twice (${e.first} and ${e.second}).`,
  "unit-bad-number": (e) => `Polling unit ${e.unit} has figures that aren't whole numbers.`,
  "unit-empty": (e) => `Polling unit ${e.unit} has no figures yet.`,
  "expected-bad": () => "The number of polling units in the ward should be a whole number above 0.",
  "expected-too-few": (e) =>
    `You entered ${e.entered} polling units, more than the ${e.expected} you said the ward has.`,
};

export const enTools = {
  checks: {
    fieldTitles: {
      registeredVoters: "Registered voters",
      accreditedVoters: "Accredited voters",
      rejectedVotes: "Rejected votes",
      totalValidVotes: "Total valid votes",
      totalVotesCast: "Total votes cast",
    } as Record<NumericField, string>,
    issue,
  },

  /** Sharing and the AI-filled lock, shared by both tools. */
  common: {
    share: "Share on WhatsApp",
    aiPending: (boxes: number) =>
      boxes === 1
        ? "1 box filled in by AI is still highlighted."
        : `${boxes} boxes filled in by AI are still highlighted.`,
    aiUnreadable: (figures: number) =>
      figures === 1
        ? "1 figure couldn't be read clearly and was left blank."
        : `${figures} figures couldn't be read clearly and were left blank.`,
    party: "Party",
    partyN: (n: number) => `Party ${n}`,
    partyNameAria: (n: number) => `Party ${n} name`,
  },

  photo: {
    reading: "Reading the photo…",
    errors: {
      open: "We couldn't open that photo. Try another one, or type the figures in.",
      network: "We couldn't reach VoteLens. Check your connection, or type the figures in.",
      notSheet: "That photo doesn't look like a result sheet. Try a clearer photo of the whole form.",
      unreadable:
        "We couldn't read the figures from that photo. Try a sharper, straight-on photo, or type them in.",
      rateLimited: "Too many photos for now. Type the figures in, or try again later.",
      tooBig: "That photo is too large. Try another one, or type the figures in.",
      generic: "We couldn't read that photo. Type the figures in instead.",
    },
  },

  resultCheck: {
    step: "Step 3 · after the count",
    title: "Check your unit's result",
    introBefore: "Copy the figures from the Form EC8A posted at your unit, and from your unit's sheet on ",
    introLink: "INEC's IReV portal",
    introAfter:
      ". Leave blank anything you can't read: a blank is skipped, not counted as zero. Type 0 for a party that got no votes.",
    privacyPhoto:
      "Typed figures stay on your device. If you use a photo, it is sent to our AI provider to read and is not stored.",
    privacyNoPhoto: "The figures stay on your device.",
    photoTitle: "Save typing: let AI read a photo of each sheet",
    photoPoster: "Photo of the sheet at your unit",
    photoIrev: "Photo or screenshot from IReV",
    aiRead: (figures: number, side: "poster" | "irev") =>
      `AI read ${figures} figures from the ${side === "poster" ? "sheet at your unit" : "IReV sheet"}.`,
    aiHighlighted:
      "They're highlighted. Compare each one with the sheet and correct any mistakes before you check.",
    aiTypeIn: "Type in anything you can read.",
    aiOtherUnit: (shown: string, yours: string | null) =>
      `This sheet shows polling unit ${shown}, not your unit ${yours ?? ""}. Make sure it's the right sheet.`,
    columns: { poster: "At your unit", irev: "On IReV" },
    votesAria: { poster: (n: number) => `Party ${n} votes at your unit`, irev: (n: number) => `Party ${n} votes on IReV` },
    fieldAria: { poster: (label: string) => `${label} at your unit`, irev: (label: string) => `${label} on IReV` },
    addParty: "+ Add a party",
    totalsTitle: "Totals on the sheet",
    check: "Check the figures",
    clear: "Clear",
    formErrors: {
      unnamed: (rows: number[]) => `Add the party name for row ${rows.join(", ")}, or clear its figures.`,
      empty: "Enter at least one party and its votes.",
    },
    verdicts: {
      match: "Both records match and add up.",
      matchPartial: "Every figure you could compare matches, and nothing fails to add up.",
      mismatch: "The two records do not match.",
      sheetProblem: "The records match each other, but the figures do not add up.",
      invalid: "Some figures aren't whole numbers. Fix them and check again.",
      posterGood: "The sheet from your unit adds up. Enter the IReV figures when they appear to compare.",
      posterBad: "The sheet from your unit does not add up.",
      irevGood: "The IReV upload adds up. Enter the figures announced at your unit to compare.",
      irevBad: "The IReV upload does not add up.",
    },
    lists: {
      comparison: "Differences between the two records",
      poster: "Problems on the sheet from your unit",
      irev: "Problems on the IReV upload",
      notes: "Not checked",
    },
    advice:
      "Check that you copied each figure correctly first. If the difference is real, keep your photo of the posted sheet and share it with an accredited observer group.",
    aiPendingAfter: "Compare them with the sheet before you trust or share this result.",
    aiConfirm: "I've checked them against the sheet",
    shareTitle: (unitCode: string | null) =>
      `VoteLens result check${unitCode ? ` for polling unit ${unitCode}` : ""}:`,
    shareCta: (url: string) => `Check your own unit: ${url}`,
  },

  collation: {
    kicker: "Step 4 · at collation",
    title: "Check your ward's total",
    introBefore:
      "At the ward collation centre, the results of every polling unit in the ward are added up and announced. Enter the announced ward totals, then each unit's figures from ",
    introLink: "INEC's IReV portal",
    introAfter: ", and VoteLens adds the units up for you.",
    storage:
      "Leave blank anything you don't have: a blank is skipped, not counted as zero. What you type is saved on this device only, so you can come back as more units appear on IReV.",
    photoPrivacy: "If you use a photo, it is sent to our AI provider to read and is not stored.",
    wardTitle: "1. Which ward",
    wardCode: "Ward code",
    wardPlaceholder: "e.g. 24/09/05",
    wardHint: "The first three parts of a polling unit code",
    wardErrors: {
      empty: "Enter the ward code.",
      shape:
        "A ward code has three parts: state, LGA and ward (the first three parts of a polling unit code, for example 24/09/05).",
    },
    expectedUnits: "Polling units in the ward (if you know)",
    announcedTitle: "2. Totals announced for the ward",
    announcedHelp: "As announced at the collation centre (Form EC8B), party by party.",
    announcedColumn: "Announced",
    announcedAria: (party: string) => `${party} announced ward total`,
    unitsTitle: "3. Each polling unit's result",
    unitsHelp: "From each unit's sheet (Form EC8A) on IReV. Type 0 for a party that got no votes.",
    photoTitle: "Save typing: let AI read each unit's sheet",
    photoButton: "Add a unit from a photo or screenshot",
    aiRead: (figures: number, unitCode: string | null) =>
      `AI read ${figures} figures${unitCode ? ` for polling unit ${unitCode}` : ""}.`,
    aiHighlighted: "They're highlighted. Compare each one with the sheet and correct any mistakes.",
    aiNoCode: "The unit code couldn't be read. Type it in from the sheet.",
    aiOtherWard: "This sheet is from another ward. Remove it, or check the ward code.",
    unitCode: (n: number) => `Polling unit ${n} code`,
    unitPlaceholder: "e.g. 24/09/05/011",
    remove: "Remove",
    removeAria: (n: number) => `Remove polling unit ${n}`,
    namePartiesFirst: "Add the party names in step 2 first.",
    unitVotesAria: (party: string, n: number) => `${party} votes at polling unit ${n}`,
    addUnit: "+ Add a polling unit",
    check: "Check the ward total",
    startOver: "Start over",
    fixFirst: "Fix these first:",
    unitCodeError: (unit: number, reason: string) => `Polling unit ${unit}: ${reason}`,
    errors: collationErrors,
    verdicts: {
      bad: "The announced ward totals don't match the polling units.",
      warning: "Some announced totals are higher than the polling units entered so far.",
      good: (units: number) =>
        `The announced ward totals match the ${units === 1 ? "1 polling unit" : `${units} polling units`} entered.`,
    },
    table: { announced: "Announced", sum: "Units add up to", difference: "Difference" },
    problems: "What doesn't add up",
    notes: "Not fully checked",
    coverage: {
      complete: (units: number) =>
        units === 1 ? "The ward's only polling unit is included." : `All ${units} polling units in the ward are included.`,
      partial: (counted: number, expected: number) =>
        `${counted} of the ward's ${expected} polling units are included.`,
      unknown:
        "Add every polling unit in the ward for a full check. If you know how many there are, enter the number above.",
    },
    advice:
      "Check that you copied each figure correctly, and that no unit is missing or entered twice. If the difference is real, keep your notes and photos and share them with an accredited observer group.",
    aiPendingAfter: "Compare them with the sheets before you trust or share this result.",
    aiConfirm: "I've checked them against the sheets",
    shareTitle: (ward: string) => `VoteLens ward collation check for ward ${ward}:`,
    shareCta: (url: string) => `Check your own ward: ${url}`,
    footer:
      "VoteLens is an independent civic project and is not affiliated with INEC. A difference here is a reason to look closer, not proof of fraud: check your figures first.",
    back: "Back to Follow My Vote",
  },
};

export type ToolsText = typeof enTools;
