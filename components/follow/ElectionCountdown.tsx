"use client";

import { useEffect, useState } from "react";
import {
  ELECTION_CALENDAR,
  daysUntil,
  formatNigerianDate,
  nextMilestone,
} from "../../lib/followmyvote/calendar";

function describeDays(days: number) {
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

export function ElectionCountdown() {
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
          {upcoming.label}
        </p>
      ) : now ? (
        <p className="font-display text-lg font-bold">The 2027 general election calendar is complete.</p>
      ) : (
        <p className="font-display text-lg font-bold text-on-surface-variant">Loading the calendar…</p>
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
                {formatNigerianDate(milestone.date)}
              </span>
              <span className={past ? "line-through" : ""}>{milestone.label}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-xs text-on-surface-variant">
        Dates from INEC&apos;s revised timetable for the 2027 general elections.
      </p>
    </div>
  );
}
