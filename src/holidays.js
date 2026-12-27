/**
 * Philippine regular and special non-working holidays for 2026–2027.
 *
 * Sources:
 * - Proclamation No. 1006 (3 Sep 2025) for 2026
 * - Proclamation No. 1189 (Eid'l Fitr, 20 Mar 2026)
 * - Proclamation No. 1264 (Eid'l Adha, 27 May 2026)
 * - Proclamation No. 1427 (8 Sep 2026) for 2027
 *
 * EDSA People Power Anniversary is a special *working* day in both years
 * and is listed separately so SLA math does not skip it.
 *
 * 2027 Eid'l Fitr and Eid'l Adha were still awaiting separate proclamations
 * when this table was compiled. Estimated dates are included and flagged
 * `tentative: true` so planners can see the assumption.
 */

export const HOLIDAY_TYPES = {
  REGULAR: "regular",
  SPECIAL: "special",
  SPECIAL_WORKING: "special-working",
};

export const HOLIDAYS = [
  // 2026 regular holidays
  { date: "2026-01-01", name: "New Year's Day", type: "regular", year: 2026 },
  { date: "2026-03-20", name: "Eid'l Fitr", type: "regular", year: 2026 },
  { date: "2026-04-02", name: "Maundy Thursday", type: "regular", year: 2026 },
  { date: "2026-04-03", name: "Good Friday", type: "regular", year: 2026 },
  { date: "2026-04-09", name: "Araw ng Kagitingan", type: "regular", year: 2026 },
  { date: "2026-05-01", name: "Labor Day", type: "regular", year: 2026 },
  { date: "2026-05-27", name: "Eid'l Adha", type: "regular", year: 2026 },
  { date: "2026-06-12", name: "Independence Day", type: "regular", year: 2026 },
  { date: "2026-08-31", name: "National Heroes Day", type: "regular", year: 2026 },
  { date: "2026-11-30", name: "Bonifacio Day", type: "regular", year: 2026 },
  { date: "2026-12-25", name: "Christmas Day", type: "regular", year: 2026 },
  { date: "2026-12-30", name: "Rizal Day", type: "regular", year: 2026 },

  // 2026 special non-working days
  { date: "2026-02-17", name: "Chinese New Year", type: "special", year: 2026 },
  { date: "2026-04-04", name: "Black Saturday", type: "special", year: 2026 },
  { date: "2026-08-21", name: "Ninoy Aquino Day", type: "special", year: 2026 },
  { date: "2026-11-01", name: "All Saints' Day", type: "special", year: 2026 },
  { date: "2026-11-02", name: "All Souls' Day", type: "special", year: 2026 },
  { date: "2026-12-08", name: "Feast of the Immaculate Conception", type: "special", year: 2026 },
  { date: "2026-12-24", name: "Christmas Eve", type: "special", year: 2026 },
  { date: "2026-12-31", name: "Last Day of the Year", type: "special", year: 2026 },

  // 2026 special working day (not skipped by the SLA calculator)
  {
    date: "2026-02-25",
    name: "EDSA People Power Revolution Anniversary",
    type: "special-working",
    year: 2026,
  },

  // 2027 regular holidays
  { date: "2027-01-01", name: "New Year's Day", type: "regular", year: 2027 },
  {
    date: "2027-03-10",
    name: "Eid'l Fitr",
    type: "regular",
    year: 2027,
    tentative: true,
  },
  { date: "2027-03-25", name: "Maundy Thursday", type: "regular", year: 2027 },
  { date: "2027-03-26", name: "Good Friday", type: "regular", year: 2027 },
  { date: "2027-04-09", name: "Araw ng Kagitingan", type: "regular", year: 2027 },
  { date: "2027-05-01", name: "Labor Day", type: "regular", year: 2027 },
  {
    date: "2027-05-17",
    name: "Eid'l Adha",
    type: "regular",
    year: 2027,
    tentative: true,
  },
  { date: "2027-06-12", name: "Independence Day", type: "regular", year: 2027 },
  { date: "2027-08-30", name: "National Heroes Day", type: "regular", year: 2027 },
  { date: "2027-11-30", name: "Bonifacio Day", type: "regular", year: 2027 },
  { date: "2027-12-25", name: "Christmas Day", type: "regular", year: 2027 },
  { date: "2027-12-30", name: "Rizal Day", type: "regular", year: 2027 },

  // 2027 special non-working days
  { date: "2027-02-06", name: "Chinese New Year", type: "special", year: 2027 },
  { date: "2027-03-27", name: "Black Saturday", type: "special", year: 2027 },
  { date: "2027-08-21", name: "Ninoy Aquino Day", type: "special", year: 2027 },
  { date: "2027-11-01", name: "All Saints' Day", type: "special", year: 2027 },
  { date: "2027-11-02", name: "All Souls' Day", type: "special", year: 2027 },
  { date: "2027-12-08", name: "Feast of the Immaculate Conception", type: "special", year: 2027 },
  { date: "2027-12-24", name: "Christmas Eve", type: "special", year: 2027 },
  { date: "2027-12-31", name: "Last Day of the Year", type: "special", year: 2027 },

  {
    date: "2027-02-25",
    name: "EDSA People Power Revolution Anniversary",
    type: "special-working",
    year: 2027,
  },
];

