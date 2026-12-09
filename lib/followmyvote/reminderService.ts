import { createHash } from "node:crypto";
import { MAX_BATCH_SIZE, type BatchSender } from "./emailSender";
import type { FollowConfig } from "./followConfig";
import { reminderMessage } from "./messages";
import { dueReminders, type Reminder, type ReminderId } from "./reminders";
import type { ReminderStore } from "./subscriptionStore";
import { createUnsubscribeToken } from "./tokens";

/**
 * The reminder job: run once a day (vercel.json), it sends every reminder
 * that is due to everyone who confirmed a sign-up and hasn't had it yet.
 *
 * Safe to run again or in parallel: sign-ups are claimed in the database
 * before sending (follow_claim_reminders), and claims are released if the
 * provider refuses the batch, so the next run retries them.
 *
 * Only counts are logged and returned, never a contact.
 */
export type ReminderDeps = {
  config: FollowConfig;
  hasOperatorDetails: boolean;
  operatorName: string;
  store: ReminderStore | null;
  sender: BatchSender | null;
  now?: () => Date;
  /** Stop starting new batches after this long, to finish inside the function's time limit. */
  budgetMs?: number;
  log?: (message: string) => void;
};

export type ReminderRunSummary = {
  id: ReminderId;
  sent: number;
  /** Claimed but not for this voter (e.g. no 6 Feb election in the FCT). */
  skipped: number;
  /**
   * True if time ran out or sending failed before the job could confirm that
   * everyone was reached. The next run carries on from where this one stopped.
   */
  unfinished: boolean;
};

export type ReminderRunResult = {
  status: number;
  body: { ok: boolean; reminders: ReminderRunSummary[]; error?: string };
};

export const DEFAULT_BUDGET_MS = 45_000;

function idempotencyKey(reminderId: string, subscriptionIds: string[]) {
  const digest = createHash("sha256").update([...subscriptionIds].sort().join(",")).digest("hex");
  return `${reminderId}:${digest.slice(0, 40)}`;
}

export async function runReminders(deps: ReminderDeps): Promise<ReminderRunResult> {
  const { config, store, sender } = deps;
  const log = deps.log ?? ((message: string) => console.error(message));
  const now = deps.now ?? (() => new Date());
  const budgetMs = deps.budgetMs ?? DEFAULT_BUDGET_MS;
  const startedAt = now().getTime();

  if (!deps.hasOperatorDetails || !store || !sender || !config.tokenSecret || !config.siteUrl) {
    return { status: 503, body: { ok: false, reminders: [], error: "Reminders are not switched on." } };
  }
  const { tokenSecret, siteUrl } = config;

  const summaries: ReminderRunSummary[] = [];
  const outOfTime = () => now().getTime() - startedAt >= budgetMs;

  for (const reminder of dueReminders(now())) {
    const summary: ReminderRunSummary = { id: reminder.id, sent: 0, skipped: 0, unfinished: false };
    summaries.push(summary);

    const failure = await sendReminder(reminder, summary);
    if (failure) {
      summary.unfinished = true;
      log(`follow reminders: ${reminder.id} stopped: ${failure}`);
      return { status: 502, body: { ok: false, reminders: summaries, error: failure } };
    }
    if (summary.unfinished) break;
  }

  if (summaries.length > 0) {
    log(
      `follow reminders: ${summaries
        .map((s) => `${s.id} sent=${s.sent} skipped=${s.skipped}${s.unfinished ? " (unfinished)" : ""}`)
        .join("; ")}`,
    );
  }
  return { status: 200, body: { ok: true, reminders: summaries } };

  /** Sends one reminder in batches. Returns an error description, or null. */
  async function sendReminder(reminder: Reminder, summary: ReminderRunSummary) {
    for (;;) {
      if (outOfTime()) {
        summary.unfinished = true;
        return null;
      }

      let claimed;
      try {
        claimed = await store!.claimReminders(reminder.id, "email", MAX_BATCH_SIZE);
      } catch (error) {
        return error instanceof Error ? error.message : "claim failed";
      }
      if (claimed.length === 0) return null;

      const recipients = claimed.filter((row) => reminder.appliesTo(row.unitCode));
      summary.skipped += claimed.length - recipients.length;
      if (recipients.length === 0) continue;

      const items = recipients.map((row) => {
        const token = encodeURIComponent(createUnsubscribeToken(row.subscriptionId, tokenSecret));
        return {
          to: row.contact,
          message: reminderMessage(reminder, {
            unitCode: row.unitCode,
            operatorName: deps.operatorName,
            siteUrl,
            unsubscribePageUrl: `${siteUrl}/follow/unsubscribe?token=${token}`,
            oneClickUnsubscribeUrl: `${siteUrl}/api/follow/unsubscribe?token=${token}`,
          }),
        };
      });
      const ids = recipients.map((row) => row.subscriptionId);

      try {
        await sender!.sendBatch(items, idempotencyKey(reminder.id, ids));
        summary.sent += recipients.length;
      } catch (error) {
        const reason = error instanceof Error ? error.message : "send failed";
        try {
          await store!.releaseReminders(reminder.id, ids);
        } catch (releaseError) {
          // These voters will miss this reminder; say so without naming them.
          const detail = releaseError instanceof Error ? releaseError.message : "unknown error";
          return `${reason}; releasing ${ids.length} claims also failed (${detail})`;
        }
        return reason;
      }
    }
  }
}
