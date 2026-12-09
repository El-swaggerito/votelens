"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "./language";
import {
  ELECTION_CALENDAR,
  daysUntil,
  nextMilestone,
} from "../../lib/followmyvote/calendar";

export function ElectionCountdown() {
  const { text, date } = useLanguage();
  const describeDays = (days: number) =>
    days === 0 ? text.countdown.today : days === 1 ? text.countdown.tomorrow : text.countdown.inDays(days);
  const labelOf = (milestone: { id: string; label: string }) => text.milestones[milestone.id] ?? milestone.label;
  // The clock is read after hydration so server and client HTML agree.
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 60 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  const upcoming = now ? nextMilestone(now) : null;

  return (
    <div className="dashboard-card shadow-civilized p-5 sm:p-6">
      {now && upcoming ? (
        <p className="font-display text-lg font-bold sm:text-xl">
          <span className="text-primary">{describeDays(daysUntil(upcoming.date, now))}:</span>{" "}
          {labelOf(upcoming)}
        </p>
      ) : now ? (
        <p className="font-display text-lg font-bold">{text.countdown.complete}</p>
      ) : (
        <p className="font-display text-lg font-bold text-on-surface-variant">{text.countdown.loading}</p>
      )}

      <ol className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        {ELECTION_CALENDAR.map((milestone) => {
          const past = now ? daysUntil(milestone.date, now) < 0 : false;
          return (
            <li
              key={milestone.id}
              className={`flex gap-3 rounded-xl bg-surface-container-low px-3 py-2 ${past ? "opacity-50" : ""}`}
            >
              <span className="w-28 shrink-0 font-semibold text-primary">
                {date(milestone.date)}
              </span>
              <span className={past ? "line-through" : ""}>{labelOf(milestone)}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-on-surface-variant">
        {text.countdown.source}
      </p>
    </div>
  );
}
