import type { OutgoingMessage } from "./messages";

/**
 * Sends one message to one contact. Server-side only.
 * Swap the implementation to change provider; nothing else depends on Resend.
 */
export type MessageSender = {
  send(to: string, message: OutgoingMessage): Promise<void>;
};

export class SendError extends Error {
  constructor(status: number) {
    // Status only: never put the recipient in an error message or log.
    super(`Email provider rejected the message with status ${status}`);
    this.name = "SendError";
  }
}

/**
 * Sends up to MAX_BATCH_SIZE messages in one request. All succeed or the call
 * throws; the caller then treats the whole batch as unsent.
 */
export type BatchSender = {
  sendBatch(items: { to: string; message: OutgoingMessage }[], idempotencyKey: string): Promise<void>;
};

/** Resend's batch limit. */
export const MAX_BATCH_SIZE = 100;

type ResendConfig = { resendApiKey: string; from: string };

function resendHeaders(config: ResendConfig) {
  return {
    Authorization: `Bearer ${config.resendApiKey}`,
    "Content-Type": "application/json",
    // Resend rejects requests without a User-Agent.
    "User-Agent": "VoteLens/1.0",
  };
}

function resendEmail(config: ResendConfig, to: string, message: OutgoingMessage) {
  return {
    from: config.from,
    to: [to],
    subject: message.subject,
    text: message.text,
    html: message.html,
    ...(message.headers ? { headers: message.headers } : {}),
  };
}

/** Resend's REST API: https://resend.com/docs/api-reference/emails/send-email */
export function createResendSender(config: ResendConfig): MessageSender {
  return {
    async send(to, message) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: resendHeaders(config),
        body: JSON.stringify(resendEmail(config, to, message)),
        cache: "no-store",
      });
      if (!response.ok) throw new SendError(response.status);
    },
  };
}

/**
 * https://resend.com/docs/api-reference/emails/send-batch-emails
 * The Idempotency-Key (kept 24 hours by Resend) stops a retried batch from
 * being delivered twice.
 */
export function createResendBatchSender(
  config: ResendConfig,
  fetchImpl: typeof fetch = fetch,
): BatchSender {
  return {
    async sendBatch(items, idempotencyKey) {
      if (items.length === 0) return;
      if (items.length > MAX_BATCH_SIZE) throw new Error("Batch too large");
      const response = await fetchImpl("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: { ...resendHeaders(config), "Idempotency-Key": idempotencyKey },
        body: JSON.stringify(items.map(({ to, message }) => resendEmail(config, to, message))),
        cache: "no-store",
      });
      if (!response.ok) throw new SendError(response.status);
    },
  };
}
