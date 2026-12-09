import { secondBallotFor } from "./calendar";
import { parsePollingUnitCode } from "./pollingUnit";
import { INEC_LINKS } from "./readiness";
import { electionDayLabel, type Reminder } from "./reminders";

/**
 * Wording of the messages we send. Kept apart from the transport so it can be
 * reviewed (and later translated) on its own.
 */
export type OutgoingMessage = {
  subject: string;
  text: string;
  html: string;
  /** Extra email headers, e.g. List-Unsubscribe. */
  headers?: Record<string, string>;
};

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

type ReminderContext = Context & {
  /** Page with a "stop reminders" button. */
  unsubscribePageUrl: string;
  /** API address for email clients' one-click unsubscribe (RFC 8058). */
  oneClickUnsubscribeUrl: string;
};

type Block = string | { href: string; label: string };

function blocksToHtml(blocks: Block[]) {
  const body = blocks.map((block) =>
    typeof block === "string"
      ? `<p>${escapeHtml(block)}</p>`
      : `<p><a href="${escapeHtml(block.href)}">${escapeHtml(block.label)}</a></p>`,
  );
  return `<!doctype html><html><body style="font-family:sans-serif;line-height:1.5">${body.join("")}</body></html>`;
}

function blocksToText(blocks: Block[]) {
  return blocks
    .map((block) => (typeof block === "string" ? block : `${block.label}: ${block.href}`))
    .join("\n\n");
}

function reminderContent(
  reminder: Reminder,
  context: ReminderContext,
): { subject: string; blocks: Block[] } {
  const unit = context.unitCode;
  const day = electionDayLabel(reminder);
  const followUrl = `${context.siteUrl}/follow`;

  switch (reminder.id) {
    case "register-check":
      return {
        subject: "Check that you're on the 2027 voter register",
        blocks: [
          "INEC's timetable has the certified register of voters published on Tue, 15 Dec 2026. Check that your name is on it, at the polling unit you expect, with INEC's voter verification service:",
          { href: INEC_LINKS.voterVerification, label: "INEC voter verification" },
          `You signed up for reminders for polling unit ${unit}. If your details are missing or wrong, ask at your INEC local government office.`,
        ],
      };
    case "presidential-eve":
      return {
        subject: `Election on ${day}: polling unit ${unit}`,
        blocks: [
          `The Presidential and National Assembly elections are on ${day}. You signed up for reminders for polling unit ${unit}.`,
          "Bring your PVC: you can't vote without it. After counting, the result for your unit is posted there. Take a photo of it, so you can check it against what INEC uploads.",
          { href: followUrl, label: "Your election-day checklist" },
        ],
      };
    case "governorship-eve": {
      const parsed = parsePollingUnitCode(unit);
      const ballot = parsed.ok ? secondBallotFor(parsed.code.state) : null;
      return {
        subject: `Election on ${day}: polling unit ${unit}`,
        blocks: [
          `You vote again on ${day}, at polling unit ${unit}.${ballot ? ` On the ballot: ${ballot}.` : ""}`,
          "Bring your PVC. After counting, take a photo of the result posted at your unit.",
          { href: followUrl, label: "Your election-day checklist" },
        ],
      };
    }
    case "presidential-result":
    case "governorship-result":
      return {
        subject: `Check the result for polling unit ${unit}`,
        blocks: [
          `INEC uploads each polling unit's result sheet from the ${day} election to its result viewing portal (IReV). Compare the sheet for ${unit} with the one posted at your unit, or your photo of it:`,
          { href: followUrl, label: "Check your unit's result with VoteLens" },
          { href: INEC_LINKS.resultViewingPortal, label: "INEC result viewing portal (IReV)" },
          "If your unit's sheet isn't on IReV yet, try again later: uploads can take time.",
        ],
      };
  }
}

export function reminderMessage(reminder: Reminder, context: ReminderContext): OutgoingMessage {
  const { subject, blocks } = reminderContent(reminder, context);
  const all: Block[] = [
    ...blocks,
    { href: context.unsubscribePageUrl, label: "Stop these reminders" },
    footer(context),
  ];

  return {
    subject,
    text: blocksToText(all),
    html: blocksToHtml(all),
    headers: {
      "List-Unsubscribe": `<${context.oneClickUnsubscribeUrl}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}
