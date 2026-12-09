"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  buildCollation,
  wardOfUnit,
  type CollationDraft,
  type CollationParty,
  type CollationUnit,
} from "../../lib/followmyvote/collationForm";
import {
  checkCollation,
  isProblem,
  normalizeParty,
  type CollationReport,
  type Issue,
} from "../../lib/followmyvote/integrity";
import { parsePollingUnitCode, parseWardCode } from "../../lib/followmyvote/pollingUnit";
import { INEC_LINKS } from "../../lib/followmyvote/readiness";
import type { SheetReading } from "../../lib/followmyvote/sheetReader";
import { UNIT_STORAGE_KEY, readStored, removeStored, writeStored } from "./browserStorage";
import { SheetPhotoButton } from "./SheetPhotoButton";

/** Collating a ward takes a while; keep the work on this device between visits. */
const DRAFT_STORAGE_KEY = "votelens.follow.collation";

const AI_FILLED_CLASS = "ring-2 ring-amber-400 bg-amber-50";
const cellKey = (unitId: number, partyId: number) => `vote:${unitId}:${partyId}`;
const codeKey = (unitId: number) => `code:${unitId}`;
const partyKey = (partyId: number) => `party:${partyId}`;

const nextId = (items: { id: number }[]) => items.reduce((max, item) => Math.max(max, item.id), 0) + 1;

function freshDraft(unitCode: string | null): CollationDraft {
  return {
    wardCode: (unitCode && wardOfUnit(unitCode)) ?? "",
    expectedUnits: "",
    parties: [1, 2, 3, 4].map((id) => ({ id, name: "", announced: "" })),
    units: [{ id: 1, code: unitCode ?? "", votes: {} }],
  };
}

/** Accepts only a draft with the expected shape; anything else starts fresh. */
function isDraft(value: unknown): value is CollationDraft {
  const draft = value as CollationDraft | null;
  return (
    typeof draft?.wardCode === "string" &&
    typeof draft.expectedUnits === "string" &&
    Array.isArray(draft.parties) &&
    Array.isArray(draft.units) &&
    draft.parties.every((p) => typeof p?.id === "number" && typeof p.name === "string" && typeof p.announced === "string") &&
    draft.units.every((u) => typeof u?.id === "number" && typeof u.code === "string" && typeof u.votes === "object" && u.votes !== null)
  );
}

type Outcome =
  | { kind: "errors"; errors: string[] }
  | {
      kind: "report";
      ward: string;
      report: CollationReport;
      announced: Record<string, number>;
      unitCount: number;
    };

type AiNotice = { unit: string | null; filled: number; unreadable: number; otherWard: boolean };

function verdict(report: CollationReport, unitCount: number) {
  const problems = report.issues.filter(isProblem);
  if (problems.some((issue) => issue.severity === "error")) {
    return { good: false, text: "The announced ward totals don't match the polling units." };
  }
  if (problems.length > 0) {
    return {
      good: false,
      text: "Some announced totals are higher than the polling units entered so far.",
    };
  }
  const units = unitCount === 1 ? "1 polling unit" : `${unitCount} polling units`;
  return { good: true, text: `The announced ward totals match the ${units} entered.` };
}

function coverageText(report: CollationReport) {
  const { counted, expected, complete } = report.coverage;
  if (complete === true) return `All ${expected} polling units in the ward are included.`;
  if (complete === false) return `${counted} of the ward's ${expected} polling units are included.`;
  return "Add every polling unit in the ward for a full check. If you know how many there are, enter the number above.";
}

type Props = { photoReading: boolean };

