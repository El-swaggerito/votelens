"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  buildCollation,
  wardOfUnit,
  type CollationDraft,
  type CollationError,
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
import { collationErrorText, issueText, type FollowText } from "../../lib/followmyvote/i18n";
import { parsePollingUnitCode, parseWardCode } from "../../lib/followmyvote/pollingUnit";
import { INEC_LINKS } from "../../lib/followmyvote/readiness";
import type { SheetReading } from "../../lib/followmyvote/sheetReader";
import { UNIT_STORAGE_KEY, readStored, removeStored, writeStored } from "./browserStorage";
import { FollowHeader } from "./FollowHeader";
import { DraftNotice, LanguageProvider, useLanguage } from "./language";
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
  | { kind: "errors"; errors: CollationError[] }
  | {
      kind: "report";
      ward: string;
      report: CollationReport;
      announced: Record<string, number>;
      unitCount: number;
    };

type AiNotice = { unit: string | null; filled: number; unreadable: number; otherWard: boolean };

function verdict(report: CollationReport, unitCount: number, words: FollowText["collation"]) {
  const problems = report.issues.filter(isProblem);
  if (problems.some((issue) => issue.severity === "error")) {
    return { good: false, text: words.verdicts.bad };
  }
  if (problems.length > 0) return { good: false, text: words.verdicts.warning };
  return { good: true, text: words.verdicts.good(unitCount) };
}

function coverageText(report: CollationReport, words: FollowText["collation"]) {
  const { counted, expected, complete } = report.coverage;
  if (complete === true) return words.coverage.complete(expected ?? counted);
  if (complete === false) return words.coverage.partial(counted, expected ?? counted);
  return words.coverage.unknown;
}

/** The whole /follow/collation page, with its own language picker. */
export function CollationCheckPage(props: Props) {
  return (
    <LanguageProvider>
      <div className="flex-1 bg-surface text-on-surface">
        <FollowHeader />
        <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
          <DraftNotice />
          <CollationCheck {...props} />
        </main>
      </div>
    </LanguageProvider>
  );
}

type Props = { photoReading: boolean };

