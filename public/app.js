import {
  buildInviteLine,
  convertWallTime,
  liveSnapshot,
  meetingSliderSnapshot,
  overlapSummary,
} from "/src/timezone.js";
import { listHolidays, weekdayName } from "/src/holidays.js";
import { calculateSlaDueDate, formatSlaSummary } from "/src/sla.js";
import { calculateShiftPay, formatPaySummary } from "/src/pay.js";

const $ = (id) => document.getElementById(id);

const state = {
  inviteLine: "",
  slaSummary: "",
  paySummary: "",
  sliderHour: 9,
};

function pad(value) {
  return String(value).padStart(2, "0");
}

function manilaNowParts() {
  const live = liveSnapshot(new Date());
  return live.manila;
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.hidden = true;
  }, 1600);
}

async function copyText(text, button) {
  const original = button ? button.textContent : "";
  if (!text) {
    showToast("Nothing to copy yet");
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    if (button) {
      button.textContent = "Copied";
      clearTimeout(copyText.timer);
      copyText.timer = setTimeout(() => {
        button.textContent = original;
      }, 1400);
    } else {
      showToast("Copied");
    }
  } catch {
    showToast("Copy failed");
  }
}

function setActiveTab(tabId) {
  for (const tab of document.querySelectorAll(".tab")) {
    tab.classList.toggle("is-active", tab.dataset.tab === tabId);
  }
  for (const panel of document.querySelectorAll(".panel")) {
    panel.classList.toggle("is-active", panel.id === `panel-${tabId}`);
  }
}

function fillLiveClock() {
  const live = liveSnapshot(new Date());
  $("manila-clock").textContent = live.manila.clock;
  $("manila-date").textContent = `${live.manila.weekday}, ${live.manila.isoDate} · ${live.manila.offsetLabel}`;
}

function renderConversions(conversions, instant) {
  const body = $("tz-body");
  body.replaceChildren();
  for (const row of conversions) {
    const tr = document.createElement("tr");
    const zone = document.createElement("td");
    zone.textContent = row.label;
    const time = document.createElement("td");
    time.textContent = `${row.weekday} ${row.isoDate} ${row.isoTime}`;
    const offset = document.createElement("td");
    offset.textContent = row.offsetLabel;
    const dst = document.createElement("td");
    dst.textContent = row.dst ? "Yes" : "No";
    tr.append(zone, time, offset, dst);
    body.append(tr);
  }
  state.inviteLine = buildInviteLine({ instant, title: "Meeting" });
  $("invite-line").textContent = state.inviteLine;
}

function currentWallTime() {
  const dateValue = $("tz-date").value;
  const timeValue = $("tz-time").value || "09:00";
  const [year, month, day] = dateValue.split("-").map(Number);
  const [hour, minute] = timeValue.split(":").map(Number);
  return { year, month, day, hour, minute };
}

function renderOverlap() {
  const dateValue = $("tz-date").value;
  const [year, month, day] = dateValue.split("-").map(Number);
  const summary = overlapSummary({
    date: convertWallTime({ year, month, day, hour: 12, minute: 0 }, "pht").instant,
    otherZoneId: $("overlap-zone").value,
    manilaStart: Number($("manila-start").value),
    manilaEnd: Number($("manila-end").value),
    otherStart: Number($("other-start").value),
    otherEnd: Number($("other-end").value),
  });
  $("overlap-label").textContent =
    summary.count === 0
      ? summary.label
      : `${summary.count} overlapping hour${summary.count === 1 ? "" : "s"}: ${summary.label}`;
  const bar = $("overlap-bar");
  bar.replaceChildren();
  for (const slot of summary.hours) {
    const cell = document.createElement("span");
    if (slot.overlap) {
      cell.className = "overlap";
    } else if (slot.manilaOpen) {
      cell.className = "open";
    }
    cell.title = `${pad(slot.manilaHour)}:00 PHT`;
    bar.append(cell);
  }
}

function syncSliderFromTime() {
  const timeValue = $("tz-time").value || "09:00";
  const [hour, minute] = timeValue.split(":").map(Number);
  $("tz-slider").value = String(hour);
  $("slider-label").textContent = `${pad(hour)}:${pad(minute || 0)} PHT`;
}

