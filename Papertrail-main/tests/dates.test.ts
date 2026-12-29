import { describe, expect, it } from "vitest";
import {
  addWorkingDays,
  getDueDate,
  getRiskStatus,
  getWorkingDaysBetween,
  isAtRisk,
  isLate,
  parseDateOnly,
} from "@/lib/dates";

const TODAY = "2027-01-11"; // Monday

describe("date utilities (UTC date-only working days)", () => {
  it("treats Day 1 as the first working day after received date", () => {
    // Thursday 2027-01-07 -> Day 1 is Friday 2027-01-08
    expect(addWorkingDays("2027-01-07", 1)).toBe("2027-01-08");
  });

  it("skips weekends when moving from Friday to Monday", () => {
    // Friday 2027-01-08 -> Day 1 is Monday 2027-01-11
    expect(addWorkingDays("2027-01-08", 1)).toBe("2027-01-11");
    expect(getWorkingDaysBetween("2027-01-08", "2027-01-11")).toBe(1);
    expect(getWorkingDaysBetween("2027-01-11", "2027-01-08")).toBe(-1);
  });

  it("skips weekends when starting on Saturday or Sunday", () => {
    // Saturday 2027-01-02 -> Day 1 is Monday 2027-01-04
    expect(addWorkingDays("2027-01-02", 1)).toBe("2027-01-04");
    // Sunday 2027-01-03 -> Day 1 is Monday 2027-01-04
    expect(addWorkingDays("2027-01-03", 1)).toBe("2027-01-04");
  });

  it("calculates service-specific SLA deadlines accurately", () => {
    // FINGERPRINT: 3 working days
    // Thu 2027-01-07 -> Fri 01-08 (1), Mon 01-11 (2), Tue 01-12 (3)
    expect(getDueDate("2027-01-07", "FINGERPRINT")).toBe("2027-01-12");

    // APOSTILLE: 7 working days
    // Wed 2026-12-30 -> Dec 31 (1), Jan 1 (2), Jan 4 (3), Jan 5 (4), Jan 6 (5), Jan 7 (6), Jan 8 (7)
    expect(getDueDate("2026-12-30", "APOSTILLE")).toBe("2027-01-08");

    // POLICE_CERT: 10 working days
    // Wed 2026-12-23 -> Dec 24 (1), 25 (2), 28 (3), 29 (4), 30 (5), 31 (6), Jan 1 (7), 4 (8), 5 (9), 6 (10)
    expect(getDueDate("2026-12-23", "POLICE_CERT")).toBe("2027-01-06");
  });

  it("maintains inverse consistency between addWorkingDays and getWorkingDaysBetween", () => {
    const start = "2026-12-24";
    for (const days of [0, 1, 3, 5, 7, 10, 14]) {
      const target = addWorkingDays(start, days);
      expect(getWorkingDaysBetween(start, target)).toBe(days);
    }
  });

  it("rejects invalid calendar dates", () => {
    expect(() => parseDateOnly("2027-02-30")).toThrow();
    expect(() => parseDateOnly("01-11-2027")).toThrow();
  });

  it("detects late orders correctly and excludes DELIVERED orders", () => {
    // Due 2027-01-08 (before TODAY 2027-01-11)
    expect(
      isLate({ stage: "SUBMITTED", receivedOn: "2026-12-24", service: "POLICE_CERT" }, TODAY)
    ).toBe(true);

    // Delivered order with old received date is never late
    expect(
      isLate({ stage: "DELIVERED", receivedOn: "2026-12-21", service: "APOSTILLE" }, TODAY)
    ).toBe(false);

    // Due today (2027-01-11) is NOT late yet
    expect(
      isLate({ stage: "DOCS_CHECKED", receivedOn: "2026-12-31", service: "APOSTILLE" }, TODAY)
    ).toBe(false);
  });

  it("detects at-risk orders (due today or within 2 working days) and excludes late/delivered", () => {
    // PT-1002: APOSTILLE received 2026-12-31 -> due Mon 2027-01-11 (today -> 0 wd)
    expect(
      isAtRisk({ stage: "DOCS_CHECKED", receivedOn: "2026-12-31", service: "APOSTILLE" }, TODAY)
    ).toBe(true);

    // PT-1003: FINGERPRINT received 2027-01-07 -> due Tue 2027-01-12 (1 wd away)
    expect(
      isAtRisk({ stage: "RECEIVED", receivedOn: "2027-01-07", service: "FINGERPRINT" }, TODAY)
    ).toBe(true);

    // PT-1007: FINGERPRINT received 2027-01-08 -> due Wed 2027-01-13 (2 wd away)
    expect(
      isAtRisk({ stage: "RECEIVED", receivedOn: "2027-01-08", service: "FINGERPRINT" }, TODAY)
    ).toBe(true);

    // Late order is NOT also marked at-risk
    expect(
      isAtRisk({ stage: "SUBMITTED", receivedOn: "2026-12-24", service: "POLICE_CERT" }, TODAY)
    ).toBe(false);

    // Order due in 3+ working days is ON_TRACK
    expect(
      getRiskStatus({ stage: "RECEIVED", receivedOn: "2027-01-08", service: "POLICE_CERT" }, TODAY)
    ).toBe("ON_TRACK");
  });
});
