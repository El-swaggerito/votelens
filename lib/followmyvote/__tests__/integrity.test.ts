import {
  checkCollation,
  checkResultSheet,
  compareResultSheets,
  type ResultSheet,
} from "../integrity";

const cleanSheet: ResultSheet = {
  source: "pu-poster",
  registeredVoters: 750,
  accreditedVoters: 210,
  votes: { APC: 80, PDP: 60, LP: 50, ADC: 10 },
  rejectedVotes: 5,
  totalValidVotes: 200,
  totalVotesCast: 205,
};

const codes = (issues: { code: string }[]) => issues.map((issue) => issue.code);

describe("checkResultSheet", () => {
  it("passes a sheet that adds up", () => {
    expect(checkResultSheet(cleanSheet)).toEqual([]);
  });

  it("flags a valid-votes total that does not match the party figures", () => {
    const issues = checkResultSheet({ ...cleanSheet, totalValidVotes: 230 });
    expect(codes(issues)).toContain("VALID_TOTAL_MISMATCH");
    expect(issues[0]).toMatchObject({ expected: 200, actual: 230 });
  });

  it("flags a votes-cast total that ignores rejected votes", () => {
    expect(codes(checkResultSheet({ ...cleanSheet, totalVotesCast: 200 }))).toEqual([
      "CAST_TOTAL_MISMATCH",
    ]);
  });

  it("flags over-voting against accreditation", () => {
    expect(codes(checkResultSheet({ ...cleanSheet, accreditedVoters: 150 }))).toContain(
      "OVERVOTING",
    );
  });

  it("computes votes cast for over-voting when the total is missing", () => {
    const sheet: ResultSheet = {
      source: "irev",
      accreditedVoters: 100,
      votes: { APC: 70, PDP: 30 },
      rejectedVotes: 2,
    };
    expect(codes(checkResultSheet(sheet))).toEqual(["OVERVOTING"]);
  });

  it("flags more accredited voters than registered", () => {
    expect(
      codes(checkResultSheet({ ...cleanSheet, accreditedVoters: 800, totalVotesCast: 205 })),
    ).toEqual(["ACCREDITED_EXCEEDS_REGISTERED"]);
  });

  it("rejects negative and fractional figures without follow-on noise", () => {
    const issues = checkResultSheet({ ...cleanSheet, votes: { APC: -1, PDP: 2.5 } });
    expect(codes(issues)).toEqual(["INVALID_NUMBER", "INVALID_NUMBER"]);
  });

  it("warns when there are no party figures", () => {
    expect(codes(checkResultSheet({ source: "irev", votes: {} }))).toEqual(["NO_VOTES"]);
  });

  it("treats party names case-insensitively", () => {
    expect(
      checkResultSheet({ source: "irev", votes: { apc: 10, " APC ": 5 }, totalValidVotes: 15 }),
    ).toEqual([]);
  });
});

describe("checkResultSheet with blank party figures", () => {
  const partial: ResultSheet = {
    source: "pu-poster",
    accreditedVoters: 210,
    votes: { APC: 80, PDP: 60 },
    unreadParties: ["lp", "ADC"],
    rejectedVotes: 5,
    totalValidVotes: 200,
    totalVotesCast: 205,
  };

  it("does not call a total wrong when blank parties could explain the gap", () => {
    const issues = checkResultSheet(partial);
    expect(codes(issues)).toEqual(["NOT_CHECKED"]);
    expect(issues[0].severity).toBe("info");
    expect(issues[0].message).toContain("ADC and LP");
  });

  it("still flags a total that the figures entered already exceed", () => {
    expect(codes(checkResultSheet({ ...partial, totalValidVotes: 120 }))).toContain(
      "VALID_TOTAL_MISMATCH",
    );
  });

  it("treats computed votes cast as a lower bound", () => {
    const sheet: ResultSheet = {
      source: "irev",
      votes: { APC: 80 },
      unreadParties: ["PDP"],
      rejectedVotes: 5,
      totalVotesCast: 150,
    };
    expect(codes(checkResultSheet(sheet))).toEqual(["NOT_CHECKED"]);
    expect(codes(checkResultSheet({ ...sheet, totalVotesCast: 50 }))).toContain(
      "CAST_TOTAL_MISMATCH",
    );
  });

  it("proves over-voting from the figures entered alone", () => {
    const issues = checkResultSheet({
      source: "irev",
      accreditedVoters: 70,
      votes: { APC: 80 },
      unreadParties: ["PDP"],
    });
    expect(codes(issues)).toEqual(["NOT_CHECKED", "OVERVOTING"]);
    expect(issues[1].message).toMatch(/^At least 80 votes/);
  });

  it("ignores an unread entry for a party that does have a figure", () => {
    expect(
      checkResultSheet({ source: "irev", votes: { APC: 10 }, unreadParties: ["apc"], totalValidVotes: 10 }),
    ).toEqual([]);
  });
});