export function CollationCheck({ photoReading }: Props) {
  const { text } = useLanguage();
  const words = text.collation;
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
    const lines = [
      words.shareTitle(outcome.ward),
      verdict(outcome.report, outcome.unitCount, words).text,
      ...outcome.report.issues.slice(0, 6).map((issue) => `• ${issueText(text, issue)}`),
      coverageText(outcome.report, words),
      words.shareCta(`${window.location.origin}/follow/collation`),
    ];
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener,noreferrer");
  }

  const aiClass = (key: string) => (aiFilled.has(key) ? ` ${AI_FILLED_CLASS}` : "");
  const ward = parseWardCode(draft.wardCode);
  const partyLabel = (party: CollationParty, index: number) => party.name.trim() || text.common.partyN(index + 1);
  const namedParties = draft.parties.filter((party) => party.name.trim());

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <p className="editorial-kicker">{words.kicker}</p>
        <h1 className="font-display text-3xl font-black leading-tight tracking-[-0.03em] sm:text-5xl">
          {words.title}
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-on-surface-variant sm:text-lg">
          {words.introBefore}
          <a className="font-semibold text-primary underline underline-offset-4" href={INEC_LINKS.resultViewingPortal} rel="noopener noreferrer" target="_blank">
            {words.introLink}
          </a>
          {words.introAfter}
        </p>
        <p className="max-w-2xl text-sm leading-relaxed text-on-surface-variant">
          {words.storage}
          {photoReading ? ` ${words.photoPrivacy}` : ""}
        </p>
      </section>

      <section className="dashboard-card shadow-civilized space-y-4 p-5 sm:p-8" aria-labelledby="ward-heading">
        <h2 id="ward-heading" className="font-display text-xl font-black tracking-tight">
          {words.wardTitle}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="field-label">{words.wardCode}</span>
            <input
              className="civic-input"
              placeholder={words.wardPlaceholder}
              inputMode="numeric"
              value={draft.wardCode}
              onChange={(event) => edit((d) => ({ ...d, wardCode: event.target.value }))}
            />
            <span className="block text-xs text-on-surface-variant">
              {ward.ok ? `${ward.stateName} · ${words.wardHint}` : words.wardHint}
            </span>
          </label>
          <label className="space-y-1">
            <span className="field-label">{words.expectedUnits}</span>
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
            {words.announcedTitle}
          </h2>
          <p className="text-sm text-on-surface-variant">
            {words.announcedHelp}
          </p>
        </div>
        <div className="space-y-2">
          <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-on-surface-variant sm:grid-cols-[minmax(0,1fr)_9rem]">
            <span>{text.common.party}</span>
            <span>{words.announcedColumn}</span>
          </div>
          {draft.parties.map((party, index) => (
            <div key={party.id} className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2 sm:grid-cols-[minmax(0,1fr)_9rem]">
              <input
                className={`civic-input py-2.5!${aiClass(partyKey(party.id))}`}
                aria-label={text.common.partyNameAria(index + 1)}
                placeholder={text.common.party}
                autoCapitalize="characters"
                value={party.name}
                onChange={(event) => updateParty(party.id, { name: event.target.value })}
              />
              <input
                className="civic-input py-2.5!"
                aria-label={words.announcedAria(partyLabel(party, index))}
                inputMode="numeric"
                value={party.announced}
                onChange={(event) => updateParty(party.id, { announced: event.target.value })}
              />
            </div>
          ))}
          <button type="button" className="text-sm font-semibold text-primary underline underline-offset-4" onClick={addParty}>
            {text.resultCheck.addParty}
          </button>
        </div>
      </section>

      <section className="dashboard-card shadow-civilized space-y-4 p-5 sm:p-8" aria-labelledby="units-heading">
        <div className="space-y-1">
          <h2 id="units-heading" className="font-display text-xl font-black tracking-tight">
            {words.unitsTitle}
          </h2>
          <p className="text-sm text-on-surface-variant">
            {words.unitsHelp}
          </p>
        </div>

        {photoReading ? (
          <div className="space-y-3 rounded-2xl bg-surface-container-low p-4">
            <p className="text-sm font-semibold">{words.photoTitle}</p>
            <SheetPhotoButton label={words.photoButton} onReading={applyReading} />
            {aiNotice ? (
              <div className="space-y-1 rounded-xl bg-amber-50 p-3 text-sm text-amber-950" role="status">
                <p>
                  <strong>{words.aiRead(aiNotice.filled, aiNotice.unit)}</strong> {words.aiHighlighted}
                </p>
                {aiNotice.unit ? null : <p>{words.aiNoCode}</p>}
                {aiNotice.unreadable > 0 ? <p>{text.common.aiUnreadable(aiNotice.unreadable)}</p> : null}
                {aiNotice.otherWard ? (
                  <p className="font-semibold text-red-800">{words.aiOtherWard}</p>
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
                  <span className="field-label">{words.unitCode(unitIndex + 1)}</span>
                  <input
                    className={`civic-input py-2.5!${aiClass(codeKey(unit.id))}`}
                    placeholder={words.unitPlaceholder}
                    inputMode="numeric"
                    value={unit.code}
                    onChange={(event) => updateUnit(unit.id, { code: event.target.value })}
                  />
                </label>
                <button
                  type="button"
                  className="pb-3 text-sm font-semibold text-red-700 underline underline-offset-4"
                  aria-label={words.removeAria(unitIndex + 1)}
                  onClick={() => removeUnit(unit.id)}
                >
                  {words.remove}
                </button>
              </div>
              {namedParties.length === 0 ? (
                <p className="text-sm text-on-surface-variant">{words.namePartiesFirst}</p>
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
                      aria-label={words.unitVotesAria(partyLabel(party, partyIndex), unitIndex + 1)}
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
          {words.addUnit}
        </button>
      </section>

      <section className="space-y-4" aria-live="polite">
        <div className="flex flex-wrap gap-3">
          <button type="button" className="primary-button px-6 py-3 font-bold" onClick={runCheck}>
            {words.check}
          </button>
          <button type="button" className="ghost-button px-6 py-3 font-bold" onClick={startOver}>
            {words.startOver}
          </button>
        </div>

        {outcome?.kind === "errors" ? (
          <div role="alert" className="space-y-1 rounded-2xl bg-red-50 p-5 text-sm text-red-800">
            <p className="font-bold">{words.fixFirst}</p>
            <ul className="list-disc space-y-1 pl-5">
              {outcome.errors.map((error) => (
                <li key={error.message}>{collationErrorText(text, error)}</li>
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
        {words.footer}{" "}
        <Link className="underline" href="/follow">
          {words.back}
        </Link>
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
  const { text: words } = useLanguage();
  const collation = words.collation;
  const { report, announced, unitCount } = outcome;
  const { good, text } = verdict(report, unitCount, collation);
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
              <th className="py-1 pr-3 font-bold">{words.common.party}</th>
              <th className="py-1 pr-3 text-right font-bold">{collation.table.announced}</th>
              <th className="py-1 pr-3 text-right font-bold">{collation.table.sum}</th>
              <th className="py-1 text-right font-bold">{collation.table.difference}</th>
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

      <IssueList title={collation.problems} issues={problems} />
      <IssueList title={collation.notes} issues={notes} />
      <p className="text-sm">{coverageText(report, collation)}</p>

      {!good ? (
        <p className="text-sm leading-relaxed">{collation.advice}</p>
      ) : null}

      {aiFilledCount > 0 ? (
        // As on the unit check: nothing is shared until a person has compared
        // every AI-filled figure with its sheet.
        <div className="space-y-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-950">
          <p>
            {words.common.aiPending(aiFilledCount)} {collation.aiPendingAfter}
          </p>
          <button type="button" className="ghost-button px-5 py-2 text-sm font-bold" onClick={onConfirmAi}>
            {collation.aiConfirm}
          </button>
        </div>
      ) : (
        <button type="button" className="ghost-button px-5 py-2 text-sm font-bold" onClick={onShare}>
          {words.common.share}
        </button>
      )}
    </div>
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
