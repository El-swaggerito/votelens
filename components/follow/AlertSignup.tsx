"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { SubscriptionChannel as Channel } from "../../lib/followmyvote/subscription";

const CHANNEL_LABELS: Record<Channel, string> = { whatsapp: "WhatsApp", email: "Email" };
type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "done" }
  | { kind: "unavailable" }
  | { kind: "error"; message: string };

type Props = {
  unitCode: string | null;
  /** Channels that are switched on; empty while reminders are off. */
  channels: Channel[];
};

export function AlertSignup({ unitCode, channels }: Props) {
  const [channel, setChannel] = useState<Channel>(channels[0] ?? "email");
  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!unitCode) return;

    setStatus({ kind: "sending" });
    try {
      const response = await fetch("/api/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unitCode, channel, contact, consent }),
      });

      const body = (await response.json().catch(() => ({}))) as { error?: string; code?: string };
      if (response.status === 503 && body.code !== "channel_unavailable") {
        setStatus({ kind: "unavailable" });
        return;
      }
      if (!response.ok) {
        setStatus({ kind: "error", message: body.error ?? "Something went wrong. Please try again." });
        return;
      }

      setStatus({ kind: "done" });
    } catch {
      setStatus({ kind: "error", message: "We couldn't reach VoteLens. Check your connection and try again." });
    }
  }

  return (
    <section className="dashboard-card shadow-civilized space-y-4 p-5 sm:p-8" aria-labelledby="alerts-heading">
      <div>
        <p className="metric-label">Optional</p>
        <h2 id="alerts-heading" className="font-display text-2xl font-black tracking-tight">
          Get reminders for your unit
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
          A reminder before each key date, and a message when your unit&apos;s result needs checking.
        </p>
      </div>

      {channels.length === 0 ? (
        <p className="rounded-xl bg-surface-container-low p-4 text-sm">
          Reminders aren&apos;t switched on yet. Everything else on this page works without them.
        </p>
      ) : !unitCode ? (
        <p className="rounded-xl bg-surface-container-low p-4 text-sm">Enter your polling unit code in step 1 first.</p>
      ) : status.kind === "done" ? (
        <div className="space-y-2 rounded-xl bg-secondary-container p-4 text-primary">
          <p className="font-semibold">
            Check your {channel === "email" ? "email" : "WhatsApp"} to confirm reminders for {unitCode}.
          </p>
          <p className="text-sm">
            Nothing is sent until you press the link in that message. It works for 48 hours. If it
            doesn&apos;t arrive, check your spam folder.
          </p>
        </div>
      ) : status.kind === "unavailable" ? (
        <p className="rounded-xl bg-surface-container-low p-4 text-sm">
          Reminders aren&apos;t switched on yet. Everything else on this page works without them.
        </p>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          {channels.length > 1 ? (
          <fieldset className="flex gap-2">
            <legend className="sr-only">How should we reach you?</legend>
            {channels.map((option) => (
              <label
                key={option}
                className={`cursor-pointer rounded-full px-4 py-2 text-sm font-semibold ${
                  channel === option ? "bg-primary text-on-primary" : "bg-surface-container-low"
                }`}
              >
                <input
                  type="radio"
                  name="channel"
                  value={option}
                  className="sr-only"
                  checked={channel === option}
                  onChange={() => setChannel(option)}
                />
                {CHANNEL_LABELS[option]}
              </label>
            ))}
          </fieldset>
          ) : null}

          <div>
            <label className="field-label" htmlFor="alert-contact">
              {channel === "whatsapp" ? "WhatsApp number" : "Email address"}
            </label>
            <input
              id="alert-contact"
              className="civic-input"
              type={channel === "whatsapp" ? "tel" : "email"}
              inputMode={channel === "whatsapp" ? "tel" : "email"}
              autoComplete={channel === "whatsapp" ? "tel" : "email"}
              placeholder={channel === "whatsapp" ? "0803 123 4567" : "you@example.com"}
              value={contact}
              onChange={(event) => setContact(event.target.value)}
              required
            />
          </div>

          <label className="flex gap-3 text-sm leading-relaxed">
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary)]"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              required
            />
            <span>
              I agree that VoteLens can store this contact with my polling unit code to send me election
              reminders, as described in the{" "}
              <Link href="/privacy" className="font-semibold text-primary underline underline-offset-4">
                privacy notice
              </Link>
              .
            </span>
          </label>

          {status.kind === "error" ? (
            <p role="alert" className="text-sm font-semibold text-red-700">
              {status.message}
            </p>
          ) : null}

          <button
            type="submit"
            className="primary-button px-6 py-3 font-bold disabled:opacity-60"
            disabled={status.kind === "sending" || !consent || !contact.trim()}
          >
            {status.kind === "sending" ? "Sending…" : "Send me a confirmation link"}
          </button>
        </form>
      )}
    </section>
  );
}
