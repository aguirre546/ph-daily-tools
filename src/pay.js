/**
 * Shift, overtime, and rate calculator for PH remote / ops work.
 *
 * Night differential follows the Labor Code standard of 10% of the
 * applicable hourly rate for work between 10:00 PM and 6:00 AM.
 * Overtime night hours receive the OT multiplier first, then ND.
 */

export const DEFAULT_NIGHT_DIFF_RATE = 0.1;
export const DEFAULT_USD_PHP = 58;
export const DEFAULT_HOURS_PER_DAY = 8;
export const DEFAULT_DAYS_PER_WEEK = 5;
export const DEFAULT_DAYS_PER_MONTH = 22;

function assertPositive(name, value, { allowZero = false } = {}) {
  const number = Number(value);
  if (!Number.isFinite(number) || (allowZero ? number < 0 : number <= 0)) {
    throw new Error(`${name} must be a ${allowZero ? "non-negative" : "positive"} number`);
  }
  return number;
}

export function roundMoney(value, digits = 2) {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function convertCurrency(amount, from, to, usdToPhp = DEFAULT_USD_PHP) {
  const value = Number(amount);
  const rate = assertPositive("Exchange rate", usdToPhp);
  if (!Number.isFinite(value)) {
    throw new Error("Amount must be a number");
  }
  const source = String(from).toUpperCase();
  const target = String(to).toUpperCase();
  if (source === target) {
    return value;
  }
  if (source === "USD" && target === "PHP") {
    return value * rate;
  }
  if (source === "PHP" && target === "USD") {
    return value / rate;
  }
  throw new Error(`Unsupported currency conversion: ${from} → ${to}`);
}

export function normalizeRates({
  amount,
  rateType,
  currency,
  usdToPhp = DEFAULT_USD_PHP,
  hoursPerDay = DEFAULT_HOURS_PER_DAY,
  daysPerWeek = DEFAULT_DAYS_PER_WEEK,
  daysPerMonth = DEFAULT_DAYS_PER_MONTH,
} = {}) {
  const pay = assertPositive("Rate amount", amount);
  const hours = assertPositive("Hours per day", hoursPerDay);
  const weekDays = assertPositive("Days per week", daysPerWeek);
  const monthDays = assertPositive("Days per month", daysPerMonth);
  const fx = assertPositive("Exchange rate", usdToPhp);
  const type = String(rateType || "").toLowerCase();
  const unit = String(currency || "").toUpperCase();

  if (type !== "hourly" && type !== "monthly") {
    throw new Error("Rate type must be hourly or monthly");
  }
  if (unit !== "USD" && unit !== "PHP") {
    throw new Error("Currency must be USD or PHP");
  }

  let hourly;
  let monthly;
  if (type === "hourly") {
    hourly = pay;
    monthly = hourly * hours * monthDays;
  } else {
    monthly = pay;
    hourly = monthly / monthDays / hours;
  }

  const daily = hourly * hours;
  const weekly = daily * weekDays;

  const pack = (value) => ({
    hourly: roundMoney(value.hourly, 4),
    daily: roundMoney(value.daily),
    weekly: roundMoney(value.weekly),
    monthly: roundMoney(value.monthly),
  });

  const inInput = { hourly, daily, weekly, monthly };
  const usd =
    unit === "USD"
      ? inInput
      : {
          hourly: convertCurrency(hourly, "PHP", "USD", fx),
          daily: convertCurrency(daily, "PHP", "USD", fx),
          weekly: convertCurrency(weekly, "PHP", "USD", fx),
          monthly: convertCurrency(monthly, "PHP", "USD", fx),
        };
  const php =
    unit === "PHP"
      ? inInput
      : {
          hourly: convertCurrency(hourly, "USD", "PHP", fx),
          daily: convertCurrency(daily, "USD", "PHP", fx),
          weekly: convertCurrency(weekly, "USD", "PHP", fx),
          monthly: convertCurrency(monthly, "USD", "PHP", fx),
        };

  return {
    input: { amount: pay, rateType: type, currency: unit },
    hoursPerDay: hours,
    daysPerWeek: weekDays,
    daysPerMonth: monthDays,
    usdToPhp: fx,
    usd: pack(usd),
    php: pack(php),
    hourlyInput: hourly,
  };
}

export function calculateShiftPay({
  amount,
  rateType,
  currency,
  usdToPhp = DEFAULT_USD_PHP,
  hoursPerDay = DEFAULT_HOURS_PER_DAY,
  daysPerWeek = DEFAULT_DAYS_PER_WEEK,
  daysPerMonth = DEFAULT_DAYS_PER_MONTH,
  regularHours = DEFAULT_HOURS_PER_DAY,
  overtimeHours = 0,
  overtimeMultiplier = 1.25,
  nightHours = 0,
  nightOvertimeHours = 0,
  nightDiffRate = DEFAULT_NIGHT_DIFF_RATE,
} = {}) {
  const rates = normalizeRates({
    amount,
    rateType,
    currency,
    usdToPhp,
    hoursPerDay,
    daysPerWeek,
    daysPerMonth,
  });

  const regular = assertPositive("Regular hours", regularHours, { allowZero: true });
  const overtime = assertPositive("Overtime hours", overtimeHours, { allowZero: true });
  const night = assertPositive("Night hours", nightHours, { allowZero: true });
  const nightOt = assertPositive("Night overtime hours", nightOvertimeHours, {
    allowZero: true,
  });
  const otMultiplier = assertPositive("Overtime multiplier", overtimeMultiplier);
  const ndRate = assertPositive("Night differential rate", nightDiffRate, {
    allowZero: true,
  });

  if (nightOt > overtime) {
    throw new Error("Night overtime hours cannot exceed overtime hours");
  }
  if (nightOt > night) {
    throw new Error("Night overtime hours cannot exceed night hours");
  }
  if (night > regular + overtime) {
    throw new Error("Night hours cannot exceed regular plus overtime hours");
  }

  const hourly = rates.hourlyInput;
  const regularPay = regular * hourly;
  const overtimePay = overtime * hourly * otMultiplier;
  const nightRegularHours = night - nightOt;
  const nightDiffPay =
    nightRegularHours * hourly * ndRate + nightOt * hourly * otMultiplier * ndRate;
  const total = regularPay + overtimePay + nightDiffPay;

  const unit = rates.input.currency;
  const toUsd = (value) =>
    unit === "USD" ? value : convertCurrency(value, "PHP", "USD", rates.usdToPhp);
  const toPhp = (value) =>
    unit === "PHP" ? value : convertCurrency(value, "USD", "PHP", rates.usdToPhp);

  const money = (value) => ({
    input: roundMoney(value),
    usd: roundMoney(toUsd(value)),
    php: roundMoney(toPhp(value)),
  });

  return {
    rates,
    hours: {
      regular,
      overtime,
      night,
      nightOvertime: nightOt,
      nightRegular: nightRegularHours,
    },
    overtimeMultiplier: otMultiplier,
    nightDiffRate: ndRate,
    regularPay: money(regularPay),
    overtimePay: money(overtimePay),
    nightDiffPay: money(nightDiffPay),
    total: money(total),
  };
}

function formatMoney(amount, currency) {
  const digits = currency === "PHP" ? 2 : 2;
  const formatted = Number(amount).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return currency === "PHP" ? `₱${formatted}` : `$${formatted}`;
}

export function formatPaySummary(result) {
  const { rates, hours } = result;
  const ndPercent = roundMoney(result.nightDiffRate * 100, 2);
  const lines = [
    "Shift / rate summary",
    `Rate: ${formatMoney(rates.usd.hourly, "USD")}/hr · ${formatMoney(rates.php.hourly, "PHP")}/hr @ ${rates.usdToPhp} PHP/USD`,
    `Daily / weekly / monthly: ${formatMoney(rates.usd.daily, "USD")} / ${formatMoney(rates.usd.weekly, "USD")} / ${formatMoney(rates.usd.monthly, "USD")}`,
    `PHP equivalents: ${formatMoney(rates.php.daily, "PHP")} / ${formatMoney(rates.php.weekly, "PHP")} / ${formatMoney(rates.php.monthly, "PHP")}`,
    `Regular: ${hours.regular.toFixed(2)} h → ${formatMoney(result.regularPay.usd, "USD")} / ${formatMoney(result.regularPay.php, "PHP")}`,
    `Overtime: ${hours.overtime.toFixed(2)} h × ${result.overtimeMultiplier} → ${formatMoney(result.overtimePay.usd, "USD")} / ${formatMoney(result.overtimePay.php, "PHP")}`,
    `Night differential: ${hours.night.toFixed(2)} h × ${ndPercent}% → ${formatMoney(result.nightDiffPay.usd, "USD")} / ${formatMoney(result.nightDiffPay.php, "PHP")}`,
    `Total: ${formatMoney(result.total.usd, "USD")} / ${formatMoney(result.total.php, "PHP")}`,
  ];
  return lines.join("\n");
}
