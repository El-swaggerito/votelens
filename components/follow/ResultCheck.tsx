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
import { parsePollingUnitCode } from "../../lib/followmyvote/pollingUnit";
import { INEC_LINKS } from "../../lib/followmyvote/readiness";
import type { SheetReading } from "../../lib/followmyvote/sheetReader";
import { SheetPhotoButton } from "./SheetPhotoButton";

const SHEET_FIELDS = [
  { key: "registeredVoters", label: "Registered voters" },
  { key: "accreditedVoters", label: "Accredited voters" },
  { key: "rejectedVotes", label: "Rejected votes" },
  { key: "totalValidVotes", label: "Total valid votes" },
  { key: "totalVotesCast", label: "Total votes cast" },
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

/** "" means "not entered"; anything else must parse, or it is flagged as invalid. */
function parseCount(value: string): number | undefined {
  const trimmed = value.replace(/[,\s]/g, "");
  if (!trimmed) return undefined;
  return /^\d+$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}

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

function verdictText(report: Report) {
  switch (report.verdict) {
    case "match":
      return report.partial
        ? "Every figure you could compare matches, and nothing fails to add up."
        : "Both records match and add up.";
    case "mismatch":
      return "The two records do not match.";
    case "sheet-problem":
      return "The records match each other, but the figures do not add up.";
    case "invalid-input":
      return "Some figures aren't whole numbers. Fix them and check again.";
    case "poster-only":
      return report.good
        ? "The sheet from your unit adds up. Enter the IReV figures when they appear to compare."
        : "The sheet from your unit does not add up.";
    case "irev-only":
      return report.good
        ? "The IReV upload adds up. Enter the figures announced at your unit to compare."
        : "The IReV upload does not add up.";
  }
}

const SIDE_LABELS: Record<Side, string> = { poster: "sheet at your unit", irev: "IReV sheet" };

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
  const [formError, setFormError] = useState<string | null>(null);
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
      setFormError(
        `Add the party name for row ${unnamed.join(", ")}, or clear its figures.`,
      );
      setReport(null);
      return;
    }

    const poster = buildSheet("poster", rows, fields);
    const irev = buildSheet("irev", rows, fields);

    if (!poster.entered && !irev.entered) {
      setFormError("Enter at least one party and its votes.");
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
      `VoteLens result check${unitCode ? ` for polling unit ${unitCode}` : ""}:`,
      verdictText(report),
      ...[...report.comparisonIssues, ...report.posterIssues, ...report.irevIssues, ...report.notes]
        .slice(0, 6)
        .map((issue) => `• ${issue.message}`),
      `Check your own unit: ${window.location.origin}/follow`,
    ];
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener,noreferrer");
  }

  const good = report?.good ?? false;

  return (
    <section className="dashboard-card shadow-civilized space-y-6 p-5 sm:p-8" aria-labelledby="check-heading">
      <div className="space-y-2">
        <p className="metric-label">Step 3 · after the count</p>
        <h2 id="check-heading" className="font-display text-2xl font-black tracking-tight">
          Check your unit&apos;s result
        </h2>
        <p className="text-sm leading-relaxed text-on-surface-variant">
          Copy the figures from the Form EC8A posted at your unit, and from your unit&apos;s sheet on{" "}
          <a className="font-semibold text-primary underline underline-offset-4" href={INEC_LINKS.resultViewingPortal} rel="noopener noreferrer" target="_blank">
            INEC&apos;s IReV portal
          </a>
          . Leave blank anything you can&apos;t read: a blank is skipped, not counted as zero. Type 0 for
          a party that got no votes.{" "}
          {photoReading
            ? "Typed figures stay on your device. If you use a photo, it is sent to our AI provider to read and is not stored."
            : "The figures stay on your device."}
        </p>
      </div>

      {photoReading ? (
        <div className="space-y-3 rounded-2xl bg-surface-container-low p-4">
          <p className="text-sm font-semibold">Save typing: let AI read a photo of each sheet</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <SheetPhotoButton label="Photo of the sheet at your unit" onReading={(reading) => applyReading("poster", reading)} />
            <SheetPhotoButton label="Photo or screenshot from IReV" onReading={(reading) => applyReading("irev", reading)} />
          </div>
          {(["poster", "irev"] as const).map((side) => {
            const notice = aiNotices[side];
            if (!notice) return null;
            return (
              <div key={side} className="space-y-1 rounded-xl bg-amber-50 p-3 text-sm text-amber-950" role="status">
                <p>
                  <strong>{`AI read ${notice.filled} figures from the ${SIDE_LABELS[side]}.`}</strong>{" "}
                  They&apos;re highlighted. Compare each one with the sheet and correct any mistakes before
                  you check.
                </p>
                {notice.unreadable > 0 ? (
                  <p>
                    {notice.unreadable === 1
                      ? "1 figure couldn't be read clearly and was left blank. Type it in if you can read it."
                      : `${notice.unreadable} figures couldn't be read clearly and were left blank. Type them in if you can read them.`}
                  </p>
                ) : null}
                {notice.otherUnit ? (
                  <p className="font-semibold text-red-800">
                    This sheet shows polling unit {notice.otherUnit}, not your unit {unitCode}. Make sure it&apos;s the
                    right sheet.
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}

      <div className="space-y-2">
        <div className="grid grid-cols-[minmax(0,1fr)_5.5rem_5.5rem] gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-on-surface-variant sm:grid-cols-[minmax(0,1fr)_8rem_8rem]">
          <span>Party</span>
          <span>At your unit</span>
          <span>On IReV</span>
        </div>

        {rows.map((row, index) => (
          <div key={row.id} className="grid grid-cols-[minmax(0,1fr)_5.5rem_5.5rem] gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_8rem]">
            <input
              className={`civic-input py-2.5!${aiClass(rowCell(row.id, "party"))}`}
              aria-label={`Party ${index + 1} name`}
              placeholder="Party"
              autoCapitalize="characters"
              value={row.party}
              onChange={(event) => updateRow(row.id, { party: event.target.value })}
            />
            <input
              className={`civic-input py-2.5!${aiClass(rowCell(row.id, "poster"))}`}
              aria-label={`Party ${index + 1} votes at your unit`}
              inputMode="numeric"
              value={row.poster}
              onChange={(event) => updateRow(row.id, { poster: event.target.value })}
            />
            <input
              className={`civic-input py-2.5!${aiClass(rowCell(row.id, "irev"))}`}
              aria-label={`Party ${index + 1} votes on IReV`}
              inputMode="numeric"
              value={row.irev}
              onChange={(event) => updateRow(row.id, { irev: event.target.value })}
            />
          </div>
        ))}

        <button type="button" className="text-sm font-semibold text-primary underline underline-offset-4" onClick={addRow}>
          + Add a party
        </button>
      </div>

      <div className="space-y-2">
        <p className="field-label">Totals on the sheet</p>
        {SHEET_FIELDS.map(({ key, label }) => (
          <div key={key} className="grid grid-cols-[minmax(0,1fr)_5.5rem_5.5rem] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_8rem]">
            <span className="text-sm">{label}</span>
            <input
              className={`civic-input py-2.5!${aiClass(fieldCell(key, "poster"))}`}
              aria-label={`${label} at your unit`}
              inputMode="numeric"
              value={fields[key].poster}
              onChange={(event) => updateField(key, "poster", event.target.value)}
            />
            <input
              className={`civic-input py-2.5!${aiClass(fieldCell(key, "irev"))}`}
              aria-label={`${label} on IReV`}
              inputMode="numeric"
              value={fields[key].irev}
              onChange={(event) => updateField(key, "irev", event.target.value)}
            />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" className="primary-button px-6 py-3 font-bold" onClick={runCheck}>
          Check the figures
        </button>
        <button type="button" className="ghost-button px-6 py-3 font-bold" onClick={reset}>
          Clear
        </button>
      </div>

      <div aria-live="polite">
        {formError ? (
          <p role="alert" className="text-sm font-semibold text-red-700">
            {formError}
          </p>
        ) : null}

        {report ? (
          <div className={`space-y-4 rounded-2xl p-5 ${good ? "bg-secondary-container" : "bg-red-50"}`}>
            <p className={`font-display text-lg font-black ${good ? "text-primary" : "text-red-800"}`}>
              {verdictText(report)}
            </p>
            <IssueList title="Differences between the two records" issues={report.comparisonIssues} />
            <IssueList title="Problems on the sheet from your unit" issues={report.posterIssues} />
            <IssueList title="Problems on the IReV upload" issues={report.irevIssues} />
            <IssueList title="Not checked" issues={report.notes} />
            {!good && report.verdict !== "invalid-input" ? (
              <p className="text-sm leading-relaxed">
                Check that you copied each figure correctly first. If the difference is real, keep your
                photo of the posted sheet and share it with an accredited observer group.
              </p>
            ) : null}
            {report.verdict === "invalid-input" ? null : aiFilled.size > 0 ? (
              // AI misreads happen on corrected figures (seen in real-photo tests), and a
              // misread can look like a discrepancy. Nothing gets shared until a person
              // has compared every AI-filled figure with the sheet.
              <div className="space-y-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
                <p>
                  {aiFilled.size === 1
                    ? "1 box filled in by AI is still highlighted."
                    : `${aiFilled.size} boxes filled in by AI are still highlighted.`}{" "}
                  Compare them with the sheet before you trust or share this result.
                </p>
                <button
                  type="button"
                  className="ghost-button px-5 py-2 text-sm font-bold"
                  onClick={() => setAiFilled(new Set())}
                >
                  I&apos;ve checked them against the sheet
                </button>
              </div>
            ) : (
              <button type="button" className="ghost-button px-5 py-2 text-sm font-bold" onClick={shareOnWhatsApp}>
                Share on WhatsApp
              </button>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function IssueList({ title, issues }: { title: string; issues: Issue[] }) {
  if (issues.length === 0) return null;
  return (
    <div className="space-y-1">
      <p className="field-label">{title}</p>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {issues.map((issue, index) => (
          <li key={`${issue.code}-${issue.field ?? index}`}>{issue.message}</li>
        ))}
      </ul>
    </div>
  );
}
