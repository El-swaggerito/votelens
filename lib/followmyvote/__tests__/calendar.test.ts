import { daysUntil, nextMilestone, secondBallotFor } from "../calendar";

describe("daysUntil", () => {
  it("counts calendar days in Nigeria, not UTC", () => {
    // 23:30 UTC on 15 Jan is already 00:30 on 16 Jan in Lagos.
    expect(daysUntil("2027-01-16", new Date("2027-01-15T23:30:00Z"))).toBe(0);
    expect(daysUntil("2027-01-16", new Date("2027-01-15T22:30:00Z"))).toBe(1);
  });

  it("is negative once the date has passed", () => {
    expect(daysUntil("2027-01-16", new Date("2027-01-20T12:00:00Z"))).toBe(-4);
  });
});

describe("nextMilestone", () => {
  it("returns the certified register before 15 December", () => {
    expect(nextMilestone(new Date("2026-12-07T12:00:00Z"))?.id).toBe("certified-register");
  });

  it("returns election day on election day", () => {
    expect(nextMilestone(new Date("2027-01-16T10:00:00Z"))?.id).toBe("presidential-election");
  });

  it("returns null after the last milestone", () => {
    expect(nextMilestone(new Date("2027-03-01T10:00:00Z"))).toBeNull();
  });
});

describe("secondBallotFor", () => {
  it("is governorship and assembly in on-cycle states", () => {
    expect(secondBallotFor("19")).toBe("Governorship and State House of Assembly");
  });

  it("is assembly only in off-cycle governorship states", () => {
    expect(secondBallotFor("04")).toMatch(/State House of Assembly only/);
  });

  it("is nothing in the FCT", () => {
    expect(secondBallotFor("37")).toBeNull();
  });
});
