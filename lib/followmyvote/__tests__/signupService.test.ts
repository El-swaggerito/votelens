/**
 * @jest-environment node
 */
import type { MessageSender } from "../emailSender";
import { availableChannels, readFollowConfig, type FollowConfig } from "../followConfig";
import { confirmationMessage } from "../messages";
import type { OutgoingMessage } from "../messages";
import { confirmSignup, RATE_LIMITS, startSignup, unsubscribe, type SignupDeps } from "../signupService";
import type { SignupState, SubscriptionStore } from "../subscriptionStore";
import {
  createConfirmToken,
  createUnsubscribeToken,
  hashToken,
  looksLikeConfirmToken,
  rateLimitKey,
  verifyUnsubscribeToken,
} from "../tokens";

const SECRET = "x".repeat(40);
const ID = "3f2b8a1e-4c5d-4e6f-8a9b-0c1d2e3f4a5b";

const config: FollowConfig = {
  supabase: { url: "https://example.supabase.co", serviceKey: "service" },
  tokenSecret: SECRET,
  siteUrl: "https://votelens.example",
  email: { resendApiKey: "re_test", from: "VoteLens <r@votelens.example>" },
  nearAi: null,
  cronSecret: null,
};

function fakeStore(overrides: Partial<SubscriptionStore> = {}) {
  const hits = new Map<string, number>();
  const calls = { startSignup: [] as string[], deleted: [] as string[] };
  const store: SubscriptionStore = {
    async hitRateLimit(key, _window, max) {
      const count = (hits.get(key) ?? 0) + 1;
      hits.set(key, count);
      return count <= max;
    },
    async startSignup(subscription, hash): Promise<SignupState> {
      calls.startSignup.push(hash);
      return "pending";
    },
    async confirmSignup() {
      return "24/09/05/011";
    },
    async deleteSubscription(id) {
      calls.deleted.push(id);
    },
    ...overrides,
  };
  return { store, calls };
}

function fakeSender() {
  const sent: { to: string; message: OutgoingMessage }[] = [];
  const sender: MessageSender = {
    async send(to, message) {
      sent.push({ to, message });
    },
  };
  return { sender, sent };
}

function deps(overrides: Partial<SignupDeps> = {}): SignupDeps & { logs: string[] } {
  const logs: string[] = [];
  return {
    config,
    hasOperatorDetails: true,
    operatorName: "Test Operator",
    store: fakeStore().store,
    senders: { email: fakeSender().sender },
    log: (message) => logs.push(message),
    logs,
    ...overrides,
  };
}

const signup = {
  unitCode: "24-9-5-11",
  channel: "email",
  contact: "Voter@Example.com",
  consent: true,
};

describe("tokens", () => {
  it("creates URL-safe confirmation tokens and stores only their hash", () => {
    const { token, hash } = createConfirmToken();
    expect(looksLikeConfirmToken(token)).toBe(true);
    expect(hash).toBe(hashToken(token));
    expect(hash).not.toContain(token);
  });

  it("round-trips unsubscribe tokens and rejects tampering", () => {
    const token = createUnsubscribeToken(ID, SECRET);
    expect(verifyUnsubscribeToken(token, SECRET)).toBe(ID);
    expect(verifyUnsubscribeToken(token, "y".repeat(40))).toBeNull();
    expect(verifyUnsubscribeToken(token.replace(ID, ID.replace("3f", "4f")), SECRET)).toBeNull();
    expect(verifyUnsubscribeToken(`${token}.extra`, SECRET)).toBeNull();
    expect(verifyUnsubscribeToken(42, SECRET)).toBeNull();
  });

  it("never puts the raw value in a rate-limit key", () => {
    const key = rateLimitKey("contact", "email:voter@example.com", SECRET);
    expect(key).toMatch(/^contact:/);
    expect(key).not.toContain("voter");
  });
});

describe("readFollowConfig / availableChannels", () => {
  const env = {
    SUPABASE_URL: "https://example.supabase.co/",
    SUPABASE_SERVICE_ROLE_KEY: "service",
    FOLLOW_TOKEN_SECRET: SECRET,
    SITE_URL: "https://votelens.example/some/path",
    RESEND_API_KEY: "re_test",
    FOLLOW_EMAIL_FROM: "VoteLens <r@votelens.example>",
  } as unknown as NodeJS.ProcessEnv;

  it("offers email once everything is configured", () => {
    const read = readFollowConfig(env);
    expect(read.siteUrl).toBe("https://votelens.example");
    expect(read.supabase?.url).toBe("https://example.supabase.co");
    expect(availableChannels(read, true)).toEqual(["email"]);
  });

  it("offers nothing without operator details, a long secret, or an https site URL", () => {
    expect(availableChannels(readFollowConfig(env), false)).toEqual([]);
    expect(availableChannels(readFollowConfig({ ...env, FOLLOW_TOKEN_SECRET: "short" }), true)).toEqual([]);
    expect(availableChannels(readFollowConfig({ ...env, SITE_URL: "http://votelens.example" }), true)).toEqual([]);
  });

  it("allows plain http only for localhost", () => {
    expect(readFollowConfig({ ...env, SITE_URL: "http://localhost:3000" }).siteUrl).toBe(
      "http://localhost:3000",
    );
  });
});

