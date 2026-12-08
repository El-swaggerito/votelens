"use client";

import { useState, type FormEvent } from "react";
import { collationPath, parsePollingUnitCode, type ParsedPollingUnit } from "../../lib/followmyvote/pollingUnit";
import { secondBallotFor } from "../../lib/followmyvote/calendar";
import { INEC_LINKS } from "../../lib/followmyvote/readiness";

type ValidUnit = Extract<ParsedPollingUnit, { ok: true }>;

type Props = {
  unit: ValidUnit | null;
  onChange: (unit: ValidUnit | null) => void;
};

export function PollingUnitStep({ unit, onChange }: Props) {
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parsePollingUnitCode(input);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setError(null);
    setInput("");
    onChange(parsed);
  }

  if (unit) {
    const path = collationPath(unit.code);
    const secondBallot = secondBallotFor(unit.code.state);

    return (
      <section className="dashboard-card shadow-civilized space-y-5 p-5 sm:p-8" aria-labelledby="unit-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="metric-label">Your polling unit</p>
            <h2 id="unit-heading" className="font-display text-3xl font-black tracking-tight text-primary">
              {unit.normalized}
            </h2>
            <p className="mt-1 text-on-surface-variant">{unit.stateName}</p>
          </div>
          <button type="button" className="ghost-button px-5 py-2 text-sm font-bold" onClick={() => onChange(null)}>
            Change unit
          </button>
        </div>

        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-xl bg-surface-container-low p-3">
            <dt className="metric-label">Ward code</dt>
            <dd className="mt-1 font-semibold">{path.ward}</dd>
          </div>
          <div className="rounded-xl bg-surface-container-low p-3">
            <dt className="metric-label">LGA code</dt>
            <dd className="mt-1 font-semibold">{path.lga}</dd>
          </div>
          <div className="rounded-xl bg-surface-container-low p-3">
            <dt className="metric-label">State</dt>
            <dd className="mt-1 font-semibold">{unit.stateName}</dd>
          </div>
        </dl>

        <div className="space-y-2 text-sm">
          <p className="metric-label">What you vote for here</p>
          <ul className="space-y-1">
            <li>
              <strong>16 Jan 2027:</strong> President and National Assembly
            </li>
            <li>
              <strong>6 Feb 2027:</strong>{" "}
              {secondBallot ?? "No election in the FCT on this date"}
            </li>
          </ul>
        </div>
      </section>
    );
  }

  return (
    <section className="dashboard-card shadow-civilized space-y-4 p-5 sm:p-8" aria-labelledby="find-unit-heading">
      <div>
        <p className="metric-label">Step 1</p>
        <h2 id="find-unit-heading" className="font-display text-2xl font-black tracking-tight">
          Enter your polling unit code
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
          It is on your PVC and in your result on{" "}
          <a className="font-semibold text-primary underline underline-offset-4" href={INEC_LINKS.voterVerification} rel="noopener noreferrer" target="_blank">
            INEC&apos;s voter verification portal
          </a>
          . We only keep the code, in this browser.
        </p>
      </div>

      <form className="flex flex-col gap-3 sm:flex-row" onSubmit={handleSubmit} noValidate>
        <label className="sr-only" htmlFor="pu-code">
          Polling unit code
        </label>
        <input
          id="pu-code"
          className="civic-input sm:flex-1"
          inputMode="numeric"
          autoComplete="off"
          placeholder="e.g. 24/09/05/011"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "pu-code-error" : undefined}
        />
        <button type="submit" className="primary-button px-6 py-3 font-bold">
          Follow this unit
        </button>
      </form>

      {error ? (
        <p id="pu-code-error" role="alert" className="text-sm font-semibold text-red-700">
          {error}
        </p>
      ) : null}
    </section>
  );
}
