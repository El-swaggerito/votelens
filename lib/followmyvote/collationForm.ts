import { normalizeParty, type CollationCheck, type ResultSheet } from "./integrity";
import { parsePollingUnitCode, parseWardCode, type CodeError } from "./pollingUnit";

/**
 * The ward collation check form: what a voter or observer typed, turned into
 * a CollationCheck, with plain-language reasons when it can't be checked yet.
 * Pure, so it is tested without a browser.
 *
 * Ward level only for now: INEC publishes each polling unit's sheet on IReV,
 * while ward totals (EC8B) are only announced at the collation centre, so
 * this is the check a citizen can do with figures they can actually get.
 */
export type CollationParty = { id: number; name: string; announced: string };
export type CollationUnit = {
  id: number;
  code: string;
  /** Figures typed for this unit, keyed by CollationParty.id. */
  votes: Record<number, string>;
};

export type CollationDraft = {
  wardCode: string;
  /** How many polling units the ward has, if the person knows. */
  expectedUnits: string;
  parties: CollationParty[];
  units: CollationUnit[];
};

/** Why the form can't be checked yet: `message` in English, the rest for translation. */
export type CollationError = { message: string } & (
  | { kind: "ward"; error: CodeError }
  | { kind: "no-party" }
  | { kind: "unnamed-party"; rows: number[] }
  | { kind: "duplicate-party"; parties: string[] }
  | { kind: "bad-announced" }
  | { kind: "no-announced" }
  | { kind: "no-units" }
  | { kind: "unit-no-code"; unit: number }
  | { kind: "unit-bad-code"; unit: number; error: CodeError }
  | { kind: "unit-other-ward"; code: string; ward: string }
  | { kind: "unit-twice"; code: string; first: number; second: number }
  | { kind: "unit-bad-number"; unit: number }
  | { kind: "unit-empty"; unit: number }
  | { kind: "expected-bad" }
  | { kind: "expected-too-few"; entered: number; expected: number }
);

export type BuiltCollation =
  | { ok: true; ward: string; check: CollationCheck }
  | { ok: false; errors: CollationError[] };

/** "" means "not entered"; anything else must be a whole number, else NaN. */
export function parseCount(value: string): number | undefined {
  const trimmed = value.replace(/[,\s]/g, "");
  if (!trimmed) return undefined;
  return /^\d+$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}

/** The ward a polling unit belongs to, e.g. "24/09/05" for "24/09/05/011". */
export function wardOfUnit(unitCode: string): string | null {
  const parsed = parsePollingUnitCode(unitCode);
  return parsed.ok ? parsed.normalized.slice(0, 8) : null;
}

function listNumbers(numbers: number[]) {
  if (numbers.length === 1) return String(numbers[0]);
  return `${numbers.slice(0, -1).join(", ")} and ${numbers[numbers.length - 1]}`;
}

