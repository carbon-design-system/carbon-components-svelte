import {
  formatDate,
  getCalendarLocale,
  isoWeek,
} from "../../src/DatePicker/calendar-dates.js";
import {
  type CalendarInstance,
  type CalendarOptions,
  createCalendarEngine,
} from "../../src/DatePicker/calendar.js";

// Properties every calendar holds, checked over many dates, months and
// locales. CI also runs this file in time zones where a daylight-saving
// switch skips midnight (America/Santiago, America/Havana, Asia/Tehran) and
// where a whole day was skipped (Pacific/Apia, December 2011).

const created: CalendarInstance[] = [];

afterEach(() => {
  for (const instance of created.splice(0)) instance.destroy();
  document.body.replaceChildren();
});

function create(options: CalendarOptions = {}) {
  const input = document.createElement("input");
  document.body.append(input);
  const instance = createCalendarEngine(input, {
    errorHandler: () => {},
    dateFormat: "Y-m-d",
    ...options,
  });
  assert(instance);
  created.push(instance);
  return instance;
}

const ymd = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

/**
 * Deterministic dates and times, so a failure always reproduces, from 2000
 * on so two-digit years read back. Noon and midnight minutes test AM/PM.
 */
function sampleDates(count: number, seed = 1) {
  let state = seed;
  const next = () => {
    state = (state * 1_103_515_245 + 12_345) % 2 ** 31;
    return state / 2 ** 31;
  };
  const dates: Date[] = [];
  for (let i = 0; i < count; i++) {
    dates.push(
      new Date(
        2000 + Math.floor(next() * 80),
        Math.floor(next() * 12),
        1 + Math.floor(next() * 28),
        Math.floor(next() * 24),
        Math.floor(next() * 60),
        Math.floor(next() * 60),
      ),
    );
  }
  dates.push(new Date(2024, 1, 29), new Date(2000, 1, 29));
  dates.push(new Date(2024, 2, 5, 0, 15), new Date(2024, 2, 5, 12, 15));
  return dates;
}

/** A date cut to what `format` keeps: the day, the minute or the second. */
function truncate(date: Date, format: string) {
  const copy = new Date(date);
  if (/[HGh]/.test(format)) {
    copy.setSeconds(/[Ss]/.test(format) ? copy.getSeconds() : 0, 0);
    if (!/i/.test(format)) copy.setMinutes(0);
  } else if (format === "U") {
    copy.setMilliseconds(0);
  } else {
    copy.setHours(0, 0, 0, 0);
  }
  return copy.getTime();
}

describe("parseDate reads back what formatDate writes", () => {
  const FORMATS = [
    "Y-m-d",
    "m/d/Y",
    "d.m.Y",
    "F j, Y",
    "j M Y",
    "M j, Y",
    "d/m/y",
    "Ymd",
    "U",
    "Y-m-d H:i",
    "Y-m-d H:i:S",
    "m/d/Y h:i K",
    "F j, Y h:i K",
  ];
  const LOCALES = ["en", "de", "fr", "es", "ru", "ja", "zh", "ko", "ar"];

  it.each(LOCALES)("%s", (key) => {
    const l10n = getCalendarLocale(key);
    const instance = create({ locale: key });
    const mismatches: string[] = [];
    for (const date of sampleDates(150, 7)) {
      for (const format of FORMATS) {
        const text = formatDate(date, format, l10n);
        const parsed = instance.parseDate(text, format)?.getTime();
        if (parsed !== truncate(date, format)) {
          mismatches.push(`${format} "${text}": ${parsed}`);
        }
      }
    }
    expect(mismatches.slice(0, 10)).toEqual([]);
  });
});

describe("parseDate edge cases", () => {
  // As lenient as flatpickr 4.6.13: a day or month past its end rolls over,
  // and text after the format is ignored.
  it.each([
    ["", "Y-m-d", undefined],
    ["abc", "Y-m-d", undefined],
    ["2024-13-45", "Y-m-d", "2025-2-14"],
    ["02/30/2024", "m/d/Y", "2024-3-1"],
    ["2024-2-5", "Y-m-d", "2024-2-5"],
    [" 2024-02-05 ", "Y-m-d", "2024-2-5"],
    ["2024-02-05T10:00", "Y-m-d", "2024-2-5"],
    ["5 Mar 2024", "j M Y", "2024-3-5"],
    ["March 5, 2024", "F j, Y", "2024-3-5"],
  ])("reads %j with %s", (text, format, expected) => {
    const parsed = create().parseDate(text, format);
    expect(parsed && ymd(parsed)).toBe(expected);
  });
});

