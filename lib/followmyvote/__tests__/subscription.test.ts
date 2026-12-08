import {
  CONSENT_VERSION,
  normalizeEmail,
  normalizeNigerianMobile,
  validateSubscription,
} from "../subscription";

describe("normalizeNigerianMobile", () => {
  it.each([
    ["0803 123 4567"],
    ["08031234567"],
    ["2348031234567"],
    ["+234 803 123 4567"],
    ["+234-803-123-4567"],
  ])("normalizes %p to E.164", (input) => {
    expect(normalizeNigerianMobile(input)).toBe("+2348031234567");
  });

  it.each([["0803123456"], ["0603 123 4567"], ["+44 7700 900123"], ["not a number"]])(
    "rejects %p",
    (input) => {
      expect(normalizeNigerianMobile(input)).toBeNull();
    },
  );
});

describe("normalizeEmail", () => {
  it("lower-cases and trims", () => {
    expect(normalizeEmail("  Ada@Example.ORG ")).toBe("ada@example.org");
  });

  it("rejects malformed addresses", () => {
    expect(normalizeEmail("ada@example")).toBeNull();
    expect(normalizeEmail("ada example.org")).toBeNull();
  });
});

describe("validateSubscription", () => {
  const valid = { unitCode: "24-9-5-11", channel: "whatsapp", contact: "0803 123 4567", consent: true };

  it("returns a normalized subscription", () => {
    expect(validateSubscription(valid)).toEqual({
      ok: true,
      subscription: {
        unitCode: "24/09/05/011",
        channel: "whatsapp",
        contact: "+2348031234567",
        consentVersion: CONSENT_VERSION,
      },
    });
  });

  it("requires explicit consent", () => {
    expect(validateSubscription({ ...valid, consent: "yes" })).toMatchObject({ ok: false });
  });

  it("rejects an invalid unit code with the parser's message", () => {
    const result = validateSubscription({ ...valid, unitCode: "99/01/01/001" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("01 to 37");
  });

  it("rejects unknown channels", () => {
    expect(validateSubscription({ ...valid, channel: "sms" })).toMatchObject({ ok: false });
  });

  it("validates the contact against the chosen channel", () => {
    expect(validateSubscription({ ...valid, channel: "email" })).toMatchObject({ ok: false });
    expect(
      validateSubscription({ ...valid, channel: "email", contact: "ada@example.org" }),
    ).toMatchObject({ ok: true });
  });

  it("rejects non-object bodies", () => {
    expect(validateSubscription(null)).toMatchObject({ ok: false });
    expect(validateSubscription("hello")).toMatchObject({ ok: false });
  });
});
