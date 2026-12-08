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

/** Resend's REST API: https://resend.com/docs/api-reference/emails/send-email */
export function createResendSender(config: { resendApiKey: string; from: string }): MessageSender {
  return {
    async send(to, message) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: config.from,
          to: [to],
          subject: message.subject,
          text: message.text,
          html: message.html,
        }),
        cache: "no-store",
      });
      if (!response.ok) throw new SendError(response.status);
    },
  };
}