describe("compareResultSheets", () => {
  it("matches identical records", () => {
    expect(compareResultSheets(cleanSheet, { ...cleanSheet, source: "irev" })).toEqual({
      match: true,
      issues: [],
    });
  });

  it("reports each party that differs, naming both sources", () => {
    const irev: ResultSheet = { ...cleanSheet, source: "irev", votes: { APC: 120, PDP: 60, LP: 10, ADC: 10 } };
    const result = compareResultSheets(cleanSheet, irev);
    expect(result.match).toBe(false);
    expect(result.issues.map((issue) => issue.field)).toEqual(["votes.APC", "votes.LP"]);
    expect(result.issues[0].message).toBe(
      "APC: 80 on the sheet posted at the unit, 120 on the IReV upload.",
    );
  });

  it("treats a party missing from one record as zero", () => {
    const irev: ResultSheet = { source: "irev", votes: { APC: 80, PDP: 60, LP: 50 } };
    const result = compareResultSheets({ source: "pu-poster", votes: { ...irev.votes, ADC: 0 } }, irev);
    expect(result.match).toBe(true);
  });

  it("compares accreditation and totals only when both records have them", () => {
    const irev: ResultSheet = { ...cleanSheet, source: "irev", accreditedVoters: 260 };
    expect(compareResultSheets(cleanSheet, irev).issues.map((issue) => issue.field)).toEqual([
      "accreditedVoters",
    ]);
    const withoutAccreditation: ResultSheet = { ...irev, accreditedVoters: undefined };
    expect(compareResultSheets(cleanSheet, withoutAccreditation).match).toBe(true);
  });
});

describe("compareResultSheets with blank figures", () => {
  it("skips a party left blank on one record instead of treating it as zero", () => {
    const result = compareResultSheets(
      { source: "pu-poster", votes: { APC: 120, PDP: 40 } },
      { source: "irev", votes: { PDP: 40 }, unreadParties: ["APC"] },
    );
    expect(result.match).toBe(true);
    expect(codes(result.issues)).toEqual(["NOT_CHECKED"]);
  });

  it("still reports differences in the parties both records give", () => {
    const result = compareResultSheets(
      { source: "pu-poster", votes: { APC: 120, PDP: 40 } },
      { source: "irev", votes: { PDP: 44 }, unreadParties: ["apc"] },
    );
    expect(result.match).toBe(false);
    expect(codes(result.issues)).toEqual(["PARTY_MISMATCH", "NOT_CHECKED"]);
  });
});

describe("checkCollation", () => {
  const units: ResultSheet[] = [
    { source: "irev", votes: { APC: 80, PDP: 60 } },
    { source: "irev", votes: { APC: 20, PDP: 90 } },
  ];

  it("passes when announced totals equal the unit sum", () => {
    const report = checkCollation({
      level: "ward",
      announced: { APC: 100, PDP: 150 },
      children: units,
      expectedChildren: 2,
    });
    expect(report.issues).toEqual([]);
    expect(report.computed).toEqual({ APC: 100, PDP: 150 });
    expect(report.coverage).toEqual({ counted: 2, expected: 2, complete: true });
  });

  it("is an error when announced totals fall below the units already counted", () => {
    const report = checkCollation({
      level: "ward",
      announced: { APC: 100, PDP: 120 },
      children: units,
      expectedChildren: 5,
    });
    expect(report.issues.map((issue) => [issue.code, issue.severity])).toEqual([
      ["INCOMPLETE_COVERAGE", "info"],
      ["COLLATION_BELOW_UNIT_SUM", "error"],
    ]);
  });

  it("only warns about higher announced totals while units are missing", () => {
    const report = checkCollation({
      level: "lga",
      announced: { APC: 300, PDP: 150 },
      children: units,
      expectedChildren: 5,
    });
    const mismatch = report.issues.find((issue) => issue.code === "COLLATION_MISMATCH");
    expect(mismatch?.severity).toBe("warning");
  });

  it("is an error for higher announced totals once every unit is counted", () => {
    const report = checkCollation({
      level: "ward",
      announced: { APC: 300, PDP: 150 },
      children: units,
      expectedChildren: 2,
    });
    expect(report.issues).toEqual([
      expect.objectContaining({ code: "COLLATION_MISMATCH", severity: "error", field: "votes.APC" }),
    ]);
  });

  it("reports unknown coverage when the unit count is not known", () => {
    const report = checkCollation({ level: "ward", announced: { APC: 100, PDP: 150 }, children: units });
    expect(report.coverage.complete).toBeNull();
  });
});
