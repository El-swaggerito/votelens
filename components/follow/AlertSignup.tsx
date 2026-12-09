"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { SubscriptionChannel as Channel } from "../../lib/followmyvote/subscription";
import { useLanguage } from "./language";

const CHANNEL_LABELS: Record<Channel, string> = { whatsapp: "WhatsApp", email: "Email" };
type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "done" }
  | { kind: "unavailable" }
  /** `detail` is the server's English explanation, shown with the translated summary. */
  | { kind: "error"; reason: "generic" | "network" | "rateLimited" | "invalid"; detail?: string };

type Props = {
  unitCode: string | null;
  /** Channels that are switched on; empty while reminders are off. */
  channels: Channel[];
};

export function AlertSignup({ unitCode, channels }: Props) {
  const { text, locale } = useLanguage();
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
        setStatus({
          kind: "error",
          reason: body.code === "rate_limited" ? "rateLimited" : response.status === 400 ? "invalid" : "generic",
          detail: body.error,
        });
        return;
      }

      setStatus({ kind: "done" });
    } catch {
      setStatus({ kind: "error", reason: "network" });
    }
  }

  return (
    <section className="dashboard-card shadow-civilized space-y-4 p-5 sm:p-8" aria-labelledby="alerts-heading">
      <div>
        <p className="metric-label">{text.alerts.optional}</p>
        <h2 id="alerts-heading" className="font-display text-2xl font-black tracking-tight">
          {text.alerts.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
          {text.alerts.intro} {text.alerts.emailsInEnglish}
        </p>
      </div>

      {channels.length === 0 ? (
        <p className="rounded-xl bg-surface-container-low p-4 text-sm">
          {text.alerts.off}
        </p>
      ) : !unitCode ? (
        <p className="rounded-xl bg-surface-container-low p-4 text-sm">{text.alerts.needUnit}</p>
      ) : status.kind === "done" ? (
        <div className="space-y-2 rounded-xl bg-secondary-container p-4 text-primary">
          <p className="font-semibold">{text.alerts.doneTitle(channel, unitCode)}</p>
          <p className="text-sm">{text.alerts.doneBody}</p>
        </div>
      ) : status.kind === "unavailable" ? (
        <p className="rounded-xl bg-surface-container-low p-4 text-sm">
          {text.alerts.off}
        </p>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          {channels.length > 1 ? (
          <fieldset className="flex gap-2">
            <legend className="sr-only">{text.alerts.channelLegend}</legend>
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
              {text.alerts.contactLabel[channel]}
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
              {text.alerts.consentBefore}
              <Link href="/privacy" className="font-semibold text-primary underline underline-offset-4">
                {text.alerts.consentLink}
              </Link>
              {text.alerts.consentAfter}
            </span>
          </label>

          {status.kind === "error" ? (
            <p role="alert" className="text-sm font-semibold text-red-700">
              {text.alerts.errors[status.reason]}
              {status.detail && locale !== "en" ? <span lang="en" className="block font-normal">{status.detail}</span> : null}
              {status.detail && locale === "en" && status.reason === "invalid" ? <span className="block font-normal">{status.detail}</span> : null}
            </p>
          ) : null}

          <button
            type="submit"
            className="primary-button px-6 py-3 font-bold disabled:opacity-60"
            disabled={status.kind === "sending" || !consent || !contact.trim()}
          >
            {status.kind === "sending" ? text.alerts.sending : text.alerts.submit}
          </button>
        </form>
      )}
    </section>
  );
}
