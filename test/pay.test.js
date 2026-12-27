import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  calculateShiftPay,
  convertCurrency,
  formatPaySummary,
  normalizeRates,
  roundMoney,
} from "../src/pay.js";

describe("currency and rate normalization", () => {
  it("converts USD and PHP with a configurable rate", () => {
    assert.equal(convertCurrency(10, "USD", "PHP", 58), 580);
    assert.equal(convertCurrency(580, "PHP", "USD", 58), 10);
    assert.equal(convertCurrency(12, "USD", "USD", 58), 12);
  });

  it("derives daily, weekly, and monthly amounts from an hourly USD rate", () => {
    const rates = normalizeRates({
      amount: 10,
      rateType: "hourly",
      currency: "USD",
      usdToPhp: 58,
    });
    assert.equal(rates.usd.hourly, 10);
    assert.equal(rates.usd.daily, 80);
    assert.equal(rates.usd.weekly, 400);
    assert.equal(rates.usd.monthly, 1760);
    assert.equal(rates.php.hourly, 580);
    assert.equal(rates.php.monthly, 102080);
  });

  it("derives an hourly rate from a monthly PHP salary", () => {
    const rates = normalizeRates({
      amount: 44000,
      rateType: "monthly",
      currency: "PHP",
      hoursPerDay: 8,
      daysPerMonth: 22,
      usdToPhp: 55,
    });
    assert.equal(rates.php.hourly, 250);
    assert.equal(rates.php.daily, 2000);
    assert.equal(rates.usd.monthly, 800);
  });

  it("rejects invalid inputs", () => {
    assert.throws(
      () => normalizeRates({ amount: 0, rateType: "hourly", currency: "USD" }),
      /positive number/,
    );
    assert.throws(
      () => normalizeRates({ amount: 10, rateType: "weekly", currency: "USD" }),
      /hourly or monthly/,
    );
  });
});

describe("shift, overtime, and night differential", () => {
  it("applies 1.25× overtime and 10% night differential", () => {
    const result = calculateShiftPay({
      amount: 10,
      rateType: "hourly",
      currency: "USD",
      usdToPhp: 50,
      regularHours: 8,
      overtimeHours: 2,
      overtimeMultiplier: 1.25,
      nightHours: 3,
      nightDiffRate: 0.1,
    });
    assert.equal(result.regularPay.usd, 80);
    assert.equal(result.overtimePay.usd, 25);
    assert.equal(result.nightDiffPay.usd, 3);
    assert.equal(result.total.usd, 108);
    assert.equal(result.total.php, 5400);
  });

  it("supports a 1.3× overtime multiplier", () => {
    const result = calculateShiftPay({
      amount: 100,
      rateType: "hourly",
      currency: "PHP",
      overtimeHours: 2,
      overtimeMultiplier: 1.3,
      regularHours: 8,
      nightHours: 0,
    });
    assert.equal(result.overtimePay.php, 260);
    assert.equal(result.total.php, 1060);
  });

  it("applies night differential on overtime night hours after the OT multiplier", () => {
    const result = calculateShiftPay({
      amount: 10,
      rateType: "hourly",
      currency: "USD",
      regularHours: 8,
      overtimeHours: 2,
      overtimeMultiplier: 1.25,
      nightHours: 2,
      nightOvertimeHours: 2,
      nightDiffRate: 0.1,
    });
    // 2h * $10 * 1.25 * 0.10 = $2.50
    assert.equal(result.nightDiffPay.usd, 2.5);
    assert.equal(result.total.usd, 107.5);
  });

  it("rejects night overtime that exceeds overtime or night hours", () => {
    assert.throws(
      () =>
        calculateShiftPay({
          amount: 10,
          rateType: "hourly",
          currency: "USD",
          overtimeHours: 1,
          nightHours: 2,
          nightOvertimeHours: 2,
        }),
      /cannot exceed overtime/,
    );
  });

  it("rejects night hours that exceed the shift length", () => {
    assert.throws(
      () =>
        calculateShiftPay({
          amount: 10,
          rateType: "hourly",
          currency: "USD",
          regularHours: 8,
          overtimeHours: 0,
          nightHours: 20,
        }),
      /cannot exceed regular plus overtime/,
    );
  });

  it("formats a copyable bilingual summary", () => {
    const result = calculateShiftPay({
      amount: 10,
      rateType: "hourly",
      currency: "USD",
      usdToPhp: 58,
      overtimeHours: 1,
      overtimeMultiplier: 1.25,
      nightHours: 1,
    });
    const summary = formatPaySummary(result);
    assert.match(summary, /Shift \/ rate summary/);
    assert.match(summary, /\$10\.00\/hr/);
    assert.match(summary, /₱580\.00\/hr/);
    assert.match(summary, /Night differential/);
    assert.match(summary, /Total:/);
  });
});

describe("rounding", () => {
  it("rounds money to two decimals by default", () => {
    assert.equal(roundMoney(10.126), 10.13);
    assert.equal(roundMoney(10.124), 10.12);
  });
});
