import { collationPath, parsePollingUnitCode } from "../pollingUnit";

describe("parsePollingUnitCode", () => {
  it.each([
    ["24/09/05/011"],
    ["24-9-5-11"],
    ["24 09 05 011"],
    ["24.09.05.011"],
    ["240905011"],
    ["  24 / 09 / 05 / 011  "],
  ])("normalizes %p", (input) => {
    const result = parsePollingUnitCode(input);
    expect(result).toEqual({
      ok: true,
      code: { state: "24", lga: "09", ward: "05", unit: "011" },
      normalized: "24/09/05/011",
      stateName: "Lagos",
    });
  });

  it("names the FCT", () => {
    const result = parsePollingUnitCode("37/01/01/001");
    expect(result.ok && result.stateName).toBe("FCT");
  });

  it.each([
    ["", "Enter your polling unit code."],
    ["24/09/05", "four parts"],
    ["24/09/05/011/2", "four parts"],
    ["38/01/01/001", "01 to 37"],
    ["00/01/01/001", "cannot be zero"],
    ["24/0/05/011", "cannot be zero"],
    ["24/abc/05/011", "Part 2"],
    ["24/09/05/0111", "up to 3 digits"],
    ["124/09/05/011", "up to 2 digits"],
  ])("rejects %p", (input, message) => {
    const result = parsePollingUnitCode(input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain(message);
  });
});

describe("collationPath", () => {
  it("lists each level the unit rolls up into", () => {
    expect(collationPath({ state: "24", lga: "09", ward: "05", unit: "011" })).toEqual({
      state: "24",
      lga: "24/09",
      ward: "24/09/05",
      unit: "24/09/05/011",
    });
  });
});
