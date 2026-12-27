import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  MANILA_ZONE,
  ZONES,
  buildInviteLine,
  convertInstant,
  convertWallTime,
  formatOffset,
  getOffsetMinutes,
  getZone,
  isDaylightSaving,
  liveSnapshot,
  meetingSliderSnapshot,
  overlapSummary,
  zonedWallTimeToDate,
} from "../src/timezone.js";

describe("timezone catalog", () => {
  it("includes Manila and the required counterpart zones", () => {
    const ids = ZONES.map((zone) => zone.id);
    assert.deepEqual(ids, ["pht", "et", "ct", "pt", "uk", "cet", "sgt", "utc"]);
    assert.equal(getZone("pht").timeZone, MANILA_ZONE);
    assert.equal(getZone("America/New_York").id, "et");
  });

  it("rejects unknown zones", () => {
    assert.throws(() => getZone("mars"), /Unknown time zone/);
  });
});

describe("offsets and DST via Intl", () => {
  it("keeps Manila at UTC+8 year-round", () => {
    const winter = new Date("2026-01-15T04:00:00Z");
    const summer = new Date("2026-07-15T04:00:00Z");
    assert.equal(getOffsetMinutes(winter, "Asia/Manila"), 480);
    assert.equal(getOffsetMinutes(summer, "Asia/Manila"), 480);
    assert.equal(isDaylightSaving(winter, "Asia/Manila"), false);
    assert.equal(isDaylightSaving(summer, "Asia/Manila"), false);
    assert.equal(formatOffset(480), "UTC+8");
  });

  it("applies US Eastern standard and daylight offsets", () => {
    const january = new Date("2026-01-15T17:00:00Z");
    const july = new Date("2026-07-15T16:00:00Z");
    assert.equal(getOffsetMinutes(january, "America/New_York"), -300);
    assert.equal(getOffsetMinutes(july, "America/New_York"), -240);
    assert.equal(isDaylightSaving(january, "America/New_York"), false);
    assert.equal(isDaylightSaving(july, "America/New_York"), true);
  });

  it("applies US Pacific, London, and Central Europe DST", () => {
    const january = new Date("2026-01-15T12:00:00Z");
    const july = new Date("2026-07-15T12:00:00Z");
    assert.equal(getOffsetMinutes(january, "America/Los_Angeles"), -480);
    assert.equal(getOffsetMinutes(july, "America/Los_Angeles"), -420);
    assert.equal(getOffsetMinutes(january, "Europe/London"), 0);
    assert.equal(getOffsetMinutes(july, "Europe/London"), 60);
    assert.equal(getOffsetMinutes(january, "Europe/Berlin"), 60);
    assert.equal(getOffsetMinutes(july, "Europe/Berlin"), 120);
    assert.equal(isDaylightSaving(july, "Europe/London"), true);
    assert.equal(isDaylightSaving(january, "Europe/Berlin"), false);
  });

  it("keeps Singapore and UTC free of DST", () => {
    const july = new Date("2026-07-15T12:00:00Z");
    assert.equal(getOffsetMinutes(july, "Asia/Singapore"), 480);
    assert.equal(getOffsetMinutes(july, "UTC"), 0);
    assert.equal(isDaylightSaving(july, "Asia/Singapore"), false);
    assert.equal(isDaylightSaving(july, "UTC"), false);
  });

  it("observes the 2026 US spring-forward boundary", () => {
    // US DST starts 8 Mar 2026 at 02:00 local.
    const before = new Date("2026-03-08T06:30:00Z"); // 01:30 EST
    const after = new Date("2026-03-08T07:30:00Z"); // 03:30 EDT
    assert.equal(getOffsetMinutes(before, "America/New_York"), -300);
    assert.equal(getOffsetMinutes(after, "America/New_York"), -240);
  });
});

