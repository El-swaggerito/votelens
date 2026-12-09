/**
 * Result-sheet integrity checks.
 *
 * Three questions a voter (or journalist) can answer with figures they can see:
 *  1. Does a single result sheet add up?            -> checkResultSheet
 *  2. Do two records of the same unit agree?        -> compareResultSheets
 *     (e.g. the EC8A posted at the unit vs the image on IReV)
 *  3. Does an announced ward/LGA total match the units under it? -> checkCollation
 *
 * The functions are pure so they can run in the browser, on the server, or in a
 * batch job over scraped data, and so every rule is covered by tests.
 */

export type ResultSource = "irev" | "pu-poster" | "agent-copy" | "announced" | "other";

export type ResultSheet = {
  source: ResultSource;
  pollingUnitCode?: string;
  registeredVoters?: number;
  accreditedVoters?: number;
  /** Votes per party, keyed by party acronym. */
  votes: Record<string, number>;
  /**
   * Parties listed on the sheet whose figure could not be read or was left
   * blank. Unknown is not zero: checks that need these figures are skipped
   * rather than reported as errors.
   */
  unreadParties?: string[];
  rejectedVotes?: number;
  /** Total valid votes as written on the sheet (not computed). */
  totalValidVotes?: number;
  /** Total votes cast as written on the sheet (not computed). */
  totalVotesCast?: number;
};

export type IssueSeverity = "error" | "warning" | "info";

export type IssueCode =
  | "INVALID_NUMBER"
  | "NO_VOTES"
  | "VALID_TOTAL_MISMATCH"
  | "CAST_TOTAL_MISMATCH"
  | "OVERVOTING"
  | "ACCREDITED_EXCEEDS_REGISTERED"
  | "FIELD_MISMATCH"
  | "PARTY_MISMATCH"
  | "COLLATION_MISMATCH"
  | "COLLATION_BELOW_UNIT_SUM"
  | "INCOMPLETE_COVERAGE"
  | "NOT_CHECKED";

/**
 * The facts behind an issue's message, so the page can say the same thing in
 * another language (lib/followmyvote/i18n). `message` stays the English text.
 */
export type IssueDetail =
  | { kind: "invalid-field"; field: NumericField }
  | { kind: "invalid-party"; party: string }
  | { kind: "no-votes" }
  | { kind: "sheet-partial"; parties: string[] }
  | { kind: "valid-total"; sum: number; total: number; lowerBound: boolean }
  | { kind: "cast-total"; valid: number; rejected: number; sum: number; total: number; lowerBound: boolean }
  | { kind: "overvoting"; cast: number; accredited: number; lowerBound: boolean }
  | { kind: "accredited-over-registered"; accredited: number; registered: number }
  | { kind: "party-mismatch"; party: string; expected: number; actual: number; reference: ResultSource; candidate: ResultSource }
  | { kind: "field-mismatch"; field: NumericField; expected: number; actual: number; reference: ResultSource; candidate: ResultSource }
  | { kind: "compare-unread"; parties: string[] }
  | { kind: "coverage"; counted: number; expected: number }
  | { kind: "collation-below"; party: string; level: CollationLevel; announced: number; sum: number; final: boolean }
  | { kind: "collation-above"; party: string; level: CollationLevel; announced: number; sum: number; final: boolean }
  | { kind: "collation-unit-blank"; party: string; units: number }
  | { kind: "collation-not-entered"; parties: string[] };

export type Issue = {
  code: IssueCode;
  severity: IssueSeverity;
  message: string;
  detail: IssueDetail;
  field?: string;
  expected?: number;
  actual?: number;
};

export function normalizeParty(party: string) {
  return party.trim().toUpperCase();
}