function convertFromForm() {
  const wall = currentWallTime();
  if (!Number.isFinite(wall.year) || !Number.isFinite(wall.hour)) {
    $("invite-line").textContent = "Enter a valid Manila date and time.";
    return;
  }
  syncSliderFromTime();
  const { instant, conversions } = convertWallTime(wall, "pht");
  renderConversions(conversions, instant);
  renderOverlap();
}

function applyLivePht() {
  const manila = manilaNowParts();
  $("tz-date").value = manila.isoDate;
  $("tz-time").value = manila.isoTime;
  $("tz-slider").value = String(manila.hour);
  $("slider-label").textContent = `${pad(manila.hour)}:${pad(manila.minute)} PHT`;
  convertFromForm();
}

function applySlider(hour) {
  const dateValue = $("tz-date").value;
  const [year, month, day] = dateValue.split("-").map(Number);
  const snapshot = meetingSliderSnapshot({
    date: convertWallTime({ year, month, day, hour: 12, minute: 0 }, "pht").instant,
    manilaHour: hour,
    manilaMinute: 0,
  });
  $("tz-time").value = `${pad(hour)}:00`;
  $("slider-label").textContent = `${pad(hour)}:00 PHT`;
  renderConversions(snapshot.conversions, snapshot.instant);
  renderOverlap();
}

function renderHolidayTable() {
  const body = $("holiday-body");
  body.replaceChildren();
  const includeSpecial = document.querySelector('input[name="holiday-mode"]:checked').value === "all";
  for (const holiday of listHolidays({ includeSpecial })) {
    const tr = document.createElement("tr");
    const date = document.createElement("td");
    date.textContent = holiday.date;
    const weekday = document.createElement("td");
    weekday.textContent = weekdayName(holiday.date);
    const name = document.createElement("td");
    name.textContent = holiday.tentative ? `${holiday.name} (tentative)` : holiday.name;
    const type = document.createElement("td");
    type.textContent = holiday.type;
    tr.append(date, weekday, name, type);
    body.append(tr);
  }
}

function clearSlaResult(message) {
  $("sla-due").textContent = message;
  $("sla-due").classList.add("error");
  $("sla-meta").textContent = "";
  $("sla-skips").replaceChildren();
  state.slaSummary = "";
}

function runSla() {
  const includeSpecial = document.querySelector('input[name="holiday-mode"]:checked').value === "all";
  try {
    if (!$("sla-start").value) {
      throw new Error("Enter a start date");
    }
    if ($("sla-days").value === "") {
      throw new Error("Enter the number of business days");
    }
    const result = calculateSlaDueDate({
      startDate: $("sla-start").value,
      businessDays: Number($("sla-days").value),
      includeSpecial,
    });
    $("sla-due").textContent = `${result.dueDate} · ${result.dueWeekday}`;
    $("sla-due").classList.remove("error");
    const dayWord = result.businessDays === 1 ? "business day" : "business days";
    $("sla-meta").textContent = `${result.businessDays} ${dayWord} after ${result.startDate} (${result.startWeekday}). ${result.calendarDays} calendar days spanned.`;
    const skips = $("sla-skips");
    skips.replaceChildren();
    const items = [
      `Weekends skipped: ${result.skippedWeekends.length}`,
      `Holidays skipped: ${result.skippedHolidays.length}`,
      ...result.skippedHolidays.map(
        (item) => `${item.date} · ${item.holiday.name} (${item.holiday.type})`,
      ),
    ];
    for (const text of items) {
      const li = document.createElement("li");
      li.textContent = text;
      skips.append(li);
    }
    state.slaSummary = formatSlaSummary(result);
  } catch (error) {
    clearSlaResult(error.message);
  }
  renderHolidayTable();
}

function money(amount, currency) {
  const formatted = Number(amount).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return currency === "PHP" ? `₱${formatted}` : `$${formatted}`;
}

function clearPayResult(message) {
  $("pay-total").textContent = message;
  $("pay-total").classList.add("error");
  const body = $("rate-body");
  body.replaceChildren();
  const tr = document.createElement("tr");
  const td = document.createElement("td");
  td.colSpan = 3;
  td.textContent = "Fix the inputs above to see rate equivalents.";
  tr.append(td);
  body.append(tr);
  $("pay-breakdown").replaceChildren();
  $("pay-summary").textContent = "";
  state.paySummary = "";
}