describe("wall time conversion", () => {
  it("converts 09:00 PHT on a winter weekday", () => {
    const { conversions } = convertWallTime(
      { year: 2026, month: 1, day: 15, hour: 9, minute: 0 },
      "pht",
    );
    const byId = Object.fromEntries(conversions.map((row) => [row.id, row]));
    assert.equal(byId.pht.isoTime, "09:00");
    assert.equal(byId.utc.isoTime, "01:00");
    assert.equal(byId.et.isoTime, "20:00");
    assert.equal(byId.et.isoDate, "2026-01-14");
    assert.equal(byId.pt.isoTime, "17:00");
    assert.equal(byId.sgt.isoTime, "09:00");
    assert.equal(byId.uk.isoTime, "01:00");
    assert.equal(byId.cet.isoTime, "02:00");
  });

  it("converts 09:00 PHT during northern summer DST", () => {
    const { conversions } = convertWallTime(
      { year: 2026, month: 7, day: 15, hour: 9, minute: 0 },
      "pht",
    );
    const byId = Object.fromEntries(conversions.map((row) => [row.id, row]));
    assert.equal(byId.et.isoTime, "21:00");
    assert.equal(byId.et.isoDate, "2026-07-14");
    assert.equal(byId.pt.isoTime, "18:00");
    assert.equal(byId.uk.isoTime, "02:00");
    assert.equal(byId.cet.isoTime, "03:00");
    assert.equal(byId.et.dst, true);
    assert.equal(byId.uk.dst, true);
  });

  it("round-trips a New York wall time through UTC", () => {
    const instant = zonedWallTimeToDate(
      { year: 2026, month: 7, day: 4, hour: 15, minute: 30 },
      "America/New_York",
    );
    const rows = convertInstant(instant, ["et", "pht"]);
    assert.equal(rows[0].isoTime, "15:30");
    assert.equal(rows[1].isoTime, "03:30");
    assert.equal(rows[1].isoDate, "2026-07-05");
  });
});

describe("overlap planner and invite line", () => {
  it("finds Manila–US Eastern overlap for a night-shift Manila window", () => {
    const daytime = overlapSummary({
      date: new Date("2026-01-15T04:00:00Z"),
      otherZoneId: "et",
    });
    assert.equal(daytime.count, 0);

    const summary = overlapSummary({
      date: new Date("2026-01-15T04:00:00Z"),
      otherZoneId: "et",
      manilaStart: 21,
      manilaEnd: 6,
    });
    assert.ok(summary.count > 0);
    assert.match(summary.label, /PHT/);
    assert.ok(summary.hours.some((slot) => slot.overlap));
  });

  it("finds daytime overlap between Manila and Singapore", () => {
    const summary = overlapSummary({
      date: new Date("2026-01-15T04:00:00Z"),
      otherZoneId: "sgt",
    });
    assert.equal(summary.count, 9);
  });

  it("reports no overlap when windows cannot meet", () => {
    const summary = overlapSummary({
      date: new Date("2026-01-15T04:00:00Z"),
      otherZoneId: "pt",
      manilaStart: 9,
      manilaEnd: 12,
      otherStart: 9,
      otherEnd: 12,
    });
    assert.equal(summary.count, 0);
    assert.match(summary.label, /No overlap/);
  });

  it("builds a copyable invite line covering every zone", () => {
    const instant = zonedWallTimeToDate(
      { year: 2026, month: 12, day: 28, hour: 21, minute: 0 },
      "Asia/Manila",
    );
    const line = buildInviteLine({ instant, title: "Ops standup" });
    assert.match(line, /^Ops standup:/);
    for (const zone of ZONES) {
      assert.match(line, new RegExp(zone.short));
    }
    assert.match(line, /21:00/);
  });

  it("exposes a live Manila snapshot and meeting slider", () => {
    const now = new Date("2026-06-01T00:00:00Z");
    const live = liveSnapshot(now);
    assert.equal(live.manila.isoTime, "08:00");
    const slider = meetingSliderSnapshot({ date: now, manilaHour: 21, manilaMinute: 0 });
    const pht = slider.conversions.find((row) => row.id === "pht");
    assert.equal(pht.isoTime, "21:00");
  });
});
