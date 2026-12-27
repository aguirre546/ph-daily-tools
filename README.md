# PH Remote & Ops Helper

[![CI](https://github.com/aguirre546/ph-daily-tools/actions/workflows/ci.yml/badge.svg)](https://github.com/aguirre546/ph-daily-tools/actions/workflows/ci.yml)

Local-first everyday utility for Philippines-based remote workers and operations analysts. Three focused tools run in the browser with a zero-dependency Node static server:

1. **PHT Timezone Converter & Overlap Planner** — live Manila clock, DST-aware conversion, meeting slider, and a copyable invite line.
2. **PH-Holiday SLA & Business-Day Calculator** — due dates that skip weekends and 2026–2027 Philippine holidays.
3. **Shift, Overtime & Rate Calculator** — USD/PHP rates, overtime multipliers, and 10% night differential.

No accounts, no network calls, and no npm packages beyond Node itself.

## Requirements

- Node.js 18 or newer

## Run locally

```bash
npm start
```

Then open [http://127.0.0.1:3000](http://127.0.0.1:3000).

Optional environment variables:

- `PORT` — default `3000`
- `HOST` — default `127.0.0.1`

## Tests

```bash
npm test
```

`npm test` runs the built-in `node:test` suite. Core calculation logic lives in pure ES modules under `src/`.

## Tool examples

### 1. Timezone converter

Manila is always UTC+8. Other zones use `Intl.DateTimeFormat`, so US, UK, and Central European daylight saving time is applied automatically.

Example: **15 Jan 2026, 09:00 PHT**

| Zone | Local time |
| --- | --- |
| Manila (PHT) | 09:00 |
| US Eastern | 14 Jan, 20:00 EST |
| US Pacific | 14 Jan, 17:00 PST |
| UK / London | 01:00 GMT |
| Singapore | 09:00 SGT |
| UTC | 01:00 |

On **15 Jul 2026, 09:00 PHT**, US Eastern is 21:00 EDT the previous day and London is 02:00 BST.

Use the meeting-time slider to scrub through the Manila day, then **Copy invite line** for a single paste-ready string covering every supported zone.

The overlap planner highlights Manila hours where both sides are inside their local work windows (default 09:00–18:00). US daytime usually overlaps a Manila night shift, so a 21:00–06:00 PHT preset is included. Windows may wrap midnight; the end hour is exclusive.

### 2. Holiday SLA calculator

Convention: the start date is day 0. “5 business days” means five working days *after* the start date.

```text
Start: Friday 9 Jan 2026
N = 1 business day
Due: Monday 12 Jan 2026
```

```text
Start: Wednesday 23 Dec 2026
N = 1
Regular holidays only → Thursday 24 Dec 2026
Regular + special     → Monday 28 Dec 2026
  (skips Christmas Eve, Christmas Day, and the weekend)
```

Holiday coverage toggle:

- **Regular holidays only** — New Year, Holy Week regular days, Independence Day, Christmas, and the other proclaimed regular holidays.
- **Regular + special non-working holidays** — also skips Chinese New Year, Black Saturday, Ninoy Aquino Day, All Saints’ / All Souls’, Christmas Eve, and similar special days.

EDSA People Power Anniversary is a special *working* day in 2026 and 2027, so the calculator does not skip it.

The 2026–2027 table follows Proclamation Nos. 1006, 1189, 1264, and 1427. 2027 Eid’l Fitr and Eid’l Adha dates are marked tentative until separate proclamations are issued.

### 3. Shift and rate calculator

Example inputs:

- Hourly rate: `$10.00`
- Exchange rate: `58` PHP per USD
- Regular hours: `8`
- Overtime: `2` hours at `1.25×`
- Night hours: `3` at `10%` night differential

Results:

- Daily / weekly / monthly: `$80.00` / `$400.00` / `$1,760.00`
- Regular pay: `$80.00`
- Overtime: `$25.00`
- Night differential: `$3.00`
- Total: `$108.00` / `₱6,264.00`

Monthly PHP salaries convert with configurable hours per day and days per month (defaults: 8 and 22). Night overtime hours receive the overtime multiplier first, then the night differential.

## Project layout

```text
server.js              Zero-dependency static server (`npm start`)
public/                Web UI
src/timezone.js        PHT conversion, DST, overlap, invite line
src/holidays.js        2026–2027 PH holiday table
src/sla.js             Business-day / SLA due dates
src/pay.js             Shift, overtime, and rate math
test/                  node:test unit tests
.github/workflows/ci.yml
```

## License

MIT
