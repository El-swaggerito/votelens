"use client";

import Link from "next/link";
import { useState } from "react";

type Action = "confirm" | "unsubscribe";

const COPY: Record<
  Action,
  {
    endpoint: string;
    heading: string;
    explanation: string;
    buttonLabel: string;
    done: (unitCode?: string) => string;
  }
> = {
  confirm: {
    endpoint: "/api/follow/confirm",
    heading: "Confirm your reminders",
    explanation:
      "Press the button to start election reminders for your polling unit. If you didn't ask for them, close this page and nothing will be sent.",
    buttonLabel: "Confirm my reminders",
    done: (unitCode) =>
      `You're confirmed${unitCode ? ` for polling unit ${unitCode}` : ""}. Every reminder will include a link to stop them.`,
  },
  unsubscribe: {
    endpoint: "/api/follow/unsubscribe",
    heading: "Stop reminders",
    explanation: "Press the button to stop reminders and delete your contact from VoteLens.",
    buttonLabel: "Stop my reminders",
    done: () => "Done. Your reminders have stopped and your contact has been deleted.",
  },
};

type Props = { token: string | null; action: Action };

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "done"; unitCode?: string }
  | { kind: "error"; message: string };

/**
 * One button that sends a token from an emailed link. The action waits for a
 * click because mail scanners open links automatically.
 */
export function TokenAction({ token, action }: Props) {
  const { endpoint, heading, explanation, buttonLabel, done } = COPY[action];
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function submit() {
    if (!token) return;
    setStatus({ kind: "sending" });
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const body = (await response.json().catch(() => ({}))) as { error?: string; unitCode?: string };
      if (!response.ok) {
        setStatus({ kind: "error", message: body.error ?? "Something went wrong. Please try again." });
        return;
      }
      setStatus({ kind: "done", unitCode: body.unitCode });
    } catch {
      setStatus({ kind: "error", message: "We couldn't reach VoteLens. Check your connection and try again." });
    }
  }

  return (
    <main className="mx-auto w-full max-w-xl flex-1 space-y-6 px-4 py-12 sm:px-6">
      <Link href="/" className="font-display text-xl font-black text-primary">
        VoteLens
      </Link>

      <section className="dashboard-card shadow-civilized space-y-4 p-5 sm:p-8" aria-live="polite">
        <h1 className="font-display text-2xl font-black tracking-tight">{heading}</h1>

        {!token ? (
          <p className="text-sm">
            This link is incomplete. Open it again from the message we sent, or start from the{" "}
            <Link href="/follow" className="font-semibold text-primary underline underline-offset-4">
              Follow My Vote page
            </Link>
            .
          </p>
        ) : status.kind === "done" ? (
          <>
            <p className="rounded-xl bg-secondary-container p-4 font-semibold text-primary">
              {done(status.unitCode)}
            </p>
            <Link href="/follow" className="inline-block text-sm font-semibold text-primary underline underline-offset-4">
              Go to Follow My Vote
            </Link>
          </>
        ) : (
          <>
            <p className="text-sm leading-relaxed text-on-surface-variant">{explanation}</p>
            {status.kind === "error" ? (
              <p role="alert" className="text-sm font-semibold text-red-700">
                {status.message}
              </p>
            ) : null}
            <button
              type="button"
              className="primary-button px-6 py-3 font-bold disabled:opacity-60"
              onClick={submit}
              disabled={status.kind === "sending"}
            >
              {status.kind === "sending" ? "One moment…" : buttonLabel}
            </button>
          </>
        )}
      </section>
    </main>
  );
}
