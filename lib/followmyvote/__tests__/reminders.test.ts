/**
 * @jest-environment node
 */
import { createResendBatchSender, type BatchSender } from "../emailSender";
import type { FollowConfig } from "../followConfig";
import { readFollowConfig } from "../followConfig";
import { reminderMessage } from "../messages";
import { REMINDERS, dueReminders, type Reminder } from "../reminders";
import { runReminders, type ReminderDeps } from "../reminderService";
import { hasBearerSecret } from "../server";
import type { ReminderRecipient, ReminderStore } from "../subscriptionStore";
import { verifyUnsubscribeToken } from "../tokens";

const SECRET = "s".repeat(40);
const SITE = "https://votelens.example";

/** Noon in Nigeria (11:00 UTC) on the given date. */
const noonWat = (date: string) => new Date(`${date}T11:00:00Z`);

const reminder = (id: Reminder["id"]) => REMINDERS.find((r) => r.id === id)!;

describe("dueReminders", () => {
  it("has nothing due before the register is certified", () => {
    expect(dueReminders(noonWat("2026-12-14"))).toEqual([]);
  });

  it("sends the register check from 15 Dec until it goes stale", () => {
    expect(dueReminders(noonWat("2026-12-15")).map((r) => r.id)).toEqual(["register-check"]);
    expect(dueReminders(noonWat("2026-12-28")).map((r) => r.id)).toEqual(["register-check"]);
    expect(dueReminders(noonWat("2026-12-29"))).toEqual([]);
  });

  it("uses Nigerian days, not UTC days", () => {
    // 23:30 UTC on 14 Dec is 00:30 on 15 Dec in Nigeria.
    expect(dueReminders(new Date("2026-12-14T23:30:00Z")).map((r) => r.id)).toEqual([
      "register-check",
    ]);
  });

  it("covers each election's eve and the week after it", () => {
    expect(dueReminders(noonWat("2027-01-15")).map((r) => r.id)).toEqual(["presidential-eve"]);
    expect(dueReminders(noonWat("2027-01-16"))).toEqual([]);
    expect(dueReminders(noonWat("2027-01-20")).map((r) => r.id)).toEqual(["presidential-result"]);
    expect(dueReminders(noonWat("2027-02-04")).map((r) => r.id)).toEqual(["governorship-eve"]);
    expect(dueReminders(noonWat("2027-02-13")).map((r) => r.id)).toEqual(["governorship-result"]);
    expect(dueReminders(noonWat("2027-02-14"))).toEqual([]);
  });

  it("skips the 6 Feb reminders in the FCT, which has no 6 Feb election", () => {
    expect(reminder("governorship-eve").appliesTo("37/01/01/001")).toBe(false);
    expect(reminder("governorship-eve").appliesTo("24/09/05/011")).toBe(true);
    expect(reminder("presidential-eve").appliesTo("37/01/01/001")).toBe(true);
  });
});