describe("isEnabled follows the rules", () => {
  const day = (iso: string) => new Date(`${iso}T00:00`).getTime();
  const between = (time: number, from: string, to: string) =>
    time >= day(from) && time <= day(to);
  const cases: Array<[string, CalendarOptions, (time: number) => boolean]> = [
    [
      "minDate and maxDate",
      { minDate: "2024-03-05", maxDate: "2024-04-20" },
      (t) => between(t, "2024-03-05", "2024-04-20"),
    ],
    [
      "disabled dates",
      { disable: ["2024-03-10", new Date(2024, 2, 12)] },
      (t) => t !== day("2024-03-10") && t !== day("2024-03-12"),
    ],
    [
      "disabled ranges",
      { disable: [{ from: "2024-03-08", to: "2024-03-14" }] },
      (t) => !between(t, "2024-03-08", "2024-03-14"),
    ],
    [
      "disabled weekends",
      { disable: [(date: Date) => date.getDay() === 0 || date.getDay() === 6] },
      (t) => new Date(t).getDay() !== 0 && new Date(t).getDay() !== 6,
    ],
    [
      "enabled dates and ranges",
      {
        enable: [
          "2024-03-03",
          { from: "2024-03-20", to: "2024-03-25" },
          (date: Date) => date.getDate() === 1,
        ],
      },
      (t) =>
        t === day("2024-03-03") ||
        between(t, "2024-03-20", "2024-03-25") ||
        new Date(t).getDate() === 1,
    ],
    [
      "bounds with rules",
      {
        minDate: "2024-03-02",
        maxDate: "2024-04-28",
        disable: [{ from: "2024-04-01", to: "2024-04-07" }],
      },
      (t) =>
        between(t, "2024-03-02", "2024-04-28") &&
        !between(t, "2024-04-01", "2024-04-07"),
    ],
  ];

  it.each(cases)("%s", (_, options, expected) => {
    const instance = create(options);
    const mismatches: string[] = [];
    for (let offset = 0; offset < 90; offset++) {
      const date = new Date(2024, 1, 15 + offset);
      if (instance.isEnabled(date) !== expected(date.getTime())) {
        mismatches.push(date.toDateString());
      }
    }
    expect(mismatches).toEqual([]);
  });
});

// 252 months: about a second, more on a busy machine. The timeout is each
// test's: `bun test` ignores a `describe`'s options.
const MONTHS_TIMEOUT = 20_000;
const MONTHS = Array.from({ length: 21 * 12 }, (_, i) => new Date(2010, i, 1));

type Cell = HTMLElement & { dateObj: Date };

function cellsOf(instance: CalendarInstance) {
  return [
    ...instance.calendarContainer.querySelectorAll<Cell>(
      ".bx--date-picker__month-days .bx--date-picker__day",
    ),
  ];
}

/**
 * What is wrong with a month's grid, if anything. Each cell should show the
 * day its position names: from the Sunday on or before the 1st, counted
 * without time zones.
 */
function gridProblems(instance: CalendarInstance, month: Date) {
  const cells = cellsOf(instance);
  const problems: string[] = [];
  if (cells.length !== 42) problems.push(`${cells.length} cells`);
  const first = Date.UTC(month.getFullYear(), month.getMonth(), 1);
  const lead = new Date(first).getUTCDay();
  cells.forEach((cell, i) => {
    const nominal = new Date(first + (i - lead) * 86_400_000);
    const y = nominal.getUTCFullYear();
    const m = nominal.getUTCMonth();
    const d = nominal.getUTCDate();
    // A day the zone skipped (Apia, December 30, 2011) has no date to show.
    if (new Date(y, m, d).getDate() !== d) return;
    const name = `${y}-${m + 1}-${d}`;
    if (ymd(cell.dateObj) !== name) {
      problems.push(`cell ${i} is ${ymd(cell.dateObj)}, not ${name}`);
    }
    if (cell.textContent !== String(d)) {
      problems.push(`${name} reads ${cell.textContent}`);
    }
    const outside = m !== month.getMonth();
    if (
      cell.classList.contains("bx--date-picker__day--outside-month") !== outside
    ) {
      problems.push(`${name} outside-month`);
    }
  });
  return problems;
}

describe("every month from 2010 to 2030", () => {
  it(
    "shows six weeks of consecutive days, with ISO week numbers",
    () => {
      const instance = create({ weekNumbers: true, now: new Date(2020, 0, 1) });
      instance.open();
      const problems: string[] = [];
      for (const month of MONTHS) {
        instance.jumpToDate(month);
        const cells = cellsOf(instance);
        const weeks = [
          ...instance.calendarContainer.querySelectorAll(
            ".bx--date-picker__week-number",
          ),
        ].map((cell) => cell.textContent);
        const expected = [0, 1, 2, 3, 4, 5].map((row) =>
          String(isoWeek(cells[row * 7 + 6].dateObj)),
        );
        for (const problem of gridProblems(instance, month)) {
          problems.push(`${ymd(month)}: ${problem}`);
        }
        if (weeks.join() !== expected.join()) {
          problems.push(`${ymd(month)}: weeks ${weeks} != ${expected}`);
        }
      }
      expect(problems.slice(0, 5)).toEqual([]);
    },
    MONTHS_TIMEOUT,
  );

  it(
    "highlights a range spanning the month",
    () => {
      const instance = create({ mode: "range", now: new Date(2020, 0, 1) });
      instance.open();
      const problems: string[] = [];
      for (const month of MONTHS) {
        const first = new Date(month.getFullYear(), month.getMonth(), 1);
        const last = new Date(month.getFullYear(), month.getMonth() + 1, 0);
        instance.setDate([first, last]);
        instance.jumpToDate(month);
        for (const cell of cellsOf(instance)) {
          const key = ymd(cell.dateObj);
          const has = (state: string) =>
            cell.classList.contains(`bx--date-picker__day--${state}`);
          const inside =
            cell.dateObj.getMonth() === month.getMonth() &&
            key !== ymd(first) &&
            key !== ymd(last);
          if (has("range-start") !== (key === ymd(first))) {
            problems.push(`${key} range-start`);
          }
          if (has("range-end") !== (key === ymd(last))) {
            problems.push(`${key} range-end`);
          }
          if (has("in-range") !== inside) problems.push(`${key} in-range`);
        }
      }
      expect(problems.slice(0, 5)).toEqual([]);
    },
    MONTHS_TIMEOUT,
  );
});
