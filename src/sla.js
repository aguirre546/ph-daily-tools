/**
 * Philippine business-day / SLA due-date calculator.
 *
 * Convention: the start date is day 0. "N business days" means N working
 * days after the start date, skipping weekends and selected PH holidays.
 * Example: Friday + 1 business day = Monday (when Monday is a working day).
 */

import {
  addCalendarDays,
  getNonWorkingHoliday,
  isWeekend,
  parseYmd,
  weekdayName,
} from "./holidays.js";

export function isBusinessDay(ymd, { includeSpecial = true } = {}) {
  parseYmd(ymd);
  if (isWeekend(ymd)) {
    return false;
  }
  return getNonWorkingHoliday(ymd, { includeSpecial }) === null;
}

export function nextBusinessDay(ymd, options) {
  let cursor = ymd;
  do {
    cursor = addCalendarDays(cursor, 1);
  } while (!isBusinessDay(cursor, options));
  return cursor;
}

export function addBusinessDays(startYmd, businessDays, options = {}) {
  parseYmd(startYmd);
  const n = Number(businessDays);
  if (!Number.isInteger(n) || n < 0) {
    throw new Error("Business days must be a non-negative integer");
  }
  if (n === 0) {
    return startYmd;
  }

  let remaining = n;
  let cursor = startYmd;
  while (remaining > 0) {
    cursor = addCalendarDays(cursor, 1);
    if (isBusinessDay(cursor, options)) {
      remaining -= 1;
    }
  }
  return cursor;
}

export function businessDaysBetween(startYmd, endYmd, options = {}) {
  parseYmd(startYmd);
  parseYmd(endYmd);
  if (endYmd < startYmd) {
    throw new Error("End date must be on or after the start date");
  }
  let count = 0;
  let cursor = startYmd;
  while (cursor < endYmd) {
    cursor = addCalendarDays(cursor, 1);
    if (isBusinessDay(cursor, options)) {
      count += 1;
    }
  }
  return count;
}

export function calculateSlaDueDate({
  startDate,
  businessDays,
  includeSpecial = true,
} = {}) {
  parseYmd(startDate);
  const n = Number(businessDays);
  if (!Number.isInteger(n) || n < 0) {
    throw new Error("Business days must be a non-negative integer");
  }

  const options = { includeSpecial };
  const dueDate = addBusinessDays(startDate, n, options);
  const skippedWeekends = [];
  const skippedHolidays = [];
  const traversed = [];

  let cursor = startDate;
  while (cursor < dueDate) {
    cursor = addCalendarDays(cursor, 1);
    const weekend = isWeekend(cursor);
    const holiday = getNonWorkingHoliday(cursor, options);
    const business = isBusinessDay(cursor, options);
    const entry = {
      date: cursor,
      weekday: weekdayName(cursor),
      weekend,
      holiday,
      business,
    };
    traversed.push(entry);
    if (weekend) {
      skippedWeekends.push(entry);
    } else if (holiday) {
      skippedHolidays.push(entry);
    }
  }

  const startHoliday = getNonWorkingHoliday(startDate, options);
  return {
    startDate,
    startWeekday: weekdayName(startDate),
    startIsBusinessDay: isBusinessDay(startDate, options),
    startHoliday,
    startIsWeekend: isWeekend(startDate),
    businessDays: n,
    includeSpecial,
    dueDate,
    dueWeekday: weekdayName(dueDate),
    calendarDays: traversed.length,
    skippedWeekends,
    skippedHolidays,
    traversed,
  };
}

export function formatSlaSummary(result) {
  const holidayMode = result.includeSpecial
    ? "regular + special non-working holidays"
    : "regular holidays only";
  const holidayNames = result.skippedHolidays
    .map((item) => `${item.date} ${item.holiday.name}`)
    .join("; ");
  const lines = [
    `SLA due date: ${result.dueDate} (${result.dueWeekday})`,
    `Start: ${result.startDate} (${result.startWeekday})`,
    `Business days: ${result.businessDays}`,
    `Holiday mode: ${holidayMode}`,
    `Calendar days spanned: ${result.calendarDays}`,
    `Weekends skipped: ${result.skippedWeekends.length}`,
    `Holidays skipped: ${result.skippedHolidays.length}${holidayNames ? ` (${holidayNames})` : ""}`,
  ];
  return lines.join("\n");
}
