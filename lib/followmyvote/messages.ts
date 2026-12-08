/**
 * Wording of the messages we send. Kept apart from the transport so it can be
 * reviewed (and later translated) on its own.
 */
export type OutgoingMessage = { subject: string; text: string; html: string };

type Context = {
  unitCode: string;
  operatorName: string;
  siteUrl: string;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function toHtml(paragraphs: string[], link?: { href: string; label: string }) {
  const body = paragraphs.map((text) => `<p>${escapeHtml(text)}</p>`);
  if (link) {
    body.splice(
      1,
      0,
      `<p><a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a></p>`,
    );
  }
  return `<!doctype html><html><body style="font-family:sans-serif;line-height:1.5">${body.join("")}</body></html>`;
}

const footer = ({ operatorName, siteUrl }: Context) =>
  `VoteLens is an independent civic project run by ${operatorName}. It is not affiliated with INEC. Privacy notice: ${siteUrl}/privacy`;

export function confirmationMessage(
  context: Context & { confirmUrl: string; validHours: number },
): OutgoingMessage {
  const intro = `Someone (hopefully you) asked VoteLens to send election reminders for polling unit ${context.unitCode} to this address. To start them, confirm here:`;
  const ignore = `The link works for ${context.validHours} hours. If you didn't ask for this, ignore this message: we won't send anything else, and we delete unconfirmed sign-ups after 7 days.`;

  return {
    subject: `Confirm your VoteLens reminders for ${context.unitCode}`,
    text: [intro, context.confirmUrl, ignore, footer(context)].join("\n\n"),
    html: toHtml([intro, ignore, footer(context)], {
      href: context.confirmUrl,
      label: "Confirm my reminders",
    }),
  };
}

export function alreadyActiveMessage(context: Context): OutgoingMessage {
  const intro = `Someone asked VoteLens to send election reminders for polling unit ${context.unitCode} to this address. You're already signed up, so nothing has changed.`;
  const stop = "Every reminder includes a link to stop them.";

  return {
    subject: `You're already getting VoteLens reminders for ${context.unitCode}`,
    text: [intro, stop, footer(context)].join("\n\n"),
    html: toHtml([intro, stop, footer(context)]),
  };
}