/** Re-keys votes by normalized party acronym, adding duplicates together. */
export function normalizeVotes(votes: Record<string, number>) {
  const normalized: Record<string, number> = {};
  for (const [party, count] of Object.entries(votes)) {
    const key = normalizeParty(party);
    if (!key) continue;
    normalized[key] = (normalized[key] ?? 0) + count;
  }
  return normalized;
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

/** Problems that should change a verdict; "info" issues only explain it. */
export function isProblem(issue: Issue) {
  return issue.severity !== "info";
}

/** Normalized unread parties that have no figure in `votes`. */
function unreadPartiesOf(sheet: ResultSheet, votes: Record<string, number>) {
  const unread = new Set<string>();
  for (const party of sheet.unreadParties ?? []) {
    const key = normalizeParty(party);
    if (key && !(key in votes)) unread.add(key);
  }
  return [...unread].sort();
}

function listParties(parties: string[]) {
  if (parties.length <= 1) return parties.join("");
  return `${parties.slice(0, -1).join(", ")} and ${parties[parties.length - 1]}`;
}

export function sumVotes(votes: Record<string, number>) {
  return Object.values(votes).reduce((total, count) => total + count, 0);
}

const NUMERIC_FIELDS = [
  "registeredVoters",
  "accreditedVoters",
  "rejectedVotes",
  "totalValidVotes",
  "totalVotesCast",
] as const;

export type NumericField = (typeof NUMERIC_FIELDS)[number];

const FIELD_LABELS: Record<NumericField, string> = {
  registeredVoters: "registered voters",
  accreditedVoters: "accredited voters",
  rejectedVotes: "rejected votes",
  totalValidVotes: "total valid votes",
  totalVotesCast: "total votes cast",
};

/** Checks that one sheet is internally consistent. */
export function checkResultSheet(sheet: ResultSheet): Issue[] {
  const issues: Issue[] = [];

  for (const field of NUMERIC_FIELDS) {
    const value = sheet[field];
    if (value !== undefined && !isCount(value)) {
      issues.push({
        code: "INVALID_NUMBER",
        severity: "error",
        field,
        message: `The ${FIELD_LABELS[field]} figure must be a whole number of zero or more.`,
        detail: { kind: "invalid-field", field },
      });
    }
  }

  for (const [party, count] of Object.entries(sheet.votes)) {
    if (!isCount(count)) {
      issues.push({
        code: "INVALID_NUMBER",
        severity: "error",
        field: `votes.${normalizeParty(party)}`,
        message: `The figure for ${normalizeParty(party)} must be a whole number of zero or more.`,
        detail: { kind: "invalid-party", party: normalizeParty(party) },
      });
    }
  }

  // Arithmetic on bad numbers would only produce misleading follow-on issues.
  if (issues.length > 0) {
    return issues;
  }

  const votes = normalizeVotes(sheet.votes);

  if (Object.keys(votes).length === 0) {
    issues.push({
      code: "NO_VOTES",
      severity: "warning",
      message: "No party figures were entered, so the sheet cannot be checked.",
      detail: { kind: "no-votes" },
    });
    return issues;
  }

  const partySum = sumVotes(votes);
  const unread = unreadPartiesOf(sheet, votes);
  // With blank party figures, the party sum is only a lower bound: a total can
  // be shown wrong only when the figures we do have already exceed it.
  const partial = unread.length > 0;

  if (partial) {
    issues.push({
      code: "NOT_CHECKED",
      severity: "info",
      message: `No figure was entered for ${listParties(unread)}, so the totals could only be partly checked.`,
      detail: { kind: "sheet-partial", parties: unread },
    });
  }

  if (
    sheet.totalValidVotes !== undefined &&
    (partial ? partySum > sheet.totalValidVotes : partySum !== sheet.totalValidVotes)
  ) {
    issues.push({
      code: "VALID_TOTAL_MISMATCH",
      severity: "error",
      field: "totalValidVotes",
      expected: partySum,
      actual: sheet.totalValidVotes,
      message: partial
        ? `The party figures entered already add up to ${partySum}, more than the ${sheet.totalValidVotes} total valid votes on the sheet.`
        : `The party figures add up to ${partySum}, but the sheet says total valid votes is ${sheet.totalValidVotes}.`,
      detail: { kind: "valid-total", sum: partySum, total: sheet.totalValidVotes, lowerBound: partial },
    });
  }

  const validVotes = sheet.totalValidVotes ?? partySum;
  const validIsLowerBound = sheet.totalValidVotes === undefined && partial;

  if (sheet.totalVotesCast !== undefined && sheet.rejectedVotes !== undefined) {
    const expectedCast = validVotes + sheet.rejectedVotes;
    const wrong = validIsLowerBound
      ? expectedCast > sheet.totalVotesCast
      : expectedCast !== sheet.totalVotesCast;
    if (wrong) {
      issues.push({
        code: "CAST_TOTAL_MISMATCH",
        severity: "error",
        field: "totalVotesCast",
        expected: expectedCast,
        actual: sheet.totalVotesCast,
        message: validIsLowerBound
          ? `Valid votes entered (${validVotes}) plus rejected votes (${sheet.rejectedVotes}) already make ${expectedCast}, more than the ${sheet.totalVotesCast} total votes cast on the sheet.`
          : `Valid votes (${validVotes}) plus rejected votes (${sheet.rejectedVotes}) make ${expectedCast}, but the sheet says total votes cast is ${sheet.totalVotesCast}.`,
        detail: {
          kind: "cast-total",
          valid: validVotes,
          rejected: sheet.rejectedVotes,
          sum: expectedCast,
          total: sheet.totalVotesCast,
          lowerBound: validIsLowerBound,
        },
      });
    }
  }

  // Prefer the figure written on the sheet; fall back to what we can compute.
  // A computed figure with blank parties is a lower bound, which is still
  // enough to prove over-voting.
  const castIsLowerBound = sheet.totalVotesCast === undefined && validIsLowerBound;
  const votesCast =
    sheet.totalVotesCast ??
    (sheet.rejectedVotes !== undefined ? validVotes + sheet.rejectedVotes : validVotes);

  if (sheet.accreditedVoters !== undefined && votesCast > sheet.accreditedVoters) {
    issues.push({
      code: "OVERVOTING",
      severity: "error",
      expected: sheet.accreditedVoters,
      actual: votesCast,
      message: `${castIsLowerBound ? "At least " : ""}${votesCast} votes were cast but only ${sheet.accreditedVoters} voters were accredited. Votes cast must not exceed accredited voters.`,
      detail: { kind: "overvoting", cast: votesCast, accredited: sheet.accreditedVoters, lowerBound: castIsLowerBound },
    });
  }

  if (
    sheet.accreditedVoters !== undefined &&
    sheet.registeredVoters !== undefined &&
    sheet.accreditedVoters > sheet.registeredVoters
  ) {
    issues.push({
      code: "ACCREDITED_EXCEEDS_REGISTERED",
      severity: "error",
      expected: sheet.registeredVoters,
      actual: sheet.accreditedVoters,
      message: `${sheet.accreditedVoters} voters were accredited but only ${sheet.registeredVoters} are registered at this unit.`,
      detail: {
        kind: "accredited-over-registered",
        accredited: sheet.accreditedVoters,
        registered: sheet.registeredVoters,
      },
    });
  }

  return issues;
}

export type SheetComparison = {
  /** True when no figure that both records give differs. */
  match: boolean;
  issues: Issue[];
};

/**
 * Compares two records of the same polling unit. `reference` is the record the
 * voter trusts most (usually the sheet posted at the unit); `candidate` is the
 * one being checked against it (usually the IReV upload).
 */
export function compareResultSheets(reference: ResultSheet, candidate: ResultSheet): SheetComparison {
  const issues: Issue[] = [];
  const referenceVotes = normalizeVotes(reference.votes);
  const candidateVotes = normalizeVotes(candidate.votes);
  // Parties whose figure is unknown in either record can't be compared.
  const unread = new Set([
    ...unreadPartiesOf(reference, referenceVotes),
    ...unreadPartiesOf(candidate, candidateVotes),
  ]);
  const parties = new Set([...Object.keys(referenceVotes), ...Object.keys(candidateVotes)]);

  for (const party of [...parties].sort()) {
    if (unread.has(party)) continue;
    // A party not listed in one record at all is treated as 0 there; a party
    // listed with a blank figure is in `unreadParties` and skipped above.
    const expected = referenceVotes[party] ?? 0;
    const actual = candidateVotes[party] ?? 0;
    if (expected !== actual) {
      issues.push({
        code: "PARTY_MISMATCH",
        severity: "error",
        field: `votes.${party}`,
        expected,
        actual,
        message: `${party}: ${expected} on the ${sourceLabel(reference.source)}, ${actual} on the ${sourceLabel(candidate.source)}.`,
        detail: { kind: "party-mismatch", party, expected, actual, reference: reference.source, candidate: candidate.source },
      });
    }
  }

  for (const field of NUMERIC_FIELDS) {
    const expected = reference[field];
    const actual = candidate[field];
    if (expected !== undefined && actual !== undefined && expected !== actual) {
      issues.push({
        code: "FIELD_MISMATCH",
        severity: "error",
        field,
        expected,
        actual,
        message: `${capitalize(FIELD_LABELS[field])}: ${expected} on the ${sourceLabel(reference.source)}, ${actual} on the ${sourceLabel(candidate.source)}.`,
        detail: { kind: "field-mismatch", field, expected, actual, reference: reference.source, candidate: candidate.source },
      });
    }
  }

  const match = !issues.some(isProblem);

  if (unread.size > 0) {
    issues.push({
      code: "NOT_CHECKED",
      severity: "info",
      message: `${listParties([...unread].sort())} could not be compared: a figure was left blank on one of the records.`,
      detail: { kind: "compare-unread", parties: [...unread].sort() },
    });
  }

  return { match, issues };
}

export type CollationLevel = "ward" | "lga" | "state";

export type CollationCheck = {
  level: CollationLevel;
  /** Totals announced or published for the ward/LGA/state. */
  announced: Record<string, number>;
  /** Polling-unit (or lower-level) results included in this collation. */
  children: ResultSheet[];
  /** How many units should feed this collation, if known. */
  expectedChildren?: number;
  /**
   * Parties whose announced figure wasn't entered. Unknown is not zero: they
   * are skipped. (A party left out of `announced` and not listed here counts
   * as announced with 0 votes.)
   */
  unreadAnnounced?: string[];
};

export type CollationReport = {
  computed: Record<string, number>;
  coverage: { counted: number; expected?: number; complete: boolean | null };
  issues: Issue[];
};

/**
 * Compares an announced collation total with the sum of the unit results
 * beneath it.
 *
 * With incomplete coverage, an announced total ABOVE the sum may just reflect
 * units we haven't seen, so it is only a warning. An announced total BELOW the
 * sum of units we have seen is an error whatever the coverage: votes from
 * known units went missing.
 */
export function checkCollation(check: CollationCheck): CollationReport {
  const computed: Record<string, number> = {};
  for (const child of check.children) {
    for (const [party, count] of Object.entries(normalizeVotes(child.votes))) {
      computed[party] = (computed[party] ?? 0) + count;
    }
  }

  const counted = check.children.length;
  const complete =
    check.expectedChildren === undefined ? null : counted >= check.expectedChildren;

  const issues: Issue[] = [];

  if (complete === false) {
    issues.push({
      code: "INCOMPLETE_COVERAGE",
      severity: "info",
      expected: check.expectedChildren,
      actual: counted,
      message: `Only ${counted} of ${check.expectedChildren} units are included, so higher announced figures may come from units not yet seen.`,
      detail: { kind: "coverage", counted, expected: check.expectedChildren ?? counted },
    });
  }

  const announced = normalizeVotes(check.announced);
  const unreadAnnounced = new Set(
    (check.unreadAnnounced ?? []).map(normalizeParty).filter((party) => party && !(party in announced)),
  );

  // Units with a blank figure for a party make the sum a lower bound for it.
  const unitsMissingParty: Record<string, number> = {};
  for (const child of check.children) {
    for (const party of unreadPartiesOf(child, normalizeVotes(child.votes))) {
      unitsMissingParty[party] = (unitsMissingParty[party] ?? 0) + 1;
    }
  }

  const parties = new Set([
    ...Object.keys(announced),
    ...Object.keys(computed),
    ...Object.keys(unitsMissingParty),
  ]);
  const skipped: string[] = [];

  for (const party of [...parties].sort()) {
    if (unreadAnnounced.has(party)) {
      skipped.push(party);
      continue;
    }
    const expected = computed[party] ?? 0;
    const actual = announced[party] ?? 0;
    const missing = unitsMissingParty[party] ?? 0;

    if (missing > 0) {
      issues.push({
        code: "NOT_CHECKED",
        severity: "info",
        field: `votes.${party}`,
        actual: missing,
        message: `${party}: ${missing === 1 ? "1 unit has" : `${missing} units have`} no figure, so its total was only partly checked.`,
        detail: { kind: "collation-unit-blank", party, units: missing },
      });
    }
    if (expected === actual) continue;

    if (actual < expected) {
      issues.push({
        code: "COLLATION_BELOW_UNIT_SUM",
        severity: "error",
        field: `votes.${party}`,
        expected,
        actual,
        message: `${party}: the announced ${check.level} total (${actual}) is lower than the ${expected} votes in the units counted${complete === true ? "" : " so far"}.`,
        detail: { kind: "collation-below", party, level: check.level, announced: actual, sum: expected, final: complete === true },
      });
    } else {
      // Higher than the sum is only certain once every unit and figure is in.
      const certain = complete === true && missing === 0;
      issues.push({
        code: "COLLATION_MISMATCH",
        severity: certain ? "error" : "warning",
        field: `votes.${party}`,
        expected,
        actual,
        message: `${party}: the announced ${check.level} total (${actual}) is higher than the ${expected} votes in the units counted${certain ? "" : " so far"}.`,
        detail: { kind: "collation-above", party, level: check.level, announced: actual, sum: expected, final: certain },
      });
    }
  }

  if (skipped.length > 0) {
    issues.push({
      code: "NOT_CHECKED",
      severity: "info",
      message: `No announced figure was entered for ${listParties(skipped)}, so ${skipped.length === 1 ? "it was" : "they were"} not checked.`,
      detail: { kind: "collation-not-entered", parties: skipped },
    });
  }

  return { computed, coverage: { counted, expected: check.expectedChildren, complete }, issues };
}

function sourceLabel(source: ResultSource) {
  switch (source) {
    case "irev":
      return "IReV upload";
    case "pu-poster":
      return "sheet posted at the unit";
    case "agent-copy":
      return "party agent's copy";
    case "announced":
      return "announced figures";
    default:
      return "other record";
  }
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