export function buildCollation(draft: CollationDraft): BuiltCollation {
  const errors: CollationError[] = [];

  const ward = parseWardCode(draft.wardCode);
  if (!ward.ok) errors.push({ kind: "ward", error: ward, message: ward.error });

  // Parties: named rows only; unnamed rows with figures are a mistake.
  const named = draft.parties.filter((party) => party.name.trim());
  const unnamedWithFigures = draft.parties.flatMap((party, index) =>
    !party.name.trim() &&
    (party.announced.trim() || draft.units.some((unit) => unit.votes[party.id]?.trim()))
      ? [index + 1]
      : [],
  );
  if (named.length === 0) errors.push({ kind: "no-party", message: "Add at least one party." });
  if (unnamedWithFigures.length > 0) {
    errors.push({
      kind: "unnamed-party",
      rows: unnamedWithFigures,
      message: `Give party row ${listNumbers(unnamedWithFigures)} a name, or clear its figures.`,
    });
  }
  const seenParties = new Set<string>();
  const duplicateParties = new Set<string>();
  for (const party of named) {
    const key = normalizeParty(party.name);
    if (seenParties.has(key)) duplicateParties.add(key);
    seenParties.add(key);
  }
  if (duplicateParties.size > 0) {
    errors.push({
      kind: "duplicate-party",
      parties: [...duplicateParties],
      message: `Each party should be listed once (${[...duplicateParties].join(", ")} appears twice).`,
    });
  }

  // Announced ward totals.
  const announced: Record<string, number> = {};
  const unreadAnnounced: string[] = [];
  let badAnnounced = false;
  for (const party of named) {
    const count = parseCount(party.announced);
    if (count === undefined) unreadAnnounced.push(party.name);
    else if (Number.isNaN(count)) badAnnounced = true;
    else announced[party.name] = count;
  }
  if (badAnnounced) {
    errors.push({ kind: "bad-announced", message: "Some announced figures aren't whole numbers." });
  }
  if (named.length > 0 && Object.keys(announced).length === 0 && !badAnnounced) {
    errors.push({ kind: "no-announced", message: "Enter at least one announced ward figure." });
  }

  // Polling units.
  if (draft.units.length === 0) {
    errors.push({ kind: "no-units", message: "Add at least one polling unit." });
  }
  const children: ResultSheet[] = [];
  const seenUnits = new Map<string, number>();
  draft.units.forEach((unit, index) => {
    const number = index + 1;
    const parsed = parsePollingUnitCode(unit.code);
    if (!unit.code.trim()) {
      errors.push({ kind: "unit-no-code", unit: number, message: `Polling unit ${number} needs its code.` });
    } else if (!parsed.ok) {
      errors.push({
        kind: "unit-bad-code",
        unit: number,
        error: parsed,
        message: `Polling unit ${number}: ${parsed.error}`,
      });
    } else {
      if (ward.ok && !parsed.normalized.startsWith(`${ward.normalized}/`)) {
        errors.push({
          kind: "unit-other-ward",
          code: parsed.normalized,
          ward: ward.normalized,
          message: `Polling unit ${parsed.normalized} isn't in ward ${ward.normalized}.`,
        });
      }
      const earlier = seenUnits.get(parsed.normalized);
      if (earlier !== undefined) {
        errors.push({
          kind: "unit-twice",
          code: parsed.normalized,
          first: earlier,
          second: number,
          message: `Polling unit ${parsed.normalized} is entered twice (${earlier} and ${number}).`,
        });
      }
      seenUnits.set(parsed.normalized, number);
    }

    const votes: Record<string, number> = {};
    const unreadParties: string[] = [];
    let bad = false;
    for (const party of named) {
      const count = parseCount(unit.votes[party.id] ?? "");
      if (count === undefined) unreadParties.push(party.name);
      else if (Number.isNaN(count)) bad = true;
      else votes[party.name] = count;
    }
    if (bad) {
      errors.push({
        kind: "unit-bad-number",
        unit: number,
        message: `Polling unit ${number} has figures that aren't whole numbers.`,
      });
    }
    if (named.length > 0 && Object.keys(votes).length === 0 && !bad) {
      errors.push({ kind: "unit-empty", unit: number, message: `Polling unit ${number} has no figures yet.` });
    }
    children.push({
      source: "other",
      pollingUnitCode: parsed.ok ? parsed.normalized : undefined,
      votes,
      unreadParties,
    });
  });

  const expected = parseCount(draft.expectedUnits);
  if (expected !== undefined && (Number.isNaN(expected) || expected === 0)) {
    errors.push({
      kind: "expected-bad",
      message: "The number of polling units in the ward should be a whole number above 0.",
    });
  } else if (expected !== undefined && expected < draft.units.length) {
    errors.push({
      kind: "expected-too-few",
      entered: draft.units.length,
      expected,
      message: `You entered ${draft.units.length} polling units, more than the ${expected} you said the ward has.`,
    });
  }

  if (errors.length > 0 || !ward.ok) return { ok: false, errors };
  return {
    ok: true,
    ward: ward.normalized,
    check: {
      level: "ward",
      announced,
      unreadAnnounced,
      children,
      expectedChildren: expected,
    },
  };
}
