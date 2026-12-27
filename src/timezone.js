/**
 * PHT timezone conversion and overlap planning.
 * All zone math uses Intl.DateTimeFormat so daylight saving time is applied
 * from the runtime's IANA data rather than hard-coded offsets.
 */

export const MANILA_ZONE = "Asia/Manila";

export const ZONES = [
  {
    id: "pht",
    label: "Manila (PHT)",
    short: "PHT",
    timeZone: "Asia/Manila",
  },
  {
    id: "et",
    label: "US Eastern",
    short: "ET",
    timeZone: "America/New_York",
  },
  {
    id: "ct",
    label: "US Central",
    short: "CT",
    timeZone: "America/Chicago",
  },
  {
    id: "pt",
    label: "US Pacific",
    short: "PT",
    timeZone: "America/Los_Angeles",
  },
  {
    id: "uk",
    label: "UK / London",
    short: "UK",
    timeZone: "Europe/London",
  },
  {
    id: "cet",
    label: "Central Europe",
    short: "CET",
    timeZone: "Europe/Berlin",
  },
  {
    id: "sgt",
    label: "Singapore",
    short: "SGT",
    timeZone: "Asia/Singapore",
  },
  {
    id: "utc",
    label: "UTC",
    short: "UTC",
    timeZone: "UTC",
  },
];

const ZONE_BY_ID = new Map(ZONES.map((zone) => [zone.id, zone]));
const ZONE_BY_IANA = new Map(ZONES.map((zone) => [zone.timeZone, zone]));

export function getZone(idOrIana) {
  const zone = ZONE_BY_ID.get(idOrIana) || ZONE_BY_IANA.get(idOrIana);
  if (!zone) {
    throw new Error(`Unknown time zone: ${idOrIana}`);
  }
  return zone;
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function partsMap(date, timeZone, options) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    ...options,
  });
  const map = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== "literal") {
      map[part.type] = part.value;
    }
  }
  return map;
}

/**
 * Offset of `timeZone` from UTC at `date`, in minutes.
 * Positive means ahead of UTC (Manila is +480).
 */
export function getOffsetMinutes(date, timeZone) {
  const instant = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(instant.getTime())) {
    throw new Error("Invalid date");
  }
  const parts = partsMap(instant, timeZone, {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return Math.round((asUtc - instant.getTime()) / 60000);
}

export function formatOffset(offsetMinutes) {
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMinutes);
  const hours = Math.floor(abs / 60);
  const minutes = abs % 60;
  return minutes === 0
    ? `UTC${sign}${hours}`
    : `UTC${sign}${hours}:${pad(minutes)}`;
}

/**
 * Northern-hemisphere DST check used by the supported zones:
 * a zone observes DST when its January and July offsets differ, and the
 * current offset is the daylight (larger) one.
 */
export function isDaylightSaving(date, timeZone) {
  const instant = date instanceof Date ? date : new Date(date);
  const year = instant.getUTCFullYear();
  const january = new Date(Date.UTC(year, 0, 1, 12, 0, 0));
  const july = new Date(Date.UTC(year, 6, 1, 12, 0, 0));
  const janOffset = getOffsetMinutes(january, timeZone);
  const julOffset = getOffsetMinutes(july, timeZone);
  if (janOffset === julOffset) {
    return false;
  }
  const standard = Math.min(janOffset, julOffset);
  return getOffsetMinutes(instant, timeZone) !== standard;
}

export function getZonedParts(date, timeZone) {
  const instant = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(instant.getTime())) {
    throw new Error("Invalid date");
  }
  const parts = partsMap(instant, timeZone, {
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  });
  const offsetMinutes = getOffsetMinutes(instant, timeZone);
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
    weekday: parts.weekday,
    timeZoneName: parts.timeZoneName,
    offsetMinutes,
    offsetLabel: formatOffset(offsetMinutes),
    dst: isDaylightSaving(instant, timeZone),
    isoDate: `${parts.year}-${parts.month}-${parts.day}`,
    isoTime: `${parts.hour}:${parts.minute}`,
  };
}

/**
 * Interpret a wall-clock time in `timeZone` and return the matching UTC instant.
 * Two refinement passes handle DST gaps and overlaps.
 */
export function zonedWallTimeToDate(
  { year, month, day, hour = 0, minute = 0, second = 0 },
  timeZone,
) {
  const utcGuess = Date.UTC(year, month - 1, day, hour, minute, second);
  let instant = utcGuess - getOffsetMinutes(new Date(utcGuess), timeZone) * 60000;
  instant = utcGuess - getOffsetMinutes(new Date(instant), timeZone) * 60000;
  return new Date(instant);
}

export function formatInZone(date, timeZone, options = {}) {
  const instant = date instanceof Date ? date : new Date(date);
  const {
    weekday = true,
    seconds = false,
    zoneName = true,
  } = options;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: weekday ? "short" : undefined,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: seconds ? "2-digit" : undefined,
    hourCycle: "h23",
    timeZoneName: zoneName ? "short" : undefined,
  }).format(instant);
}

