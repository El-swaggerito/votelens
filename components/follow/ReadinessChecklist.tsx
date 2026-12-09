"use client";

import { useEffect, useState } from "react";
import { READINESS_STEPS, type ReadinessPhase } from "../../lib/followmyvote/readiness";
import { readStored, writeStored } from "./browserStorage";
import { useLanguage } from "./language";

const CHECKLIST_STORAGE_KEY = "votelens.follow.checklist";

const PHASES: ReadinessPhase[] = ["before", "election-day", "after"];

export function ReadinessChecklist() {
  const { text } = useLanguage();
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
          <p className="metric-label">{text.checklist.step}</p>
          <h2 id="checklist-heading" className="font-display text-2xl font-black tracking-tight">
            {text.checklist.title}
          </h2>
        </div>
        <p className="text-sm font-semibold text-primary">
          {text.checklist.progress(completed, READINESS_STEPS.length)}
        </p>
      </div>

      <div
        className="h-2 overflow-hidden rounded-full bg-surface-container-high"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={text.checklist.progressLabel}
      >
        <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${percent}%` }} />
      </div>

      {PHASES.map((phase) => (
        <div key={phase} className="space-y-3">
          <h3 className="field-label">{text.checklist.phases[phase]}</h3>
          <ul className="space-y-3">
            {READINESS_STEPS.filter((step) => step.phase === phase).map((step) => {
              const checked = done.includes(step.id);
              const words = text.checklist.steps[step.id] ?? { title: step.title, detail: step.detail, link: step.link?.label ?? "" };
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
                      {words.title}
                    </label>
                    <p className="text-sm leading-relaxed text-on-surface-variant">{words.detail}</p>
                    {step.link ? (
                      <a
                        className="inline-block text-sm font-semibold text-primary underline underline-offset-4"
                        href={step.link.href}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        {words.link || step.link.label} ↗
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
