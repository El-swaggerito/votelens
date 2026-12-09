"use client";

import { useState } from "react";
import {
  checkResultSheet,
  compareResultSheets,
  isProblem,
  type Issue,
  type ResultSheet,
  type ResultSource,
} from "../../lib/followmyvote/integrity";
import { parseCount } from "../../lib/followmyvote/collationForm";
import { issueText, type FollowText } from "../../lib/followmyvote/i18n";
import { parsePollingUnitCode } from "../../lib/followmyvote/pollingUnit";
import { INEC_LINKS } from "../../lib/followmyvote/readiness";
import type { SheetReading } from "../../lib/followmyvote/sheetReader";
import { useLanguage } from "./language";
import { SheetPhotoButton } from "./SheetPhotoButton";

const SHEET_FIELDS = [
  { key: "registeredVoters" },
  { key: "accreditedVoters" },
  { key: "rejectedVotes" },
  { key: "totalValidVotes" },
  { key: "totalVotesCast" },
] as const;

type FieldKey = (typeof SHEET_FIELDS)[number]["key"];
type Side = "poster" | "irev";
type Pair = Record<Side, string>;
type PartyRow = { id: number; party: string } & Pair;

type Verdict = "match" | "mismatch" | "sheet-problem" | "invalid-input" | "poster-only" | "irev-only";

type Report = {
  verdict: Verdict;
  /** True when nothing entered points to a problem. */
  good: boolean;
  /** True when some figures were blank, so the checks were partial. */
  partial: boolean;
  posterIssues: Issue[];
  irevIssues: Issue[];
  comparisonIssues: Issue[];
  /** Explanations of what could not be checked (info issues). */
  notes: Issue[];
};

const SIDE_SOURCE: Record<Side, ResultSource> = { poster: "pu-poster", irev: "irev" };

const emptyRows = (): PartyRow[] =>
  [1, 2, 3, 4].map((id) => ({ id, party: "", poster: "", irev: "" }));

const emptyFields = (): Record<FieldKey, Pair> =>
  Object.fromEntries(SHEET_FIELDS.map(({ key }) => [key, { poster: "", irev: "" }])) as Record<
    FieldKey,
    Pair
  >;

function buildSheet(side: Side, rows: PartyRow[], fields: Record<FieldKey, Pair>) {
  const votes: Record<string, number> = {};
  const unreadParties: string[] = [];
  for (const row of rows) {
    if (!row.party.trim()) continue;
    const count = parseCount(row[side]);
    // A blank box means "couldn't read it", never zero.
    if (count === undefined) unreadParties.push(row.party);
    else votes[row.party] = count;
  }

  const sheet: ResultSheet = { source: SIDE_SOURCE[side], votes, unreadParties };
  for (const { key } of SHEET_FIELDS) {
    const count = parseCount(fields[key][side]);
    if (count !== undefined) sheet[key] = count;
  }

  const entered = Object.keys(votes).length > 0;
  return { sheet, entered };
}

/** Rows numbered from 1 that have figures but no party name. */
function rowsMissingParty(rows: PartyRow[]) {
  return rows.flatMap((row, index) =>
    !row.party.trim() && (row.poster.trim() || row.irev.trim()) ? [index + 1] : [],
  );
}

const hasInvalidNumber = (issues: Issue[]) => issues.some((issue) => issue.code === "INVALID_NUMBER");

function verdictText(report: Report, text: FollowText) {
  const verdicts = text.resultCheck.verdicts;
  switch (report.verdict) {
    case "match":
      return report.partial ? verdicts.matchPartial : verdicts.match;
    case "mismatch":
      return verdicts.mismatch;
    case "sheet-problem":
      return verdicts.sheetProblem;
    case "invalid-input":
      return verdicts.invalid;
    case "poster-only":
      return report.good ? verdicts.posterGood : verdicts.posterBad;
    case "irev-only":
      return report.good ? verdicts.irevGood : verdicts.irevBad;
  }
}

type FormError = { kind: "unnamed"; rows: number[] } | { kind: "empty" };

/** What the AI filled in from one photo, shown until the voter checks it. */
type AiNotice = { filled: number; unreadable: number; otherUnit: string | null };

const rowCell = (id: number, column: Side | "party") => `row:${id}:${column}`;
const fieldCell = (key: FieldKey, side: Side) => `field:${key}:${side}`;