export function formatClock(date, timeZone) {
  const instant = date instanceof Date ? date : new Date(date);
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(instant);
}

export function convertInstant(date, zoneIds = ZONES.map((zone) => zone.id)) {
  const instant = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(instant.getTime())) {
    throw new Error("Invalid date");
  }
  return zoneIds.map((id) => {
    const zone = getZone(id);
    const parts = getZonedParts(instant, zone.timeZone);
    return {
      ...zone,
      ...parts,
      formatted: formatInZone(instant, zone.timeZone),
      clock: formatClock(instant, zone.timeZone),
    };
  });
}

export function convertWallTime(wallTime, fromZoneId, zoneIds) {
  const from = getZone(fromZoneId);
  const instant = zonedWallTimeToDate(wallTime, from.timeZone);
  return {
    instant,
    conversions: convertInstant(instant, zoneIds),
  };
}

export function liveSnapshot(now = new Date()) {
  return {
    instant: now,
    manila: convertInstant(now, ["pht"])[0],
    zones: convertInstant(now),
  };
}

function hourInWindow(hour, startHour, endHour) {
  if (startHour === endHour) {
    return true;
  }
  if (startHour < endHour) {
    return hour >= startHour && hour < endHour;
  }
  return hour >= startHour || hour < endHour;
}

/**
 * Hours of the Manila day (0–23) where both Manila and `otherZoneId` fall
 * inside the given local work windows.
 */
export function overlapHours({
  date = new Date(),
  otherZoneId,
  manilaStart = 9,
  manilaEnd = 18,
  otherStart = 9,
  otherEnd = 18,
} = {}) {
  const other = getZone(otherZoneId);
  const manilaParts = getZonedParts(date, MANILA_ZONE);
  const hours = [];
  for (let hour = 0; hour < 24; hour += 1) {
    const instant = zonedWallTimeToDate(
      {
        year: manilaParts.year,
        month: manilaParts.month,
        day: manilaParts.day,
        hour,
        minute: 0,
      },
      MANILA_ZONE,
    );
    const otherParts = getZonedParts(instant, other.timeZone);
    const manilaOpen = hourInWindow(hour, manilaStart, manilaEnd);
    const otherOpen = hourInWindow(otherParts.hour, otherStart, otherEnd);
    hours.push({
      manilaHour: hour,
      otherHour: otherParts.hour,
      otherDate: otherParts.isoDate,
      manilaOpen,
      otherOpen,
      overlap: manilaOpen && otherOpen,
    });
  }
  return hours;
}

export function overlapSummary(options) {
  const hours = overlapHours(options);
  const overlapping = hours.filter((slot) => slot.overlap);
  if (overlapping.length === 0) {
    return {
      hours,
      count: 0,
      label: "No overlap in the selected work windows",
      ranges: [],
    };
  }
  const ranges = [];
  let rangeStart = overlapping[0].manilaHour;
  let previous = overlapping[0].manilaHour;
  for (let i = 1; i < overlapping.length; i += 1) {
    const current = overlapping[i].manilaHour;
    if (current === previous + 1) {
      previous = current;
      continue;
    }
    ranges.push({ start: rangeStart, end: previous + 1 });
    rangeStart = current;
    previous = current;
  }
  ranges.push({ start: rangeStart, end: previous + 1 });
  const label = ranges
    .map((range) => `${pad(range.start)}:00–${pad(range.end % 24)}:00 PHT`)
    .join(", ");
  return {
    hours,
    count: overlapping.length,
    label,
    ranges,
  };
}

export function meetingSliderSnapshot({
  date = new Date(),
  manilaHour = 9,
  manilaMinute = 0,
} = {}) {
  const manilaParts = getZonedParts(date, MANILA_ZONE);
  const instant = zonedWallTimeToDate(
    {
      year: manilaParts.year,
      month: manilaParts.month,
      day: manilaParts.day,
      hour: manilaHour,
      minute: manilaMinute,
    },
    MANILA_ZONE,
  );
  return {
    instant,
    manilaHour,
    manilaMinute,
    conversions: convertInstant(instant),
  };
}

export function buildInviteLine({
  instant,
  title = "Meeting",
  zoneIds = ZONES.map((zone) => zone.id),
} = {}) {
  const when = instant instanceof Date ? instant : new Date(instant);
  if (Number.isNaN(when.getTime())) {
    throw new Error("Invalid date");
  }
  const conversions = convertInstant(when, zoneIds);
  const pieces = conversions.map((zone) => {
    const dst = zone.dst ? " DST" : "";
    return `${zone.short} ${zone.weekday} ${pad(zone.day)} ${monthShort(zone.month)} ${zone.isoTime} (${zone.offsetLabel}${dst})`;
  });
  return `${title}: ${pieces.join(" · ")}`;
}

function monthShort(month) {
  return ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][
    month - 1
  ];
}