describe("reminderMessage", () => {
  const context = {
    unitCode: "24/09/05/011",
    operatorName: "Example Org",
    siteUrl: SITE,
    unsubscribePageUrl: `${SITE}/follow/unsubscribe?token=abc`,
    oneClickUnsubscribeUrl: `${SITE}/api/follow/unsubscribe?token=abc`,
  };

  it.each(REMINDERS.map((r) => r.id))("%s has a stop link, one-click headers and no INEC claim", (id) => {
    const message = reminderMessage(reminder(id), context);
    expect(message.text).toContain(context.unsubscribePageUrl);
    expect(message.html).toContain("Stop these reminders");
    expect(message.text).toContain("not affiliated with INEC");
    expect(message.headers).toEqual({
      "List-Unsubscribe": `<${context.oneClickUnsubscribeUrl}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    });
    // Only official INEC addresses and our own site.
    const links = message.text.match(/https?:\/\/[^\s]+/g) ?? [];
    for (const link of links) {
      expect(new URL(link).hostname).toMatch(
        /(^|\.)(inecnigeria\.org|inecelectionresults\.ng|votelens\.example)$/,
      );
    }
  });

  it("says what is on the 6 Feb ballot for off-cycle states", () => {
    const message = reminderMessage(reminder("governorship-eve"), {
      ...context,
      unitCode: "04/01/01/001", // Anambra
    });
    expect(message.text).toContain("State House of Assembly only");
  });

  it("escapes the unit code in HTML", () => {
    const message = reminderMessage(reminder("presidential-eve"), {
      ...context,
      unitCode: "<b>x</b>",
    });
    expect(message.html).not.toContain("<b>x</b>");
  });
});

/** In-memory stand-in for follow_claim_reminders / follow_release_reminders. */
function fakeStore(recipients: ReminderRecipient[]) {
  const claimed = new Set<string>();
  const store: ReminderStore & { claimed: Set<string> } = {
    claimed,
    async claimReminders(reminderId, _channel, limit) {
      const batch = recipients
        .filter((r) => !claimed.has(`${reminderId}:${r.subscriptionId}`))
        .slice(0, limit);
      batch.forEach((r) => claimed.add(`${reminderId}:${r.subscriptionId}`));
      return batch;
    },
    async releaseReminders(reminderId, ids) {
      ids.forEach((id) => claimed.delete(`${reminderId}:${id}`));
    },
  };
  return store;
}

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function recipientsFor(count: number, unitCode = "24/09/05/011") {
  return Array.from({ length: count }, (_, i) => ({
    subscriptionId: uuid(i + 1),
    unitCode,
    contact: `voter${i + 1}@example.com`,
  }));
}

function recordingSender(fail = false) {
  const batches: { to: string[]; key: string }[] = [];
  const sender: BatchSender = {
    async sendBatch(items, key) {
      if (fail) throw new Error("Email provider rejected the message with status 429");
      batches.push({ to: items.map((i) => i.to), key });
    },
  };
  return { sender, batches };
}

const config: FollowConfig = {
  ...readFollowConfig({} as NodeJS.ProcessEnv),
  tokenSecret: SECRET,
  siteUrl: SITE,
};

function deps(overrides: Partial<ReminderDeps>): ReminderDeps {
  return {
    config,
    hasOperatorDetails: true,
    operatorName: "Example Org",
    store: fakeStore([]),
    sender: recordingSender().sender,
    now: () => noonWat("2026-12-15"),
    log: () => {},
    ...overrides,
  };
}

describe("runReminders", () => {
  it("is off until everything it needs is configured", async () => {
    expect((await runReminders(deps({ hasOperatorDetails: false }))).status).toBe(503);
    expect((await runReminders(deps({ sender: null }))).status).toBe(503);
    expect((await runReminders(deps({ config: { ...config, siteUrl: null } }))).status).toBe(503);
  });

  it("sends the due reminder to everyone in batches of 100, once", async () => {
    const store = fakeStore(recipientsFor(250));
    const { sender, batches } = recordingSender();

    const first = await runReminders(deps({ store, sender }));
    expect(first.status).toBe(200);
    expect(first.body.reminders).toEqual([
      { id: "register-check", sent: 250, skipped: 0, unfinished: false },
    ]);
    expect(batches.map((b) => b.to.length)).toEqual([100, 100, 50]);
    expect(new Set(batches.map((b) => b.key)).size).toBe(3);

    const second = await runReminders(deps({ store, sender }));
    expect(second.body.reminders[0].sent).toBe(0);
    expect(batches).toHaveLength(3);
  });

  it("puts a genuine unsubscribe token for each voter in their message", async () => {
    const store = fakeStore(recipientsFor(1));
    let text = "";
    const sender: BatchSender = {
      async sendBatch(items) {
        text = items[0].message.text;
      },
    };
    await runReminders(deps({ store, sender }));
    const token = decodeURIComponent(/unsubscribe\?token=([^\s&]+)/.exec(text)![1]);
    expect(verifyUnsubscribeToken(token, SECRET)).toBe(uuid(1));
  });

  it("skips FCT voters for the 6 Feb reminders without sending to them", async () => {
    const store = fakeStore([
      ...recipientsFor(2),
      { subscriptionId: uuid(99), unitCode: "37/01/01/001", contact: "fct@example.com" },
    ]);
    const { sender, batches } = recordingSender();
    const result = await runReminders(deps({ store, sender, now: () => noonWat("2027-02-04") }));
    expect(result.body.reminders).toEqual([
      { id: "governorship-eve", sent: 2, skipped: 1, unfinished: false },
    ]);
    expect(batches.flatMap((b) => b.to)).not.toContain("fct@example.com");
  });

  it("releases the claims when the provider refuses, so the next run retries", async () => {
    const store = fakeStore(recipientsFor(3));
    const logs: string[] = [];
    const failed = await runReminders(
      deps({ store, sender: recordingSender(true).sender, log: (m) => logs.push(m) }),
    );
    expect(failed.status).toBe(502);
    expect(store.claimed.size).toBe(0);
    expect(logs.join(" ")).not.toContain("@");

    const { sender, batches } = recordingSender();
    const retry = await runReminders(deps({ store, sender }));
    expect(retry.body.reminders[0].sent).toBe(3);
    expect(batches[0].to).toHaveLength(3);
  });

  it("stops starting batches when its time budget runs out", async () => {
    const store = fakeStore(recipientsFor(150));
    const { sender, batches } = recordingSender();
    let clock = noonWat("2026-12-15").getTime();
    const result = await runReminders(
      deps({
        store,
        sender: {
          async sendBatch(items, key) {
            clock += 30_000; // each batch takes 30 s
            await sender.sendBatch(items, key);
          },
        },
        now: () => new Date(clock),
        budgetMs: 45_000,
      }),
    );
    expect(result.status).toBe(200);
    // Out of time before it could check that nobody is left: reported as unfinished.
    expect(result.body.reminders[0]).toMatchObject({ sent: 150, unfinished: true });
    expect(batches).toHaveLength(2);

    const more = fakeStore(recipientsFor(350));
    const slow = await runReminders(
      deps({
        store: more,
        sender: {
          async sendBatch() {
            clock += 30_000;
          },
        },
        now: () => new Date(clock),
        budgetMs: 45_000,
      }),
    );
    expect(slow.body.reminders[0]).toMatchObject({ sent: 200, unfinished: true });
  });
});

describe("createResendBatchSender", () => {
  it("posts every message, with headers and an idempotency key", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetchImpl = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ data: [{ id: "1" }] }), { status: 200 });
    }) as unknown as typeof fetch;

    const sender = createResendBatchSender({ resendApiKey: "re_x", from: "V <r@v.example>" }, fetchImpl);
    await sender.sendBatch(
      [{ to: "a@example.com", message: { subject: "S", text: "T", html: "H", headers: { "X-A": "1" } } }],
      "key-1",
    );

    expect(calls[0].url).toBe("https://api.resend.com/emails/batch");
    const headers = calls[0].init.headers as Record<string, string>;
    expect(headers["Idempotency-Key"]).toBe("key-1");
    expect(headers["User-Agent"]).toBeTruthy();
    expect(JSON.parse(calls[0].init.body as string)).toEqual([
      { from: "V <r@v.example>", to: ["a@example.com"], subject: "S", text: "T", html: "H", headers: { "X-A": "1" } },
    ]);
  });

  it("throws with the status only when Resend refuses", async () => {
    const fetchImpl = (async () => new Response("a@example.com is invalid", { status: 422 })) as unknown as typeof fetch;
    const sender = createResendBatchSender({ resendApiKey: "re_x", from: "f" }, fetchImpl);
    await expect(
      sender.sendBatch([{ to: "a@example.com", message: { subject: "", text: "", html: "" } }], "k"),
    ).rejects.toThrow(/^Email provider rejected the message with status 422$/);
  });
});

describe("hasBearerSecret", () => {
  const secret = "c".repeat(40);
  it("accepts only the exact bearer secret", () => {
    expect(hasBearerSecret(new Headers({ authorization: `Bearer ${secret}` }), secret)).toBe(true);
    expect(hasBearerSecret(new Headers({ authorization: `Bearer ${secret}x` }), secret)).toBe(false);
    expect(hasBearerSecret(new Headers(), secret)).toBe(false);
    expect(hasBearerSecret(new Headers({ authorization: "Bearer " }), null)).toBe(false);
  });
});
