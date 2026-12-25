// @ts-check

/**
 * @typedef {import("./date-presets.js").DateRangePresetValue} DateRangePresetValue
 */

/**
 * @param {Date} today
 * @param {number} offset
 */
function daysFrom(today, offset) {
  return new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + offset,
  );
}

/**
 * The first and last day of `count` whole months.
 *
 * @param {number} year
 * @param {number} month
 * @param {number} count
 * @returns {[Date, Date]}
 */
function wholeMonths(year, month, count) {
  return [new Date(year, month, 1), new Date(year, month + count, 0)];
}

export const datePresets = Object.freeze({
  /** @type {DateRangePresetValue} */
  today: ({ today }) => [daysFrom(today, 0), daysFrom(today, 0)],
  /** @type {DateRangePresetValue} */
  yesterday: ({ today }) => [daysFrom(today, -1), daysFrom(today, -1)],
  /** @type {(days: number) => DateRangePresetValue} */
  lastDays:
    (days) =>
    ({ today }) => [daysFrom(today, 1 - days), daysFrom(today, 0)],
  /** @type {(days: number) => DateRangePresetValue} */
  nextDays:
    (days) =>
    ({ today }) => [daysFrom(today, 0), daysFrom(today, days - 1)],
  /** @type {DateRangePresetValue} */
  thisWeek: ({ today, firstDayOfWeek }) => {
    const back = (today.getDay() - firstDayOfWeek + 7) % 7;
    return [daysFrom(today, -back), daysFrom(today, 6 - back)];
  },
  /** @type {DateRangePresetValue} */
  lastWeek: ({ today, firstDayOfWeek }) => {
    const back = (today.getDay() - firstDayOfWeek + 7) % 7;
    return [daysFrom(today, -back - 7), daysFrom(today, -back - 1)];
  },
  /** @type {DateRangePresetValue} */
  thisMonth: ({ today }) =>
    wholeMonths(today.getFullYear(), today.getMonth(), 1),
  /** @type {DateRangePresetValue} */
  lastMonth: ({ today }) =>
    wholeMonths(today.getFullYear(), today.getMonth() - 1, 1),
  /** @type {DateRangePresetValue} */
  thisQuarter: ({ today }) =>
    wholeMonths(today.getFullYear(), Math.floor(today.getMonth() / 3) * 3, 3),
  /** @type {DateRangePresetValue} */
  lastQuarter: ({ today }) =>
    wholeMonths(
      today.getFullYear(),
      Math.floor(today.getMonth() / 3) * 3 - 3,
      3,
    ),
  /** @type {DateRangePresetValue} */
  thisYear: ({ today }) => wholeMonths(today.getFullYear(), 0, 12),
  /** @type {DateRangePresetValue} */
  yearToDate: ({ today }) => [
    new Date(today.getFullYear(), 0, 1),
    daysFrom(today, 0),
  ],
});