function runPay() {
  try {
    if ($("pay-amount").value === "") {
      throw new Error("Enter a rate amount");
    }
    const result = calculateShiftPay({
      amount: Number($("pay-amount").value),
      rateType: $("pay-type").value,
      currency: $("pay-currency").value,
      usdToPhp: Number($("pay-fx").value),
      hoursPerDay: Number($("pay-hpd").value),
      daysPerWeek: Number($("pay-dpw").value),
      daysPerMonth: Number($("pay-dpm").value),
      regularHours: Number($("pay-regular").value),
      overtimeHours: Number($("pay-ot").value),
      overtimeMultiplier: Number($("pay-mult").value),
      nightHours: Number($("pay-night").value),
      nightOvertimeHours: Number($("pay-night-ot").value),
      nightDiffRate: Number($("pay-nd").value),
    });
    const body = $("rate-body");
    body.replaceChildren();
    for (const key of ["hourly", "daily", "weekly", "monthly"]) {
      const tr = document.createElement("tr");
      const label = document.createElement("td");
      label.textContent = key[0].toUpperCase() + key.slice(1);
      const usd = document.createElement("td");
      usd.textContent = money(result.rates.usd[key], "USD");
      const php = document.createElement("td");
      php.textContent = money(result.rates.php[key], "PHP");
      tr.append(label, usd, php);
      body.append(tr);
    }
    $("pay-total").textContent = `${money(result.total.usd, "USD")} · ${money(result.total.php, "PHP")}`;
    $("pay-total").classList.remove("error");
    const breakdown = $("pay-breakdown");
    breakdown.replaceChildren();
    for (const text of [
      `Regular: ${money(result.regularPay.usd, "USD")} / ${money(result.regularPay.php, "PHP")}`,
      `Overtime: ${money(result.overtimePay.usd, "USD")} / ${money(result.overtimePay.php, "PHP")}`,
      `Night differential: ${money(result.nightDiffPay.usd, "USD")} / ${money(result.nightDiffPay.php, "PHP")}`,
    ]) {
      const li = document.createElement("li");
      li.textContent = text;
      breakdown.append(li);
    }
    state.paySummary = formatPaySummary(result);
    $("pay-summary").textContent = state.paySummary;
  } catch (error) {
    clearPayResult(error.message);
  }
}

function bindEvents() {
  for (const tab of document.querySelectorAll(".tab")) {
    tab.addEventListener("click", () => setActiveTab(tab.dataset.tab));
  }

  $("tz-form").addEventListener("submit", (event) => {
    event.preventDefault();
    convertFromForm();
  });
  $("tz-time").addEventListener("change", convertFromForm);
  $("tz-now").addEventListener("click", applyLivePht);
  $("tz-slider").addEventListener("input", (event) => {
    applySlider(Number(event.target.value));
  });
  $("copy-invite").addEventListener("click", (event) => copyText(state.inviteLine, event.currentTarget));
  for (const id of ["overlap-zone", "manila-start", "manila-end", "other-start", "other-end", "tz-date"]) {
    $(id).addEventListener("change", () => {
      convertFromForm();
    });
  }
  $("preset-day").addEventListener("click", () => {
    $("manila-start").value = "9";
    $("manila-end").value = "18";
    convertFromForm();
  });
  $("preset-night").addEventListener("click", () => {
    $("manila-start").value = "21";
    $("manila-end").value = "6";
    convertFromForm();
  });

  $("sla-form").addEventListener("submit", (event) => {
    event.preventDefault();
    runSla();
  });
  $("copy-sla").addEventListener("click", (event) => copyText(state.slaSummary, event.currentTarget));
  for (const chip of document.querySelectorAll("#panel-sla .chip")) {
    chip.addEventListener("click", () => {
      $("sla-days").value = chip.dataset.days;
      runSla();
    });
  }
  for (const radio of document.querySelectorAll('input[name="holiday-mode"]')) {
    radio.addEventListener("change", runSla);
  }

  $("pay-form").addEventListener("submit", (event) => {
    event.preventDefault();
    runPay();
  });
  $("copy-pay").addEventListener("click", (event) => copyText(state.paySummary, event.currentTarget));
  for (const chip of document.querySelectorAll("#panel-pay .chip")) {
    chip.addEventListener("click", () => {
      $("pay-mult").value = chip.dataset.mult;
      runPay();
    });
  }
}

function init() {
  bindEvents();
  fillLiveClock();
  setInterval(fillLiveClock, 1000);
  applyLivePht();
  const manila = manilaNowParts();
  $("sla-start").value = manila.isoDate;
  runSla();
  runPay();
}

init();
