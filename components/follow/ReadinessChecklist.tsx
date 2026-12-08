"use client";

import { useEffect, useState } from "react";
import { READINESS_STEPS, type ReadinessPhase } from "../../lib/followmyvote/readiness";
import { readStored, writeStored } from "./browserStorage";

const CHECKLIST_STORAGE_KEY = "votelens.follow.checklist";

const PHASES: { id: ReadinessPhase; label: string }[] = [
  { id: "before", label: "Before election day" },
  { id: "election-day", label: "On election day" },
  { id: "after", label: "After the count" },
];

export function ReadinessChecklist() {
  const [done, setDone] = useState<string[]>([]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDone(readStored<string[]>(CHECKLIST_STORAGE_KEY, []));
  }, []);

  function toggle(stepId: string) {
    setDone((current) => {
      const next = current.includes(stepId)
        ? current.filter((id) => id !== stepId)
        : [...current, stepId];
      writeStored(CHECKLIST_STORAGE_KEY, next);
      return next;
    });
  }

  const completed = READINESS_STEPS.filter((step) => done.includes(step.id)).length;
  const percent = Math.round((completed / READINESS_STEPS.length) * 100);

  return (
    <section className="dashboard-card shadow-civilized space-y-6 p-5 sm:p-8" aria-labelledby="checklist-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="metric-label">Step 2</p>
          <h2 id="checklist-heading" className="font-display text-2xl font-black tracking-tight">
            Your voting checklist
          </h2>
        </div>
        <p className="text-sm font-semibold text-primary">
          {completed} of {READINESS_STEPS.length} done
        </p>
      </div>

      <div
        className="h-2 overflow-hidden rounded-full bg-surface-container-high"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label="Checklist progress"
      >
        <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${percent}%` }} />
      </div>

      {PHASES.map((phase) => (
        <div key={phase.id} className="space-y-3">
          <h3 className="field-label">{phase.label}</h3>
          <ul className="space-y-3">
            {READINESS_STEPS.filter((step) => step.phase === phase.id).map((step) => {
              const checked = done.includes(step.id);
              return (
                <li key={step.id} className="flex gap-3 rounded-xl bg-surface-container-low p-4">
                  <input
                    id={`step-${step.id}`}
                    type="checkbox"
                    className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary)]"
                    checked={checked}
                    onChange={() => toggle(step.id)}
                  />
                  <div className="space-y-1">
                    <label htmlFor={`step-${step.id}`} className={`font-semibold ${checked ? "text-on-surface-variant line-through" : ""}`}>
                      {step.title}
                    </label>
                    <p className="text-sm leading-relaxed text-on-surface-variant">{step.detail}</p>
                    {step.link ? (
                      <a
                        className="inline-block text-sm font-semibold text-primary underline underline-offset-4"
                        href={step.link.href}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        {step.link.label} ↗
                      </a>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
