"use client";

import { useState, type FormEvent } from "react";
import { collationPath, parsePollingUnitCode, type ParsedPollingUnit } from "../../lib/followmyvote/pollingUnit";
import { secondBallotKind } from "../../lib/followmyvote/calendar";
import { codeErrorText } from "../../lib/followmyvote/i18n";
import { INEC_LINKS } from "../../lib/followmyvote/readiness";
import { useLanguage } from "./language";

type ValidUnit = Extract<ParsedPollingUnit, { ok: true }>;

type Props = {
  unit: ValidUnit | null;
  onChange: (unit: ValidUnit | null) => void;
};

export function PollingUnitStep({ unit, onChange }: Props) {
  const { text, date } = useLanguage();
  const [input, setInput] = useState("");
  // The parse error itself, so its message follows a change of language.
  const [error, setError] = useState<Extract<ParsedPollingUnit, { ok: false }> | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parsePollingUnitCode(input);
    if (!parsed.ok) {
      setError(parsed);
      return;
    }
    setError(null);
    setInput("");
    onChange(parsed);
  }

  if (unit) {
    const path = collationPath(unit.code);
    const secondBallot = secondBallotKind(unit.code.state);

    return (
      <section className="dashboard-card shadow-civilized space-y-5 p-5 sm:p-8" aria-labelledby="unit-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="metric-label">{text.unit.yourUnit}</p>
            <h2 id="unit-heading" className="font-display text-3xl font-black tracking-tight text-primary">
              {unit.normalized}
            </h2>
            <p className="mt-1 text-on-surface-variant">{unit.stateName}</p>
          </div>
          <button type="button" className="ghost-button px-5 py-2 text-sm font-bold" onClick={() => onChange(null)}>
            {text.unit.change}
          </button>
        </div>

        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-xl bg-surface-container-low p-3">
            <dt className="metric-label">{text.unit.wardCode}</dt>
            <dd className="mt-1 font-semibold">{path.ward}</dd>
          </div>
          <div className="rounded-xl bg-surface-container-low p-3">
            <dt className="metric-label">{text.unit.lgaCode}</dt>
            <dd className="mt-1 font-semibold">{path.lga}</dd>
          </div>
          <div className="rounded-xl bg-surface-container-low p-3">
            <dt className="metric-label">{text.unit.state}</dt>
            <dd className="mt-1 font-semibold">{unit.stateName}</dd>
          </div>
        </dl>

        <div className="space-y-2 text-sm">
          <p className="metric-label">{text.unit.whatYouVoteFor}</p>
          <ul className="space-y-1">
            <li>
              <strong>{date("2027-01-16")}:</strong> {text.unit.firstBallot}
            </li>
            <li>
              <strong>{date("2027-02-06")}:</strong>{" "}
              {text.unit.secondBallot[secondBallot ?? "none"]}
            </li>
          </ul>
        </div>
      </section>
    );
  }

  return (
    <section className="dashboard-card shadow-civilized space-y-4 p-5 sm:p-8" aria-labelledby="find-unit-heading">
      <div>
        <p className="metric-label">{text.unit.step}</p>
        <h2 id="find-unit-heading" className="font-display text-2xl font-black tracking-tight">
          {text.unit.enterTitle}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
          {text.unit.helpBefore}
          <a className="font-semibold text-primary underline underline-offset-4" href={INEC_LINKS.voterVerification} rel="noopener noreferrer" target="_blank">
            {text.unit.helpLink}
          </a>
          {text.unit.helpAfter}
        </p>
      </div>

      <form className="flex flex-col gap-3 sm:flex-row" onSubmit={handleSubmit} noValidate>
        <label className="sr-only" htmlFor="pu-code">
          {text.unit.inputLabel}
        </label>
        <input
          id="pu-code"
          className="civic-input sm:flex-1"
          inputMode="numeric"
          autoComplete="off"
          placeholder={text.unit.placeholder}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "pu-code-error" : undefined}
        />
        <button type="submit" className="primary-button px-6 py-3 font-bold">
          {text.unit.submit}
        </button>
      </form>

      {error ? (
        <p id="pu-code-error" role="alert" className="text-sm font-semibold text-red-700">
          {codeErrorText(text, error)}
        </p>
      ) : null}
    </section>
  );
}
