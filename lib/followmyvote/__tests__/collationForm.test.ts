import { buildCollation, parseCount, wardOfUnit, type CollationDraft } from "../collationForm";
import { checkCollation, isProblem } from "../integrity";
import { parseWardCode } from "../pollingUnit";

const draft = (overrides: Partial<CollationDraft> = {}): CollationDraft => ({
  wardCode: "24/09/05",
  expectedUnits: "",
  parties: [
    { id: 1, name: "AAA", announced: "150" },
    { id: 2, name: "BBB", announced: "90" },
  ],
  units: [
    { id: 1, code: "24/09/05/001", votes: { 1: "100", 2: "40" } },
    { id: 2, code: "24-9-5-2", votes: { 1: "50", 2: "50" } },
  ],
  ...overrides,
});

describe("parseWardCode", () => {
  it.each([["24/09/05"], ["24-9-5"], ["240905"], ["24 09 05"]])("accepts %s", (input) => {
    expect(parseWardCode(input)).toMatchObject({ ok: true, normalized: "24/09/05", state: "24" });
  });

  it.each([
    ["", "Enter the ward code"],
    ["24/09/05/011", "three parts"],
    ["38/01/01", "state number"],
    ["24/00/05", "cannot be zero"],
  ])("rejects %j", (input, message) => {
    const result = parseWardCode(input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain(message);
  });
});

describe("parseCount and wardOfUnit", () => {
  it("treats blank as unknown and junk as invalid", () => {
    expect(parseCount(" ")).toBeUndefined();
    expect(parseCount("1,204")).toBe(1204);
    expect(parseCount("12a")).toBeNaN();
  });

  it("finds a unit's ward", () => {
    expect(wardOfUnit("24/9/5/11")).toBe("24/09/05");
    expect(wardOfUnit("nonsense")).toBeNull();
  });
});

describe("buildCollation", () => {
  it("builds a ward check that matches when the figures add up", () => {
    const built = buildCollation(draft());
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    expect(built.ward).toBe("24/09/05");
    const report = checkCollation(built.check);
    expect(report.computed).toEqual({ AAA: 150, BBB: 90 });
    expect(report.issues.filter(isProblem)).toEqual([]);
  });

  it("flags an announced total below the units as an error", () => {
    const built = buildCollation(
      draft({ parties: [{ id: 1, name: "AAA", announced: "120" }, { id: 2, name: "BBB", announced: "90" }] }),
    );
    if (!built.ok) throw new Error(built.errors.map((e) => e.message).join());
    const issues = checkCollation(built.check).issues;
    expect(issues).toEqual([
      expect.objectContaining({ code: "COLLATION_BELOW_UNIT_SUM", severity: "error", expected: 150, actual: 120 }),
    ]);
  });

  it("treats a blank announced figure as not checked, never as zero", () => {
    const built = buildCollation(
      draft({ parties: [{ id: 1, name: "AAA", announced: "150" }, { id: 2, name: "BBB", announced: "" }] }),
    );
    if (!built.ok) throw new Error(built.errors.map((e) => e.message).join());
    const issues = checkCollation(built.check).issues;
    expect(issues.filter(isProblem)).toEqual([]);
    expect(issues).toEqual([expect.objectContaining({ code: "NOT_CHECKED", message: expect.stringContaining("BBB") })]);
  });

  it("makes a higher announced total only a warning when a unit's figure is blank", () => {
    const built = buildCollation(
      draft({
        expectedUnits: "2",
        units: [
          { id: 1, code: "24/09/05/001", votes: { 1: "100", 2: "40" } },
          { id: 2, code: "24/09/05/002", votes: { 1: "", 2: "50" } },
        ],
      }),
    );
    if (!built.ok) throw new Error(built.errors.map((e) => e.message).join());
    const issues = checkCollation(built.check).issues;
    expect(issues).toContainEqual(expect.objectContaining({ code: "COLLATION_MISMATCH", severity: "warning" }));
    expect(issues).toContainEqual(expect.objectContaining({ code: "NOT_CHECKED", field: "votes.AAA" }));
  });

  it("calls a higher total an error once every unit and figure is in", () => {
    const built = buildCollation(
      draft({ expectedUnits: "2", parties: [{ id: 1, name: "AAA", announced: "170" }, { id: 2, name: "BBB", announced: "90" }] }),
    );
    if (!built.ok) throw new Error(built.errors.map((e) => e.message).join());
    expect(checkCollation(built.check).issues).toEqual([
      expect.objectContaining({ code: "COLLATION_MISMATCH", severity: "error", expected: 150, actual: 170 }),
    ]);
  });

  it("explains everything that stops the check", () => {
    const built = buildCollation({
      wardCode: "24/09/05",
      expectedUnits: "1",
      parties: [
        { id: 1, name: "AAA", announced: "1x" },
        { id: 2, name: "aaa", announced: "" },
        { id: 3, name: "", announced: "5" },
      ],
      units: [
        { id: 1, code: "24/09/06/001", votes: { 1: "1" } },
        { id: 2, code: "24/09/05/001", votes: {} },
        { id: 3, code: "24/09/05/001", votes: { 1: "q" } },
        { id: 4, code: "", votes: { 1: "2" } },
      ],
    });
    expect(built.ok).toBe(false);
    if (built.ok) return;
    expect(built.errors.map((error) => error.message)).toEqual([
      "Give party row 3 a name, or clear its figures.",
      "Each party should be listed once (AAA appears twice).",
      "Some announced figures aren't whole numbers.",
      "Polling unit 24/09/06/001 isn't in ward 24/09/05.",
      "Polling unit 2 has no figures yet.",
      "Polling unit 24/09/05/001 is entered twice (2 and 3).",
      "Polling unit 3 has figures that aren't whole numbers.",
      "Polling unit 4 needs its code.",
      "You entered 4 polling units, more than the 1 you said the ward has.",
    ]);
  });

  it("asks for a ward, parties and units on an empty form", () => {
    const built = buildCollation({ wardCode: "", expectedUnits: "", parties: [], units: [] });
    expect(built.ok).toBe(false);
    if (built.ok) return;
    expect(built.errors.map((error) => error.message)).toEqual([
      "Enter the ward code.",
      "Add at least one party.",
      "Add at least one polling unit.",
    ]);
  });
});
