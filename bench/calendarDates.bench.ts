// Pure-logic benchmark: no jsdom, no Svelte, run directly via bun (`bunx ostia bench bench/<this file>.bench.ts`, optionally filtered — see contributing/performance.md).
// The DatePicker's date helpers. Each day cell formats its label, and every
// typed commit, value change and date rule goes through parseDate, so the
// cases time a month's worth of work, not one call.
import { group, task } from "ostia";
import {
  formatDate,
  getCalendarLocale,
  isMonthFirst,
  parseDate,
  yearSuffix,
} from "../src/DatePicker/calendar-dates.js";
import { dayState } from "../src/DatePicker/day-state.js";

const english = getCalendarLocale("en");
const german = getCalendarLocale("de");

// The 42 days of a month grid.
const days = Array.from({ length: 42 }, (_, i) => new Date(2024, 2, i - 3));

function parseContext(l10n: typeof english, dateFormat: string) {
  return { l10n, dateFormat, onError: () => {} };
}

group("formatDate, one month of day labels", () => {
  task("en, l, F j, Y", () => {
    for (const day of days) formatDate(day, "l, F j, Y", english);
  });
  task("de, l, F j, Y", () => {
    for (const day of days) formatDate(day, "l, F j, Y", german);
  });
});

group("parseDate, one month of typed dates", () => {
  const numeric = days.map((day) => formatDate(day, "m/d/Y", english));
  const words = days.map((day) => formatDate(day, "F j, Y", german));
  const withTime = days.map((day) => formatDate(day, "Y-m-d h:i K", english));
  const numericContext = parseContext(english, "m/d/Y");
  const wordsContext = parseContext(german, "F j, Y");
  const timeContext = parseContext(english, "Y-m-d h:i K");
  task("en, m/d/Y", () => {
    for (const text of numeric) parseDate(text, numericContext);
  });
  task("de, F j, Y", () => {
    for (const text of words) parseDate(text, wordsContext);
  });
  task("en, Y-m-d h:i K", () => {
    for (const text of withTime) parseDate(text, timeContext);
  });
});

group("header order, one navigation", () => {
  // A month change reads both, per month on show.
  task("ja", () => {
    isMonthFirst("ja");
    yearSuffix("ja");
  });
  task("de", () => {
    isMonthFirst("de");
    yearSuffix("de");
  });
});

group("dayState, one month", () => {
  const rules = Array.from({ length: 365 }, (_, i) => new Date(2024, 0, i + 1));
  const disabled = new Set(rules.map((date) => date.toDateString()));
  const context = {
    selected: [new Date(2024, 2, 8), new Date(2024, 2, 20)],
    range: true,
    today: new Date(2024, 2, 15),
    isEnabled: (date: Date) => !disabled.has(date.toDateString()),
  };
  task("range, 365 disabled dates", () => {
    for (const day of days) dayState(day, context);
  });
});
