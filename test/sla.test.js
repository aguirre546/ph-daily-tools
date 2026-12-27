import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  addBusinessDays,
  businessDaysBetween,
  calculateSlaDueDate,
  formatSlaSummary,
  isBusinessDay,
} from "../src/sla.js";

describe("business-day rules", () => {
  it("treats ordinary weekdays as business days", () => {
    assert.equal(isBusinessDay("2026-01-05"), true); // Monday
    assert.equal(isBusinessDay("2026-01-03"), false); // Saturday
    assert.equal(isBusinessDay("2026-01-01"), false); // New Year's Day, Thursday
  });

  it("honors the regular-only vs regular+special toggle", () => {
    assert.equal(isBusinessDay("2026-12-24", { includeSpecial: true }), false);
    assert.equal(isBusinessDay("2026-12-24", { includeSpecial: false }), true);
    assert.equal(isBusinessDay("2026-12-25", { includeSpecial: false }), false);
  });

  it("counts EDSA anniversary as a working day", () => {
    assert.equal(isBusinessDay("2026-02-25"), true);
  });
});

describe("addBusinessDays", () => {
  it("moves Friday + 1 business day to Monday", () => {
    assert.equal(addBusinessDays("2026-01-09", 1), "2026-01-12");
  });

  it("computes 3, 5, and 10 business days from a Monday", () => {
    assert.equal(addBusinessDays("2026-01-05", 3), "2026-01-08");
    assert.equal(addBusinessDays("2026-01-05", 5), "2026-01-12");
    assert.equal(addBusinessDays("2026-01-05", 10), "2026-01-19");
  });

  it("skips Holy Week regular holidays", () => {
    // Wed 1 Apr 2026 + 1 business day skips Maundy Thursday and Good Friday.
    assert.equal(addBusinessDays("2026-04-01", 1), "2026-04-06");
  });

  it("changes the due date when special holidays are included", () => {
    // Wednesday 23 Dec 2026 + 1 business day.
    // Regular only: Thursday 24 Dec is a working day.
    assert.equal(
      addBusinessDays("2026-12-23", 1, { includeSpecial: false }),
      "2026-12-24",
    );
    // Regular + special: skip Christmas Eve, Christmas Day, weekend, Rizal Day.
    assert.equal(
      addBusinessDays("2026-12-23", 1, { includeSpecial: true }),
      "2026-12-28",
    );
  });

  it("crosses from 2026 into 2027", () => {
    // Wednesday 30 Dec 2026 is Rizal Day. Start Tuesday 29 Dec + 1 business day.
    // Regular+special skips Rizal Day, New Year's Eve, New Year's Day, weekend.
    assert.equal(addBusinessDays("2026-12-29", 1, { includeSpecial: true }), "2027-01-04");
  });

  it("returns the start date when N is 0", () => {
    assert.equal(addBusinessDays("2026-03-20", 0), "2026-03-20");
  });

  it("rejects invalid N", () => {
    assert.throws(() => addBusinessDays("2026-01-05", -1), /non-negative integer/);
    assert.throws(() => addBusinessDays("2026-01-05", 1.5), /non-negative integer/);
  });
});

describe("SLA result payload", () => {
  it("lists skipped weekends and holidays", () => {
    const result = calculateSlaDueDate({
      startDate: "2026-12-23",
      businessDays: 1,
      includeSpecial: true,
    });
    assert.equal(result.dueDate, "2026-12-28");
    assert.equal(result.dueWeekday, "Monday");
    assert.ok(result.skippedHolidays.some((item) => item.date === "2026-12-24"));
    assert.ok(result.skippedHolidays.some((item) => item.date === "2026-12-25"));
    assert.ok(result.skippedWeekends.length >= 2);
    const summary = formatSlaSummary(result);
    assert.match(summary, /2026-12-28/);
    assert.match(summary, /regular \+ special/);
  });

  it("counts business days between two dates", () => {
    assert.equal(businessDaysBetween("2026-01-05", "2026-01-08"), 3);
    assert.equal(businessDaysBetween("2026-01-09", "2026-01-12"), 1);
  });
});