const HOLIDAY_BY_DATE = new Map();
for (const holiday of HOLIDAYS) {
  const existing = HOLIDAY_BY_DATE.get(holiday.date) || [];
  existing.push(holiday);
  HOLIDAY_BY_DATE.set(holiday.date, existing);
}

export function parseYmd(ymd) {
  if (typeof ymd !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(ymd)) {
    throw new Error(`Invalid date: ${ymd}`);
  }
  const [year, month, day] = ymd.split("-").map(Number);
  const probe = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    throw new Error(`Invalid date: ${ymd}`);
  }
  return { year, month, day };
}

export function formatYmd({ year, month, day }) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function addCalendarDays(ymd, days) {
  const { year, month, day } = parseYmd(ymd);
  const next = new Date(Date.UTC(year, month - 1, day + days, 12, 0, 0));
  return formatYmd({
    year: next.getUTCFullYear(),
    month: next.getUTCMonth() + 1,
    day: next.getUTCDate(),
  });
}

export function weekdayIndex(ymd) {
  const { year, month, day } = parseYmd(ymd);
  return new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).getUTCDay();
}

export function isWeekend(ymd) {
  const day = weekdayIndex(ymd);
  return day === 0 || day === 6;
}

export function weekdayName(ymd) {
  return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][
    weekdayIndex(ymd)
  ];
}

export function holidaysOn(ymd) {
  parseYmd(ymd);
  return HOLIDAY_BY_DATE.get(ymd) ? [...HOLIDAY_BY_DATE.get(ymd)] : [];
}

export function listHolidays({ year, includeSpecial = true } = {}) {
  return HOLIDAYS.filter((holiday) => {
    if (year && holiday.year !== year) {
      return false;
    }
    if (holiday.type === HOLIDAY_TYPES.SPECIAL_WORKING) {
      return true;
    }
    if (holiday.type === HOLIDAY_TYPES.SPECIAL && !includeSpecial) {
      return false;
    }
    return true;
  }).sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Non-working holiday lookup used by the SLA calculator.
 * Special working days never count as non-working.
 */
export function getNonWorkingHoliday(ymd, { includeSpecial = true } = {}) {
  const matches = holidaysOn(ymd).filter((holiday) => {
    if (holiday.type === HOLIDAY_TYPES.REGULAR) {
      return true;
    }
    if (holiday.type === HOLIDAY_TYPES.SPECIAL) {
      return includeSpecial;
    }
    return false;
  });
  return matches[0] || null;
}

export function isNonWorkingHoliday(ymd, options) {
  return getNonWorkingHoliday(ymd, options) !== null;
}

export function supportedYears() {
  return [2026, 2027];
}