describe("startSignup", () => {
  it("stores a pending sign-up and sends a confirmation link", async () => {
    const { store, calls } = fakeStore();
    const { sender, sent } = fakeSender();
    const result = await startSignup(deps({ store, senders: { email: sender } }), signup, "1.2.3.4");

    expect(result).toEqual({ status: 202, body: { ok: true, unitCode: "24/09/05/011" } });
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe("voter@example.com");

    const link = sent[0].message.text.match(/https:\/\/votelens\.example\/follow\/confirm\?token=(\S+)/);
    expect(link).not.toBeNull();
    // The stored hash belongs to the token in the link, and the token itself isn't stored.
    expect(calls.startSignup).toEqual([hashToken(link![1])]);
  });

  it("answers the same way for an already-active contact, but sends a different note", async () => {
    const { store } = fakeStore({ startSignup: async () => "active" });
    const { sender, sent } = fakeSender();
    const result = await startSignup(deps({ store, senders: { email: sender } }), signup, "1.2.3.4");

    expect(result.status).toBe(202);
    expect(sent[0].message.subject).toMatch(/already/);
    expect(sent[0].message.text).not.toContain("/follow/confirm");
  });

  it("is off until reminders are configured", async () => {
    expect((await startSignup(deps({ hasOperatorDetails: false }), signup, "ip")).status).toBe(503);
    expect((await startSignup(deps({ store: null }), signup, "ip")).status).toBe(503);
  });

  it("refuses WhatsApp until a WhatsApp sender exists", async () => {
    const result = await startSignup(
      deps(),
      { ...signup, channel: "whatsapp", contact: "0803 123 4567" },
      "ip",
    );
    expect(result).toMatchObject({ status: 503, body: { code: "channel_unavailable" } });
  });

  it("validates input before touching the store", async () => {
    const { store, calls } = fakeStore();
    const result = await startSignup(deps({ store }), { ...signup, consent: false }, "ip");
    expect(result.status).toBe(400);
    expect(calls.startSignup).toHaveLength(0);
  });

  it("limits sign-ups per contact, whatever the IP", async () => {
    const { store } = fakeStore();
    const d = deps({ store });
    for (let attempt = 0; attempt < RATE_LIMITS.contact.maxHits; attempt += 1) {
      expect((await startSignup(d, signup, `10.0.0.${attempt}`)).status).toBe(202);
    }
    expect(await startSignup(d, signup, "10.0.0.99")).toMatchObject({
      status: 429,
      body: { code: "rate_limited" },
    });
  });

  it("limits sign-ups per IP, whatever the contact", async () => {
    const { store } = fakeStore();
    const d = deps({ store });
    for (let attempt = 0; attempt < RATE_LIMITS.ip.maxHits; attempt += 1) {
      const result = await startSignup(d, { ...signup, contact: `v${attempt}@example.com` }, "1.2.3.4");
      expect(result.status).toBe(202);
    }
    expect((await startSignup(d, { ...signup, contact: "new@example.com" }, "1.2.3.4")).status).toBe(429);
  });

  it("fails without logging or returning the contact", async () => {
    const failingSender: MessageSender = {
      async send() {
        throw new Error("Email provider rejected the message with status 422");
      },
    };
    const d = deps({ senders: { email: failingSender } });
    const result = await startSignup(d, signup, "1.2.3.4");

    expect(result.status).toBe(500);
    expect(JSON.stringify(result)).not.toContain("example.com");
    expect(d.logs.join("\n")).not.toContain("example.com");
    expect(d.logs).toHaveLength(1);
  });
});

describe("confirmSignup", () => {
  it("activates a sign-up from a valid token", async () => {
    const { token } = createConfirmToken();
    expect(await confirmSignup(deps(), { token })).toEqual({
      status: 200,
      body: { ok: true, unitCode: "24/09/05/011" },
    });
  });

  it("rejects malformed tokens without a database call", async () => {
    const confirm = jest.fn();
    const { store } = fakeStore({ confirmSignup: confirm });
    expect((await confirmSignup(deps({ store }), { token: "nope" })).status).toBe(400);
    expect((await confirmSignup(deps({ store }), null)).status).toBe(400);
    expect(confirm).not.toHaveBeenCalled();
  });

  it("reports expired or used links", async () => {
    const { store } = fakeStore({ confirmSignup: async () => null });
    const { token } = createConfirmToken();
    expect((await confirmSignup(deps({ store }), { token })).status).toBe(410);
  });
});

describe("unsubscribe", () => {
  it("deletes the sign-up named by a genuine token", async () => {
    const { store, calls } = fakeStore();
    const result = await unsubscribe(deps({ store }), createUnsubscribeToken(ID, SECRET));
    expect(result.status).toBe(200);
    expect(calls.deleted).toEqual([ID]);
  });

  it("refuses forged tokens", async () => {
    const { store, calls } = fakeStore();
    const forged = createUnsubscribeToken(ID, "z".repeat(40));
    expect((await unsubscribe(deps({ store }), forged)).status).toBe(400);
    expect(calls.deleted).toHaveLength(0);
  });
});

describe("messages", () => {
  it("escapes HTML and says how to ignore the request", () => {
    const message = confirmationMessage({
      unitCode: "24/09/05/011",
      operatorName: "<b>Op</b>",
      siteUrl: "https://votelens.example",
      confirmUrl: "https://votelens.example/follow/confirm?token=abc&x=1",
      validHours: 48,
    });
    expect(message.html).not.toContain("<b>Op</b>");
    expect(message.html).toContain("token=abc&amp;x=1");
    expect(message.text).toContain("ignore this message");
    expect(message.text).toContain("not affiliated with INEC");
  });
});