/** Highlight for boxes the AI filled and the voter hasn't touched yet. */
const AI_FILLED_CLASS = "ring-2 ring-amber-400 bg-amber-50";

type Props = {
  unitCode: string | null;
  /** True when AI photo reading is switched on (NEAR_AI_API_KEY set). */
  photoReading: boolean;
};

export function ResultCheck({ unitCode, photoReading }: Props) {
  const [rows, setRows] = useState<PartyRow[]>(emptyRows);
  const [fields, setFields] = useState<Record<FieldKey, Pair>>(emptyFields);
  const [report, setReport] = useState<Report | null>(null);
  const { text } = useLanguage();
  const words = text.resultCheck;
  const [formError, setFormError] = useState<FormError | null>(null);
  const [aiFilled, setAiFilled] = useState<ReadonlySet<string>>(new Set());
  const [aiNotices, setAiNotices] = useState<Partial<Record<Side, AiNotice>>>({});

  function clearAiMark(cell: string) {
    setAiFilled((current) => {
      if (!current.has(cell)) return current;
      const next = new Set(current);
      next.delete(cell);
      return next;
    });
  }

  function updateRow(id: number, patch: Partial<PartyRow>) {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));
    for (const column of Object.keys(patch) as (Side | "party")[]) clearAiMark(rowCell(id, column));
    setReport(null);
  }

  function updateField(key: FieldKey, side: Side, value: string) {
    setFields((current) => ({ ...current, [key]: { ...current[key], [side]: value } }));
    clearAiMark(fieldCell(key, side));
    setReport(null);
  }

  /**
   * Puts the AI's reading into one column. Figures it couldn't read stay
   * blank (skipped by the checks, never treated as zero), and nothing the
   * voter typed is overwritten by a blank.
   */
  function applyReading(side: Side, reading: SheetReading) {
    const nextRows = rows.map((row) => ({ ...row }));
    const marks = new Set(aiFilled);
    let nextId = Math.max(0, ...nextRows.map((row) => row.id)) + 1;
    let filled = 0;

    for (const { party, votes } of reading.parties) {
      let row = nextRows.find((candidate) => candidate.party.trim().toUpperCase() === party);
      if (!row) {
        row = nextRows.find((candidate) => !candidate.party.trim() && !candidate.poster && !candidate.irev);
        if (!row) {
          row = { id: nextId++, party: "", poster: "", irev: "" };
          nextRows.push(row);
        }
        row.party = party;
        marks.add(rowCell(row.id, "party"));
      }
      if (votes !== null) {
        row[side] = String(votes);
        marks.add(rowCell(row.id, side));
        filled += 1;
      }
    }

    const nextFields = { ...fields };
    for (const { key } of SHEET_FIELDS) {
      const value = reading[key];
      if (value !== null) {
        nextFields[key] = { ...nextFields[key], [side]: String(value) };
        marks.add(fieldCell(key, side));
        filled += 1;
      }
    }

    const printed = reading.pollingUnitCode ? parsePollingUnitCode(reading.pollingUnitCode) : null;
    const otherUnit =
      printed?.ok && unitCode && printed.normalized !== unitCode ? printed.normalized : null;

    setRows(nextRows);
    setFields(nextFields);
    setAiFilled(marks);
    setAiNotices((current) => ({
      ...current,
      [side]: { filled, unreadable: reading.unreadableCount, otherUnit },
    }));
    setReport(null);
    setFormError(null);
  }

  const aiClass = (cell: string) => (aiFilled.has(cell) ? ` ${AI_FILLED_CLASS}` : "");

  function addRow() {
    setRows((current) => [
      ...current,
      { id: Math.max(0, ...current.map((row) => row.id)) + 1, party: "", poster: "", irev: "" },
    ]);
  }

  function reset() {
    setRows(emptyRows());
    setFields(emptyFields());
    setReport(null);
    setFormError(null);
    setAiFilled(new Set());
    setAiNotices({});
  }

  function runCheck() {
    const unnamed = rowsMissingParty(rows);
    if (unnamed.length > 0) {
      setFormError({ kind: "unnamed", rows: unnamed });
      setReport(null);
      return;
    }

    const poster = buildSheet("poster", rows, fields);
    const irev = buildSheet("irev", rows, fields);

    if (!poster.entered && !irev.entered) {
      setFormError({ kind: "empty" });
      setReport(null);
      return;
    }
    setFormError(null);

    const posterAll = poster.entered ? checkResultSheet(poster.sheet) : [];
    const irevAll = irev.entered ? checkResultSheet(irev.sheet) : [];
    const invalid = hasInvalidNumber(posterAll) || hasInvalidNumber(irevAll);

    // Comparing figures that didn't parse would only report noise.
    const comparison =
      poster.entered && irev.entered && !invalid
        ? compareResultSheets(poster.sheet, irev.sheet)
        : null;
    const comparisonAll = comparison?.issues ?? [];

    const posterIssues = posterAll.filter(isProblem);
    const irevIssues = irevAll.filter(isProblem);
    const comparisonIssues = comparisonAll.filter(isProblem);
    const notes = [...comparisonAll, ...posterAll, ...irevAll].filter((issue) => !isProblem(issue));
    const sheetProblems = posterIssues.length + irevIssues.length > 0;

    let verdict: Verdict;
    if (invalid) verdict = "invalid-input";
    else if (!comparison) verdict = poster.entered ? "poster-only" : "irev-only";
    else if (!comparison.match) verdict = "mismatch";
    else verdict = sheetProblems ? "sheet-problem" : "match";

    setReport({
      verdict,
      good: !invalid && !sheetProblems && comparisonIssues.length === 0,
      partial: notes.length > 0,
      posterIssues,
      irevIssues,
      comparisonIssues,
      notes,
    });
  }

  function shareOnWhatsApp() {
    if (!report || report.verdict === "invalid-input") return;
    const lines = [
      words.shareTitle(unitCode),
      verdictText(report, text),
      ...[...report.comparisonIssues, ...report.posterIssues, ...report.irevIssues, ...report.notes]
        .slice(0, 6)
        .map((issue) => `• ${issueText(text, issue)}`),
      words.shareCta(`${window.location.origin}/follow`),
    ];
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener,noreferrer");
  }

  const good = report?.good ?? false;

  return (
    <section className="dashboard-card shadow-civilized space-y-6 p-5 sm:p-8" aria-labelledby="check-heading">
      <div className="space-y-2">
        <p className="metric-label">{words.step}</p>
        <h2 id="check-heading" className="font-display text-2xl font-black tracking-tight">
          {words.title}
        </h2>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          {words.introBefore}
          <a className="font-semibold text-primary underline underline-offset-4" href={INEC_LINKS.resultViewingPortal} rel="noopener noreferrer" target="_blank">
            {words.introLink}
          </a>
          {words.introAfter} {photoReading ? words.privacyPhoto : words.privacyNoPhoto}
        </p>
      </div>

      {photoReading ? (
        <div className="space-y-3 rounded-2xl bg-surface-container-low p-4">
          <p className="text-sm font-semibold">{words.photoTitle}</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <SheetPhotoButton label={words.photoPoster} onReading={(reading) => applyReading("poster", reading)} />
            <SheetPhotoButton label={words.photoIrev} onReading={(reading) => applyReading("irev", reading)} />
          </div>
          {(["poster", "irev"] as const).map((side) => {
            const notice = aiNotices[side];
            if (!notice) return null;
            return (
              <div key={side} className="space-y-1 rounded-xl bg-amber-50 p-3 text-sm text-amber-950" role="status">
                <p>
                  <strong>{words.aiRead(notice.filled, side)}</strong> {words.aiHighlighted}
                </p>
                {notice.unreadable > 0 ? (
                  <p>
                    {text.common.aiUnreadable(notice.unreadable)} {words.aiTypeIn}
                  </p>
                ) : null}
                {notice.otherUnit ? (
                  <p className="font-semibold text-red-800">{words.aiOtherUnit(notice.otherUnit, unitCode)}</p>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}

      <div className="space-y-2">
        <div className="grid grid-cols-[minmax(0,1fr)_5.5rem_5.5rem] gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-on-surface-variant sm:grid-cols-[minmax(0,1fr)_8rem_8rem]">
          <span>{text.common.party}</span>
          <span>{words.columns.poster}</span>
          <span>{words.columns.irev}</span>
        </div>

        {rows.map((row, index) => (
          <div key={row.id} className="grid grid-cols-[minmax(0,1fr)_5.5rem_5.5rem] gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_8rem]">
            <input
              className={`civic-input py-2.5!${aiClass(rowCell(row.id, "party"))}`}
              aria-label={text.common.partyNameAria(index + 1)}
              placeholder={text.common.party}
              autoCapitalize="characters"
              value={row.party}
              onChange={(event) => updateRow(row.id, { party: event.target.value })}
            />
            <input
              className={`civic-input py-2.5!${aiClass(rowCell(row.id, "poster"))}`}
              aria-label={words.votesAria.poster(index + 1)}
              inputMode="numeric"
              value={row.poster}
              onChange={(event) => updateRow(row.id, { poster: event.target.value })}
            />
            <input
              className={`civic-input py-2.5!${aiClass(rowCell(row.id, "irev"))}`}
              aria-label={words.votesAria.irev(index + 1)}
              inputMode="numeric"
              value={row.irev}
              onChange={(event) => updateRow(row.id, { irev: event.target.value })}
            />
          </div>
        ))}

        <button type="button" className="text-sm font-semibold text-primary underline underline-offset-4" onClick={addRow}>
          {words.addParty}
        </button>
      </div>

      <div className="space-y-2">
        <p className="field-label">{words.totalsTitle}</p>
        {SHEET_FIELDS.map(({ key }) => {
          const label = text.checks.fieldTitles[key];
          return (
          <div key={key} className="grid grid-cols-[minmax(0,1fr)_5.5rem_5.5rem] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_8rem]">
            <span className="text-sm">{label}</span>
            <input
              className={`civic-input py-2.5!${aiClass(fieldCell(key, "poster"))}`}
              aria-label={words.fieldAria.poster(label)}
              inputMode="numeric"
              value={fields[key].poster}
              onChange={(event) => updateField(key, "poster", event.target.value)}
            />
            <input
              className={`civic-input py-2.5!${aiClass(fieldCell(key, "irev"))}`}
              aria-label={words.fieldAria.irev(label)}
              inputMode="numeric"
              value={fields[key].irev}
              onChange={(event) => updateField(key, "irev", event.target.value)}
            />
          </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" className="primary-button px-6 py-3 font-bold" onClick={runCheck}>
          {words.check}
        </button>
        <button type="button" className="ghost-button px-6 py-3 font-bold" onClick={reset}>
          {words.clear}
        </button>
      </div>

      <div aria-live="polite">
        {formError ? (
          <p role="alert" className="text-sm font-semibold text-red-700">
            {formError.kind === "unnamed" ? words.formErrors.unnamed(formError.rows) : words.formErrors.empty}
          </p>
        ) : null}

        {report ? (
          <div className={`space-y-4 rounded-2xl p-5 ${good ? "bg-secondary-container" : "bg-red-50"}`}>
            <p className={`font-display text-lg font-black ${good ? "text-primary" : "text-red-800"}`}>
              {verdictText(report, text)}
            </p>
            <IssueList title={words.lists.comparison} issues={report.comparisonIssues} />
            <IssueList title={words.lists.poster} issues={report.posterIssues} />
            <IssueList title={words.lists.irev} issues={report.irevIssues} />
            <IssueList title={words.lists.notes} issues={report.notes} />
            {!good && report.verdict !== "invalid-input" ? (
              <p className="text-sm leading-relaxed">{words.advice}</p>
            ) : null}
            {report.verdict === "invalid-input" ? null : aiFilled.size > 0 ? (
              // AI misreads happen on corrected figures (seen in real-photo tests), and a
              // misread can look like a discrepancy. Nothing gets shared until a person
              // has compared every AI-filled figure with the sheet.
              <div className="space-y-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
                <p>
                  {text.common.aiPending(aiFilled.size)} {words.aiPendingAfter}
                </p>
                <button
                  type="button"
                  className="ghost-button px-5 py-2 text-sm font-bold"
                  onClick={() => setAiFilled(new Set())}
                >
                  {words.aiConfirm}
                </button>
              </div>
            ) : (
              <button type="button" className="ghost-button px-5 py-2 text-sm font-bold" onClick={shareOnWhatsApp}>
                {text.common.share}
              </button>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function IssueList({ title, issues }: { title: string; issues: Issue[] }) {
  const { text } = useLanguage();
  if (issues.length === 0) return null;
  return (
    <div className="space-y-1">
      <p className="field-label">{title}</p>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {issues.map((issue, index) => (
          <li key={`${issue.code}-${issue.field ?? index}`}>{issueText(text, issue)}</li>
        ))}
      </ul>
    </div>
  );
}