export function CollationCheck({ photoReading }: Props) {
  const [draft, setDraft] = useState<CollationDraft>(() => freshDraft(null));
  const [loaded, setLoaded] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [aiFilled, setAiFilled] = useState<ReadonlySet<string>>(new Set());
  const [aiNotice, setAiNotice] = useState<AiNotice | null>(null);

  // Restore after hydration: localStorage isn't available on the server.
  useEffect(() => {
    const saved = readStored<unknown>(DRAFT_STORAGE_KEY, null);
    const unit = readStored<string | null>(UNIT_STORAGE_KEY, null);
    const parsedUnit = unit ? parsePollingUnitCode(unit) : null;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft(isDraft(saved) ? saved : freshDraft(parsedUnit?.ok ? parsedUnit.normalized : null));
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) writeStored(DRAFT_STORAGE_KEY, draft);
  }, [draft, loaded]);

  function edit(change: (current: CollationDraft) => CollationDraft, touched?: string) {
    setDraft(change);
    setOutcome(null);
    if (touched) {
      setAiFilled((current) => {
        if (!current.has(touched)) return current;
        const next = new Set(current);
        next.delete(touched);
        return next;
      });
    }
  }

  const updateParty = (id: number, patch: Partial<CollationParty>) =>
    edit(
      (d) => ({ ...d, parties: d.parties.map((p) => (p.id === id ? { ...p, ...patch } : p)) }),
      patch.name !== undefined ? partyKey(id) : undefined,
    );

  const updateUnit = (id: number, patch: Partial<CollationUnit>) =>
    edit(
      (d) => ({ ...d, units: d.units.map((u) => (u.id === id ? { ...u, ...patch } : u)) }),
      patch.code !== undefined ? codeKey(id) : undefined,
    );

  const updateVote = (unitId: number, partyId: number, value: string) =>
    edit(
      (d) => ({
        ...d,
        units: d.units.map((u) => (u.id === unitId ? { ...u, votes: { ...u.votes, [partyId]: value } } : u)),
      }),
      cellKey(unitId, partyId),
    );

  const addParty = () =>
    edit((d) => ({ ...d, parties: [...d.parties, { id: nextId(d.parties), name: "", announced: "" }] }));

  const addUnit = () =>
    edit((d) => ({ ...d, units: [...d.units, { id: nextId(d.units), code: "", votes: {} }] }));

  const removeUnit = (id: number) => {
    edit((d) => ({ ...d, units: d.units.filter((u) => u.id !== id) }));
    setAiFilled((current) => new Set([...current].filter((key) => !key.startsWith(`vote:${id}:`) && key !== codeKey(id))));
  };

  function startOver() {
    removeStored(DRAFT_STORAGE_KEY);
    const unit = readStored<string | null>(UNIT_STORAGE_KEY, null);
    const parsedUnit = unit ? parsePollingUnitCode(unit) : null;
    setDraft(freshDraft(parsedUnit?.ok ? parsedUnit.normalized : null));
    setOutcome(null);
    setAiFilled(new Set());
    setAiNotice(null);
  }

  /**
   * Puts one photo's figures into the matching unit (by code), or a new one.
   * Fills empty boxes only: never overwrites what someone typed.
   */
  function applyReading(reading: SheetReading) {
    const filled = new Set<string>();
    const code = reading.pollingUnitCode;
    let unreadable = reading.unreadableCount;
    const next: CollationDraft = {
      ...draft,
      parties: draft.parties.map((p) => ({ ...p })),
      units: draft.units.map((u) => ({ ...u, votes: { ...u.votes } })),
    };

    const normalizedCode = (raw: string) => {
      const parsed = parsePollingUnitCode(raw);
      return parsed.ok ? parsed.normalized : null;
    };
    let unit =
      (code && next.units.find((u) => normalizedCode(u.code) === code)) ||
      next.units.find((u) => !u.code.trim() && Object.values(u.votes).every((v) => !v.trim()));
    if (!unit) {
      unit = { id: nextId(next.units), code: "", votes: {} };
      next.units.push(unit);
    }
    if (code && !unit.code.trim()) {
      unit.code = code;
      filled.add(codeKey(unit.id));
    }

    for (const { party, votes } of reading.parties) {
      if (votes === null) {
        unreadable += 1;
        continue;
      }
      let row = next.parties.find((p) => p.name.trim() && normalizeParty(p.name) === normalizeParty(party));
      if (!row) {
        row = next.parties.find((p) => !p.name.trim() && !p.announced.trim());
        if (!row) {
          row = { id: nextId(next.parties), name: "", announced: "" };
          next.parties.push(row);
        }
        row.name = party;
        filled.add(partyKey(row.id));
      }
      if (!unit.votes[row.id]?.trim()) {
        unit.votes[row.id] = String(votes);
        filled.add(cellKey(unit.id, row.id));
      }
    }

    const ward = parseWardCode(next.wardCode);
    setDraft(next);
    setOutcome(null);
    setAiFilled((current) => new Set([...current, ...filled]));
    setAiNotice({
      unit: code,
      filled: [...filled].filter((key) => key.startsWith("vote:")).length,
      unreadable,
      otherWard: Boolean(code && ward.ok && !code.startsWith(`${ward.normalized}/`)),
    });
  }

  function runCheck() {
    const built = buildCollation(draft);
    if (!built.ok) {
      setOutcome({ kind: "errors", errors: built.errors });
      return;
    }
    setOutcome({
      kind: "report",
      ward: built.ward,
      report: checkCollation(built.check),
      announced: built.check.announced,
      unitCount: built.check.children.length,
    });
  }

  function shareOnWhatsApp() {
    if (outcome?.kind !== "report") return;
    const { text } = verdict(outcome.report, outcome.unitCount);
    const lines = [
      `VoteLens ward collation check for ward ${outcome.ward}:`,
      text,
      ...outcome.report.issues.slice(0, 6).map((issue) => `• ${issue.message}`),
      coverageText(outcome.report),
      `Check your own ward: ${window.location.origin}/follow/collation`,
    ];
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener,noreferrer");
  }

  const aiClass = (key: string) => (aiFilled.has(key) ? ` ${AI_FILLED_CLASS}` : "");
  const ward = parseWardCode(draft.wardCode);
  const partyLabel = (party: CollationParty, index: number) => party.name.trim() || `Party ${index + 1}`;
  const namedParties = draft.parties.filter((party) => party.name.trim());

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <p className="editorial-kicker">Step 4 · at collation</p>
        <h1 className="font-display text-3xl font-black leading-tight tracking-[-0.03em] sm:text-5xl">
          Check your ward&apos;s total
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-on-surface-variant sm:text-lg">
          At the ward collation centre, the results of every polling unit in the ward are added up and
          announced. Enter the announced ward totals, then each unit&apos;s figures from{" "}
          <a className="font-semibold text-primary underline underline-offset-4" href={INEC_LINKS.resultViewingPortal} rel="noopener noreferrer" target="_blank">
            INEC&apos;s IReV portal
          </a>
          , and VoteLens adds the units up for you.
        </p>
        <p className="max-w-2xl text-sm leading-relaxed text-on-surface-variant">
          Leave blank anything you don&apos;t have: a blank is skipped, not counted as zero. What you type
          is saved on this device only, so you can come back as more units appear on IReV.
          {photoReading ? " If you use a photo, it is sent to our AI provider to read and is not stored." : ""}
        </p>
      </section>

      <section className="dashboard-card shadow-civilized space-y-4 p-5 sm:p-8" aria-labelledby="ward-heading">
        <h2 id="ward-heading" className="font-display text-xl font-black tracking-tight">
          1. Which ward
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="field-label">Ward code</span>
            <input
              className="civic-input"
              placeholder="e.g. 24/09/05"
              inputMode="numeric"
              value={draft.wardCode}
              onChange={(event) => edit((d) => ({ ...d, wardCode: event.target.value }))}
            />
            <span className="block text-xs text-on-surface-variant">
              {ward.ok
                ? `${ward.stateName} · the first three parts of a polling unit code`
                : "The first three parts of a polling unit code"}
            </span>
          </label>
          <label className="space-y-1">
            <span className="field-label">Polling units in the ward (if you know)</span>
            <input
              className="civic-input"
              inputMode="numeric"
              value={draft.expectedUnits}
              onChange={(event) => edit((d) => ({ ...d, expectedUnits: event.target.value }))}
            />
          </label>
        </div>
      </section>

      <section className="dashboard-card shadow-civilized space-y-4 p-5 sm:p-8" aria-labelledby="announced-heading">
        <div className="space-y-1">
          <h2 id="announced-heading" className="font-display text-xl font-black tracking-tight">
            2. Totals announced for the ward
          </h2>
          <p className="text-sm text-on-surface-variant">
            As announced at the collation centre (Form EC8B), party by party.
          </p>
        </div>
        <div className="space-y-2">
          <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-on-surface-variant sm:grid-cols-[minmax(0,1fr)_9rem]">
            <span>Party</span>
            <span>Announced</span>
          </div>
          {draft.parties.map((party, index) => (
            <div key={party.id} className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2 sm:grid-cols-[minmax(0,1fr)_9rem]">
              <input
                className={`civic-input py-2.5!${aiClass(partyKey(party.id))}`}
                aria-label={`Party ${index + 1} name`}
                placeholder="Party"
                autoCapitalize="characters"
                value={party.name}
                onChange={(event) => updateParty(party.id, { name: event.target.value })}
              />
              <input
                className="civic-input py-2.5!"
                aria-label={`${partyLabel(party, index)} announced ward total`}
                inputMode="numeric"
                value={party.announced}
                onChange={(event) => updateParty(party.id, { announced: event.target.value })}
              />
            </div>
          ))}
          <button type="button" className="text-sm font-semibold text-primary underline underline-offset-4" onClick={addParty}>
            + Add a party
          </button>
        </div>
      </section>

      <section className="dashboard-card shadow-civilized space-y-4 p-5 sm:p-8" aria-labelledby="units-heading">
        <div className="space-y-1">
          <h2 id="units-heading" className="font-display text-xl font-black tracking-tight">
            3. Each polling unit&apos;s result
          </h2>
          <p className="text-sm text-on-surface-variant">
            From each unit&apos;s sheet (Form EC8A) on IReV. Type 0 for a party that got no votes.
          </p>
        </div>

        {photoReading ? (
          <div className="space-y-3 rounded-2xl bg-surface-container-low p-4">
            <p className="text-sm font-semibold">Save typing: let AI read each unit&apos;s sheet</p>
            <SheetPhotoButton label="Add a unit from a photo or screenshot" onReading={applyReading} />
            {aiNotice ? (
              <div className="space-y-1 rounded-xl bg-amber-50 p-3 text-sm text-amber-950" role="status">
                <p>
                  <strong>
                    {`AI read ${aiNotice.filled} figures${aiNotice.unit ? ` for polling unit ${aiNotice.unit}` : ""}.`}
                  </strong>{" "}
                  They&apos;re highlighted. Compare each one with the sheet and correct any mistakes.
                </p>
                {aiNotice.unit ? null : (
                  <p>The unit code couldn&apos;t be read. Type it in from the sheet.</p>
                )}
                {aiNotice.unreadable > 0 ? (
                  <p>
                    {aiNotice.unreadable === 1
                      ? "1 figure couldn't be read clearly and was left blank."
                      : `${aiNotice.unreadable} figures couldn't be read clearly and were left blank.`}
                  </p>
                ) : null}
                {aiNotice.otherWard ? (
                  <p className="font-semibold text-red-800">
                    This sheet is from another ward. Remove it, or check the ward code.
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}

        <ol className="space-y-4">
          {draft.units.map((unit, unitIndex) => (
            <li key={unit.id} className="space-y-3 rounded-2xl bg-surface-container-low p-4">
              <div className="flex items-end gap-3">
                <label className="min-w-0 flex-1 space-y-1">
                  <span className="field-label">{`Polling unit ${unitIndex + 1} code`}</span>
                  <input
                    className={`civic-input py-2.5!${aiClass(codeKey(unit.id))}`}
                    placeholder="e.g. 24/09/05/011"
                    inputMode="numeric"
                    value={unit.code}
                    onChange={(event) => updateUnit(unit.id, { code: event.target.value })}
                  />
                </label>
                <button
                  type="button"
                  className="pb-3 text-sm font-semibold text-red-700 underline underline-offset-4"
                  aria-label={`Remove polling unit ${unitIndex + 1}`}
                  onClick={() => removeUnit(unit.id)}
                >
                  Remove
                </button>
              </div>
              {namedParties.length === 0 ? (
                <p className="text-sm text-on-surface-variant">Add the party names in step 2 first.</p>
              ) : null}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {draft.parties.map((party, partyIndex) =>
                  // Unnamed party rows get boxes here only if they already hold a figure.
                  !party.name.trim() && !unit.votes[party.id]?.trim() ? null : (
                  <label key={party.id} className="space-y-1">
                    <span className="block truncate text-xs font-semibold text-on-surface-variant">
                      {partyLabel(party, partyIndex)}
                    </span>
                    <input
                      className={`civic-input py-2!${aiClass(cellKey(unit.id, party.id))}`}
                      aria-label={`${partyLabel(party, partyIndex)} votes at polling unit ${unitIndex + 1}`}
                      inputMode="numeric"
                      value={unit.votes[party.id] ?? ""}
                      onChange={(event) => updateVote(unit.id, party.id, event.target.value)}
                    />
                  </label>
                  ),
                )}
              </div>
            </li>
          ))}
        </ol>
        <button type="button" className="ghost-button px-5 py-2 text-sm font-bold" onClick={addUnit}>
          + Add a polling unit
        </button>
      </section>

      <section className="space-y-4" aria-live="polite">
        <div className="flex flex-wrap gap-3">
          <button type="button" className="primary-button px-6 py-3 font-bold" onClick={runCheck}>
            Check the ward total
          </button>
          <button type="button" className="ghost-button px-6 py-3 font-bold" onClick={startOver}>
            Start over
          </button>
        </div>

        {outcome?.kind === "errors" ? (
          <div role="alert" className="space-y-1 rounded-2xl bg-red-50 p-5 text-sm text-red-800">
            <p className="font-bold">Fix these first:</p>
            <ul className="list-disc space-y-1 pl-5">
              {outcome.errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {outcome?.kind === "report" ? (
          <Result
            outcome={outcome}
            aiFilledCount={aiFilled.size}
            onConfirmAi={() => setAiFilled(new Set())}
            onShare={shareOnWhatsApp}
          />
        ) : null}
      </section>

      <p className="text-xs leading-relaxed text-on-surface-variant">
        VoteLens is an independent civic project and is not affiliated with INEC. A difference here is a
        reason to look closer, not proof of fraud: check your figures first. <Link className="underline" href="/follow">Back to Follow My Vote</Link>
      </p>
    </div>
  );
}

function Result({
  outcome,
  aiFilledCount,
  onConfirmAi,
  onShare,
}: {
  outcome: Extract<Outcome, { kind: "report" }>;
  aiFilledCount: number;
  onConfirmAi: () => void;
  onShare: () => void;
}) {
  const { report, announced, unitCount } = outcome;
  const { good, text } = verdict(report, unitCount);
  const normalizedAnnounced = Object.fromEntries(
    Object.entries(announced).map(([party, count]) => [normalizeParty(party), count]),
  );
  const parties = [...new Set([...Object.keys(normalizedAnnounced), ...Object.keys(report.computed)])].sort();
  const problems = report.issues.filter(isProblem);
  const notes = report.issues.filter((issue) => !isProblem(issue));

  return (
    <div className={`space-y-4 rounded-2xl p-5 ${good ? "bg-secondary-container" : "bg-red-50"}`}>
      <p className={`font-display text-lg font-black ${good ? "text-primary" : "text-red-800"}`}>{text}</p>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-[11px] uppercase tracking-[0.08em] text-on-surface-variant">
            <tr>
              <th className="py-1 pr-3 font-bold">Party</th>
              <th className="py-1 pr-3 text-right font-bold">Announced</th>
              <th className="py-1 pr-3 text-right font-bold">Units add up to</th>
              <th className="py-1 text-right font-bold">Difference</th>
            </tr>
          </thead>
          <tbody>
            {parties.map((party) => {
              const declared = normalizedAnnounced[party];
              const sum = report.computed[party] ?? 0;
              const difference = declared === undefined ? null : declared - sum;
              return (
                <tr key={party} className="border-t border-black/5">
                  <td className="py-1.5 pr-3 font-semibold">{party}</td>
                  <td className="py-1.5 pr-3 text-right tabular-nums">{declared ?? "–"}</td>
                  <td className="py-1.5 pr-3 text-right tabular-nums">{sum}</td>
                  <td className={`py-1.5 text-right tabular-nums ${difference ? "font-bold text-red-800" : ""}`}>
                    {difference === null ? "–" : difference > 0 ? `+${difference}` : difference}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <IssueList title="What doesn't add up" issues={problems} />
      <IssueList title="Not fully checked" issues={notes} />
      <p className="text-sm">{coverageText(report)}</p>

      {!good ? (
        <p className="text-sm leading-relaxed">
          Check that you copied each figure correctly, and that no unit is missing or entered twice. If
          the difference is real, keep your notes and photos and share them with an accredited observer
          group.
        </p>
      ) : null}

      {aiFilledCount > 0 ? (
        // As on the unit check: nothing is shared until a person has compared
        // every AI-filled figure with its sheet.
        <div className="space-y-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
          <p>
            {aiFilledCount === 1
              ? "1 box filled in by AI is still highlighted."
              : `${aiFilledCount} boxes filled in by AI are still highlighted.`}{" "}
            Compare them with the sheets before you trust or share this result.
          </p>
          <button type="button" className="ghost-button px-5 py-2 text-sm font-bold" onClick={onConfirmAi}>
            I&apos;ve checked them against the sheets
          </button>
        </div>
      ) : (
        <button type="button" className="ghost-button px-5 py-2 text-sm font-bold" onClick={onShare}>
          Share on WhatsApp
        </button>
      )}
    </div>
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
