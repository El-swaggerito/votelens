import { ELECTION_CALENDAR, formatNigerianDate } from "../calendar";
import { LOCALES, LOCALE_INFO, codeErrorText, formatDate } from "../i18n";
import { parsePollingUnitCode } from "../pollingUnit";
import { READINESS_STEPS } from "../readiness";

/** "a.b.c" paths of every leaf, with the leaf's type. */
function shape(value: unknown, path = ""): string[] {
  if (value && typeof value === "object") {
    return Object.keys(value)
      .sort()
      .flatMap((key) => shape((value as Record<string, unknown>)[key], path ? `${path}.${key}` : key));
  }
  return [`${path}:${typeof value}`];
}

const english = LOCALE_INFO.en.text;

describe.each(LOCALES.filter((locale) => locale !== "en"))("%s translation", (locale) => {
  const { text, reviewed } = LOCALE_INFO[locale];

  it("has exactly the English keys", () => {
    expect(shape(text)).toEqual(shape(english));
  });

  it("covers every milestone and checklist step", () => {
    for (const milestone of ELECTION_CALENDAR) expect(text.milestones[milestone.id]).toBeTruthy();
    for (const step of READINESS_STEPS) {
      expect(text.checklist.steps[step.id].title).toBeTruthy();
      expect(Boolean(text.checklist.steps[step.id].link)).toBe(Boolean(step.link));
    }
  });

  it("has no empty text except where English is empty too", () => {
    const blanks = (value: unknown, path = ""): string[] =>
      value && typeof value === "object"
        ? Object.entries(value).flatMap(([key, child]) => blanks(child, path ? `${path}.${key}` : key))
        : value === "" ? [path] : [];
    const allowedBlank = new Set(blanks(english).filter((path) => !path.startsWith("checklist.steps")));
    const stepLinksBlank = READINESS_STEPS.filter((step) => !step.link).map((step) => `checklist.steps.${step.id}.link`);
    for (const path of blanks(text)) {
      if (allowedBlank.has(path)) continue;
      expect(stepLinksBlank).toContain(path);
    }
  });

  it("says it is a draft until reviewed, and fills in numbers", () => {
    if (!reviewed) expect(text.draftNotice).not.toBe("");
    expect(text.countdown.inDays(12)).toContain("12");
    expect(text.checklist.progress(2, 6)).toMatch(/2.*6/);
    expect(text.alerts.doneTitle("email", "24/09/05/011")).toContain("24/09/05/011");
    expect(text.unit.errors.partFormat(3, 2)).toMatch(/3.*2/);
  });

  it("formats dates in the language", () => {
    expect(text.date.months).toHaveLength(12);
    expect(text.date.weekdays).toHaveLength(7);
    // 16 Jan 2027 is a Saturday.
    expect(formatDate(text, "2027-01-16")).toBe(`${text.date.weekdays[6]}, 16 ${text.date.months[0]} 2027`);
  });
});

describe("codeErrorText", () => {
  it.each([
    ["", "Enter your polling unit code."],
    ["24/09/05", "four parts"],
    ["24/0/05/011", "Part 2 of the code cannot be zero."],
    ["24/123/05/011", "Part 2 of the code should be a number of up to 2 digits."],
    ["99/01/01/001", "state number"],
  ])("matches the English parser message for %j", (input, message) => {
    const parsed = parsePollingUnitCode(input);
    if (parsed.ok) throw new Error("expected an error");
    expect(codeErrorText(english, parsed)).toBe(parsed.error);
    expect(parsed.error).toContain(message);
    expect(codeErrorText(LOCALE_INFO.ha.text, parsed)).not.toBe(parsed.error);
  });
});

describe("formatDate in English", () => {
  it("matches the existing English dates", () => {
    for (const milestone of ELECTION_CALENDAR) {
      expect(formatDate(LOCALE_INFO.en.text, milestone.date)).toBe(formatNigerianDate(milestone.date));
    }
  });
});
