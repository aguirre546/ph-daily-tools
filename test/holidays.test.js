import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  HOLIDAYS,
  addCalendarDays,
  getNonWorkingHoliday,
  holidaysOn,
  isNonWorkingHoliday,
  isWeekend,
  listHolidays,
  parseYmd,
  weekdayName,
} from "../src/holidays.js";

describe("holiday table", () => {
  it("covers 2026 and 2027 with regular and special entries", () => {
    const years = new Set(HOLIDAYS.map((holiday) => holiday.year));
    assert.deepEqual([...years].sort(), [2026, 2027]);
    assert.ok(HOLIDAYS.some((holiday) => holiday.type === "regular"));
    assert.ok(HOLIDAYS.some((holiday) => holiday.type === "special"));
  });

  it("includes proclaimed 2026 regular holidays", () => {
    const dates = listHolidays({ year: 2026, includeSpecial: false })
      .filter((holiday) => holiday.type === "regular")
      .map((holiday) => holiday.date);
    for (const date of [
      "2026-01-01",
      "2026-03-20",
      "2026-04-02",
      "2026-04-03",
      "2026-04-09",
      "2026-05-01",
      "2026-05-27",
      "2026-06-12",
      "2026-08-31",
      "2026-11-30",
      "2026-12-25",
      "2026-12-30",
    ]) {
      assert.ok(dates.includes(date), `missing ${date}`);
    }
  });

  it("classifies Christmas Eve as special and Christmas Day as regular", () => {
    assert.equal(getNonWorkingHoliday("2026-12-24", { includeSpecial: true }).type, "special");
    assert.equal(getNonWorkingHoliday("2026-12-24", { includeSpecial: false }), null);
    assert.equal(getNonWorkingHoliday("2026-12-25").type, "regular");
  });

  it("does not treat EDSA anniversary as a non-working holiday", () => {
    assert.equal(isNonWorkingHoliday("2026-02-25"), false);
    assert.equal(isNonWorkingHoliday("2027-02-25"), false);
    assert.equal(holidaysOn("2026-02-25")[0].type, "special-working");
  });

  it("flags tentative 2027 Eid dates", () => {
    const fitr = holidaysOn("2027-03-10")[0];
    const adha = holidaysOn("2027-05-17")[0];
    assert.equal(fitr.tentative, true);
    assert.equal(adha.tentative, true);
  });
});

describe("calendar helpers", () => {
  it("parses valid dates and rejects impossible ones", () => {
    assert.deepEqual(parseYmd("2026-02-17"), { year: 2026, month: 2, day: 17 });
    assert.throws(() => parseYmd("2026-02-30"), /Invalid date/);
    assert.throws(() => parseYmd("26-01-01"), /Invalid date/);
  });

  it("identifies weekends without timezone drift", () => {
    assert.equal(isWeekend("2026-01-03"), true); // Saturday
    assert.equal(isWeekend("2026-01-04"), true); // Sunday
    assert.equal(isWeekend("2026-01-05"), false); // Monday
    assert.equal(weekdayName("2026-12-25"), "Friday");
    assert.equal(addCalendarDays("2026-12-31", 1), "2027-01-01");
  });
});
