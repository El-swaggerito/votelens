import { buildCollation, type CollationDraft, type CollationError } from "../collationForm";
import { LOCALES, LOCALE_INFO, collationErrorText, issueText } from "../i18n";
import {
  checkCollation,
  checkResultSheet,
  compareResultSheets,
  type Issue,
  type IssueDetail,
  type ResultSheet,
} from "../integrity";

const sheet = (fields: Partial<ResultSheet>): ResultSheet => ({ source: "pu-poster", votes: {}, ...fields });

/** Real findings from the checks, covering every kind of IssueDetail. */
function sampleIssues(): Issue[] {
  return [
    ...checkResultSheet(sheet({ votes: { AAA: 1.5 } })),
    ...checkResultSheet(sheet({ accreditedVoters: -1, votes: { AAA: 1 } })),
    ...checkResultSheet(sheet({ votes: {} })),
    // full: valid total, cast total, over-voting, accredited > registered
    ...checkResultSheet(
      sheet({
        registeredVoters: 50,
        accreditedVoters: 60,
        votes: { AAA: 40, BBB: 30 },
        totalValidVotes: 69,
        rejectedVotes: 2,
        totalVotesCast: 75,
      }),
    ),
    // partial: lower-bound versions of the same
    ...checkResultSheet(
      sheet({ accreditedVoters: 10, votes: { AAA: 40 }, unreadParties: ["BBB", "CCC"], rejectedVotes: 1 }),
    ),
    ...checkResultSheet(sheet({ votes: { AAA: 40 }, unreadParties: ["BBB"], totalValidVotes: 30 })),
    ...checkResultSheet(
      sheet({ votes: { AAA: 40 }, unreadParties: ["BBB"], rejectedVotes: 5, totalVotesCast: 20 }),
    ),
    ...compareResultSheets(
      sheet({ votes: { AAA: 10, BBB: 3 }, unreadParties: ["CCC"], rejectedVotes: 1 }),
      sheet({ source: "irev", votes: { AAA: 11, BBB: 3, CCC: 2 }, rejectedVotes: 2 }),
    ).issues,
    ...checkCollation({
      level: "ward",
      announced: { AAA: 5, BBB: 100, CCC: 7 },
      children: [
        sheet({ votes: { AAA: 10, BBB: 3, DDD: 1 } }),
        sheet({ votes: { AAA: 2 }, unreadParties: ["BBB"] }),
      ],
      expectedChildren: 4,
      unreadAnnounced: ["DDD"],
    }).issues,
    ...checkCollation({
      level: "lga",
      announced: { AAA: 5, BBB: 100 },
      children: [sheet({ votes: { AAA: 10, BBB: 3 } })],
      expectedChildren: 1,
    }).issues,
  ];
}

const ALL_KINDS: IssueDetail["kind"][] = [
  "invalid-field",
  "invalid-party",
  "no-votes",
  "sheet-partial",
  "valid-total",
  "cast-total",
  "overvoting",
  "accredited-over-registered",
  "party-mismatch",
  "field-mismatch",
  "compare-unread",
  "coverage",
  "collation-below",
  "collation-above",
  "collation-unit-blank",
  "collation-not-entered",
];

function draft(fields: Partial<CollationDraft>): CollationDraft {
  return { wardCode: "", expectedUnits: "", parties: [], units: [], ...fields };
}

/** Real form errors, covering every kind of CollationError. */
function sampleErrors(): CollationError[] {
  const drafts = [
    draft({}),
    draft({ wardCode: "24/09" }),
    draft({ wardCode: "99/01/01" }),
    draft({
      wardCode: "24/09/05",
      expectedUnits: "0",
      parties: [
        { id: 1, name: "AAA", announced: "1.5" },
        { id: 2, name: "aaa", announced: "" },
        { id: 3, name: "", announced: "4" },
      ],
      units: [
        { id: 1, code: "", votes: {} },
        { id: 2, code: "24/09", votes: { 1: "x" } },
        { id: 3, code: "24/09/06/001", votes: { 1: "2" } },
        { id: 4, code: "24/09/05/001", votes: { 1: "2" } },
        { id: 5, code: "24/09/05/001", votes: { 1: "2" } },
      ],
    }),
    draft({
      wardCode: "24/09/05",
      expectedUnits: "1",
      parties: [{ id: 1, name: "AAA", announced: "" }],
      units: [
        { id: 1, code: "24/09/05/001", votes: {} },
        { id: 2, code: "24/09/05/002", votes: { 1: "3" } },
      ],
    }),
  ];
  return drafts.flatMap((d) => {
    const built = buildCollation(d);
    return built.ok ? [] : built.errors;
  });
}

const english = LOCALE_INFO.en.text;

describe("check findings in every language", () => {
  const issues = sampleIssues();

  it("the samples cover every kind of finding", () => {
    expect(new Set(issues.map((issue) => issue.detail.kind))).toEqual(new Set(ALL_KINDS));
  });

  it("English says exactly what the checks say", () => {
    for (const issue of issues) expect(issueText(english, issue)).toBe(issue.message);
  });

  it.each(LOCALES.filter((locale) => locale !== "en"))("%s renders every finding with its figures", (locale) => {
    const { text } = LOCALE_INFO[locale];
    for (const issue of issues) {
      const rendered = issueText(text, issue);
      expect(rendered).not.toMatch(/undefined|NaN|\[object/);
      expect(rendered).not.toBe(issue.message);
      // Every number in the English message must appear in the translation.
      for (const number of issue.message.match(/\d+/g) ?? []) expect(rendered).toContain(number);
    }
  });
});

describe("ward form errors in every language", () => {
  const errors = sampleErrors();

  it("the samples cover every kind of error", () => {
    expect(new Set(errors.map((error) => error.kind))).toEqual(
      new Set([
        "ward",
        "no-party",
        "unnamed-party",
        "duplicate-party",
        "bad-announced",
        "no-announced",
        "no-units",
        "unit-no-code",
        "unit-bad-code",
        "unit-other-ward",
        "unit-twice",
        "unit-bad-number",
        "unit-empty",
        "expected-bad",
        "expected-too-few",
      ]),
    );
  });

  it("English says exactly what the form says", () => {
    for (const error of errors) expect(collationErrorText(english, error)).toBe(error.message);
  });

  it.each(LOCALES.filter((locale) => locale !== "en"))("%s renders every error with its figures", (locale) => {
    const { text } = LOCALE_INFO[locale];
    for (const error of errors) {
      const rendered = collationErrorText(text, error);
      expect(rendered).not.toMatch(/undefined|NaN|\[object/);
      expect(rendered).not.toBe(error.message);
      for (const number of error.message.match(/\d+/g) ?? []) expect(rendered).toContain(number);
    }
  });
});
