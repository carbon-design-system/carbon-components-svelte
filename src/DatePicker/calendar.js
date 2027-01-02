// @ts-check

import { RESTORE_EVENT } from "../constants/events.js";
import { isClosedFocus } from "../utils/closed-focus.js";
import { isImeComposition } from "../utils/ime-composition.js";
import { resolveLayoutDirection } from "../utils/inline-direction.js";
import { observeMove } from "../utils/observe-move.js";
import {
  compareDays,
  DAY_MS,
  daysInMonth,
  exactDate,
  formatDate,
  formatMonthYear,
  getCalendarLocale,
  isMonthFirst,
  isoWeek,
  parseDate,
  parseTypedDate,
  yearSuffix,
} from "./calendar-dates.js";
import { createMonthSelect } from "./calendar-month-select.js";
import {
  attachCalendar,
  detachCalendar,
  isCalendarEvent,
  markCalendarEvent,
} from "./calendar-registry.js";
import { DAY_STATE_CLASSES, dayState, toNote } from "./day-state.js";
import { readTypedDate } from "./typed-date.js";

/**
 * A day or a month, quarter or year cell, stamped with its date and its
 * index in its grid.
 * @typedef {import("./calendar.js").DayElement & { $i: number }} Cell
 */

/** @typedef {{ dates?: Date[]; missing?: boolean }} Typed */
/** @typedef {import("./calendar.js").UnreadText} UnreadText */

const PREV_ARROW =
  '<svg width="16px" height="16px" viewBox="0 0 16 16"><polygon points="5,8 10,3 10.7,3.7 6.4,8 10.7,12.3 10,13 "/><rect width="16" height="16" style="fill: none" /></svg>';
const NEXT_ARROW =
  '<svg width="16px" height="16px" viewBox="0 0 16 16"><polygon points="11,8 6,13 5.3,12.3 9.6,8 5.3,3.7 6,3 "/><rect width="16" height="16" style="fill: none" /></svg>';

const HOOKS = [
  "onChange",
  "onClose",
  "onDestroy",
  "onMonthChange",
  "onOpen",
  "onReady",
  "onYearChange",
];

const KEY_CODES = {
  Backspace: 8,
  Tab: 9,
  Enter: 13,
  Escape: 27,
  " ": 32,
  PageUp: 33,
  PageDown: 34,
  End: 35,
  Home: 36,
  ArrowLeft: 37,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowDown: 40,
  Delete: 46,
};

const WHITESPACE = /\s+/;

/** Options that change behaviour only: `set` doesn't redraw for them. */
const QUIET_OPTIONS = new Set([
  "allowInput",
  "animate",
  "clickOpens",
  "closeOnSelect",
  "errorHandler",
  "ignoredFocusElements",
  "inert",
  "parseDate",
  "parseText",
  "position",
  "positionElement",
  "prevLabel",
  "nextLabel",
  "rtl",
  "static",
]);

/** Options that change only the field's text: `set` rewrites the value. */
const TEXT_OPTIONS = new Set(["altFormat", "conjunction", "formatDate"]);

// Class names stay literal, so the CSS pruning can find them.
const IN_RANGE = "bx--date-picker__day--in-range";
const RANGE_START = "bx--date-picker__day--range-start";
const RANGE_END = "bx--date-picker__day--range-end";

/** Months and years are picked in a 3-wide grid of 12 cells. */
const GRID_SHIFTS = { 40: 3, 38: -3 };

const TEXT_KEYS = new Set([32, 37, 39]);

/** @param {number} index */
const monthDate = (index) => new Date(Math.floor(index / 12), index % 12, 1);

/**
 * The step ArrowLeft (37) or ArrowRight (39) takes through the cells: the
 * next cell is to the right in LTR and to the left in RTL, as in React
 * Aria's calendar. `0` for any other key.
 *
 * @param {number} code
 * @param {boolean} rtl
 * @returns {-1 | 0 | 1}
 */
export function inlineStep(code, rtl) {
  if (code !== 37 && code !== 39) return 0;
  return (code === 39) === rtl ? -1 : 1;
}

/**
 * The key code of a keyboard event. `keyCode` is deprecated, but it is what
 * flatpickr reads, so synthetic events that only set it still work.
 *
 * @param {KeyboardEvent} event
 */
function keyCodeOf(event) {
  return (
    event.keyCode ||
    KEY_CODES[/** @type {keyof typeof KEY_CODES} */ (event.key)] ||
    0
  );
}

/**
 * The first day cell of a month grid.
 *
 * @param {Element} grid
 * @returns {any}
 */
function firstDay(grid) {
  return grid.querySelector(".bx--date-picker__day");
}

/**
 * @param {string} tag
 * @param {string} [className]
 * @param {string} [content]
 * @returns {any}
 */
function createElement(tag, className, content) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (content !== undefined) element.textContent = content;
  return element;
}

/**
 * @param {Element} element
 * @param {string} className
 * @param {unknown} force
 */
function toggleClass(element, className, force) {
  element.classList.toggle(className, !!force);
}

/** A day a click or Enter can pick. */
const SELECTABLE_DAY =
  ".bx--date-picker__day:not(.bx--date-picker__day--disabled):not(.bx--date-picker__day--blocked)";

/** @param {Event} event */
function eventTarget(event) {
  return /** @type {any} */ (event.composedPath()[0] ?? event.target);
}

/** @param {Date} a @param {Date} b */
function byTime(a, b) {
  return a.getTime() - b.getTime();
}

/** A set of listeners that can be removed together. */
function createListenerGroup() {
  /** @type {Array<() => void>} */
  let removers = [];
  return {
    /**
     * @param {EventTarget} target
     * @param {string} type
     * @param {EventListener} handler
     * @param {AddEventListenerOptions | boolean} [options]
     */
    add(target, type, handler, options) {
      target.addEventListener(type, handler, options);
      removers.push(() => target.removeEventListener(type, handler, options));
    },
    clear() {
      for (const remove of removers) remove();
      removers = [];
    },
  };
}

/**
 * The calendar engine behind DatePicker. Builds the popup or inline
 * calendar for `element` in single, multiple, range, week, month, quarter
 * or year mode. `bind:calendar` wraps the instance it returns
 * (calendar-api.js).
 *
 * @param {HTMLInputElement} element
 * @param {Record<string, any>} [userConfig]
 * @returns {import("./calendar.js").CalendarInstance | null}
 */
export function createCalendarEngine(element, userConfig = {}) {
  /** @type {any} */
  const self = {};
  const listeners = createListenerGroup();
  /** Opens the calendar from the inputs; rebound when `clickOpens` changes. */
  const triggerListeners = createListenerGroup();
  /** Listeners that only matter while the calendar is open. */
  const openListeners = createListenerGroup();

  /** @type {any} */
  const config = {
    allowInput: false,
    allowInvalidPreload: false,
    altFormat: "F j, Y",
    altInput: false,
    animate: true,
    ariaDateFormat: "F j, Y",
    clickOpens: true,
    closeOnSelect: true,
    conjunction: ", ",
    dateFormat: "Y-m-d",
    errorHandler: (/** @type {Error} */ error) => console.warn(error),
    getWeek: isoWeek,
    ignoredFocusElements: [],
    inline: false,
    locale: "en",
    mode: "single",
    nextArrow: NEXT_ARROW,
    position: "auto",
    prevArrow: PREV_ARROW,
    shorthandCurrentMonth: false,
    showMonths: 1,
    static: false,
    weekNumbers: false,
  };
  self.config = config;
  self.input = element;
  self.isOpen = false;
  self.selectedDates = [];
  // A range's only selected date is its start, unless this is set.
  let endOnly = false;

  /** The first and last selected date. Outside a range, only the first. */
  function rangeEnds() {
    const [first, second] = self.selectedDates;
    return endOnly ? [undefined, first] : [first, second];
  }
  self.rangeEnds = rangeEnds;

  /**
   * Typed text that can't be picked, by the field it stays in.
   * @type {Map<HTMLInputElement, UnreadText>}
   */
  const unread = new Map();
  self.unreadText = (/** @type {HTMLInputElement} */ input) =>
    unread.get(input)?.text;
  self.unreadValue = (/** @type {HTMLInputElement} */ input) => {
    const kept = unread.get(input);
    if (!kept?.closed) return kept?.text;
    // A list keeps its other days.
    return isMultiple ? dateString(config.dateFormat) : "";
  };

  /**
   * @param {HTMLInputElement} input
   * @param {UnreadText} [kept]
   */
  function setUnread(input, kept) {
    if (kept) unread.set(input, kept);
    else if (!unread.delete(input)) return;
    config.onUnread?.(input, kept);
  }

  function clearUnread() {
    for (const input of [...unread.keys()]) setUnread(input);
  }

  self.now = new Date();

  // The calendar's parts, built by `fillContents()` and read only here.
  /** @type {HTMLElement} */ let monthNavRef;
  /** @type {HTMLButtonElement} */ let prevMonthNavRef;
  /** @type {HTMLButtonElement} */ let nextMonthNavRef;
  /** @type {HTMLElement} */ let daysRef;
  /** @type {HTMLElement} The first month's day grid, or the month/quarter/year grid. */
  let monthDaysRef;
  /** @type {HTMLElement} */ let weekdaysRef;
  /** @type {HTMLElement} */ let weekNumbersRef;
  /** @type {HTMLElement} */ let decadeRef;
  /** @type {HTMLElement} */ let announcerRef;
  /** @type {HTMLInputElement} */ let yearInputRef;
  /** @type {HTMLInputElement[]} */ let yearInputs = [];
  /** @type {HTMLElement[]} */ let monthLabels = [];
  /** @type {Date | undefined} */ let latestSelectedDate;
  let prevMonthHidden = false;
  let nextMonthHidden = false;
  /** @type {Date} */ let initialDate;

  // --- Config -----------------------------------------------------------

  /** @param {string} message */
  const report = (message) => config.errorHandler(new Error(message));

  /**
   * Whether the calendar runs right to left: the `rtl` option, else the
   * calendar's computed direction. Read when a key arrives or the calendar
   * is placed, since nothing reports a `dir` change.
   */
  function isRtl() {
    if (typeof config.rtl === "function") return !!config.rtl();
    return (
      resolveLayoutDirection(
        undefined,
        self.calendarContainer?.isConnected
          ? self.calendarContainer
          : self._input,
      ) === "rtl"
    );
  }

  /** @type {import("./calendar-dates.js").ParseContext} */
  const parseContext = {
    get l10n() {
      return self.l10n;
    },
    get dateFormat() {
      return config.dateFormat;
    },
    get parseDate() {
      return config.parseDate;
    },
    onError: (error) => config.errorHandler(error),
  };

  /**
   * @param {unknown} value
   * @param {string} [format]
   * @param {boolean} [timeless]
   */
  self.parseDate = (value, format, timeless) =>
    parseDate(value, parseContext, format, timeless);

  /**
   * @param {Date} date
   * @param {string} format
   */
  self.formatDate = (date, format) => {
    if (config.formatDate) return config.formatDate(date, format, self.l10n);
    return formatDate(date, format, self.l10n, { getWeek: config.getWeek });
  };

  /** @param {any[]} rules */
  function parseDateRules(rules) {
    return rules
      .slice()
      .map((rule) => {
        if (
          typeof rule === "string" ||
          typeof rule === "number" ||
          rule instanceof Date
        ) {
          return self.parseDate(rule, undefined, true);
        }
        if (rule && typeof rule === "object" && rule.from && rule.to) {
          return {
            from: self.parseDate(rule.from),
            to: self.parseDate(rule.to),
            reason: rule.reason,
          };
        }
        if (typeof rule?.match === "string") {
          const match = self.parseDate(rule.match, undefined, true);
          return match && { ...rule, match };
        }
        return rule;
      })
      .filter(Boolean);
  }

  let built = false;

  /** @param {"min" | "max"} type */
  function boundSetter(type) {
    return (/** @type {unknown} */ date) => {
      config[`_${type}Date`] = self.parseDate(date, config.dateFormat);
      if (built) {
        const [, end] = rangeEnds();
        self.selectedDates = self.selectedDates.filter(
          (/** @type {Date} */ d) => isSelectable(d),
        );
        endOnly = !!end && self.selectedDates[0] === end;
        updateValue();
      }
      if (daysRef) syncYearBounds();
    };
  }

  Object.defineProperties(config, {
    enable: {
      get: () => config._enable,
      set: (dates) => {
        config._enable = dates && parseDateRules(dates);
      },
      enumerable: true,
    },
    disable: {
      get: () => config._disable,
      set: (dates) => {
        config._disable = parseDateRules(dates);
      },
      enumerable: true,
    },
    minDate: {
      get: () => config._minDate,
      set: boundSetter("min"),
      enumerable: true,
    },
    maxDate: {
      get: () => config._maxDate,
      set: boundSetter("max"),
      enumerable: true,
    },
  });
  config.disable = [];

  /** The locale's strings, with `firstDayOfWeek` overriding its own. */
  function resolveL10n() {
    const l10n = getCalendarLocale(config.locale);
    const first = config.firstDayOfWeek;
    return Number.isInteger(first) && first >= 0 && first <= 6
      ? { ...l10n, firstDayOfWeek: first }
      : l10n;
  }

  /** @param {Record<string, any>} options */
  function applyConfig(options) {
    // The locale must be in place before date rules and bounds are parsed.
    if (options.locale !== undefined) config.locale = options.locale;
    if (options.firstDayOfWeek !== undefined) {
      config.firstDayOfWeek = options.firstDayOfWeek;
    }
    self.l10n = resolveL10n();
    // Rules and bounds are parsed with `dateFormat`, so they go last.
    const parsedLast = ["minDate", "maxDate", "enable", "disable"];
    for (const [key, value] of Object.entries(options)) {
      if (!parsedLast.includes(key)) config[key] = value;
    }
    for (const key of parsedLast) {
      if (options[key] !== undefined) config[key] = options[key];
    }
  }

  applyConfig(userConfig);
  if (config.now !== undefined) {
    self.now = self.parseDate(config.now) ?? self.now;
  }
  for (const option of [
    "allowInput",
    "allowInvalidPreload",
    "altInput",
    "clickOpens",
    "inline",
    "shorthandCurrentMonth",
    "static",
    "weekNumbers",
  ]) {
    config[option] = config[option] === true || config[option] === "true";
  }

  const pickerMode = config.mode;
  if (pickerMode === "week" && !userConfig.getWeek) {
    // A week's value is its first day, which for a Sunday-first locale sits
    // in the previous ISO week. Number the week the row shows instead: the
    // ISO week of its middle day.
    config.getWeek = (/** @type {Date} */ date) => {
      const day = weekStartOf(date);
      day.setDate(day.getDate() + 3);
      return isoWeek(day);
    };
  }
  // The week picker selects a single date and highlights its week.
  const isQuarter = pickerMode === "quarter";
  // The month and quarter grids both show one year.
  const isYearView = pickerMode === "month" || isQuarter;
  const isGridMode = isYearView || pickerMode === "year";
  const monthsPerCell = isQuarter ? 3 : isYearView ? 1 : 12;
  const isRange = pickerMode === "range";
  const isMultiple = pickerMode === "multiple";
  config.pickerMode = pickerMode;
  if (isGridMode || pickerMode === "week") config.mode = "single";
  if (config.showMonths < 1 || isGridMode) config.showMonths = 1;
  config.showMonths = Math.floor(config.showMonths);

  // --- Inputs -----------------------------------------------------------

  /** @type {any} */ (element)._type = element.type;
  element.type = "text";
  self._input = element;
  /** The second input of a range, when the consumer renders one. */
  /** @type {HTMLInputElement | undefined} */
  const secondInput = isRange ? config.secondInput : undefined;

  if (config.altInput) {
    const alt = createElement(element.nodeName, element.className);
    alt.placeholder = element.placeholder;
    alt.disabled = element.disabled;
    alt.required = element.required;
    alt.tabIndex = element.tabIndex;
    alt.type = "text";
    element.setAttribute("type", "hidden");
    if (!config.static && element.parentNode) {
      element.parentNode.insertBefore(alt, element.nextSibling);
    }
    self.altInput = alt;
    self._input = alt;
  }
  /** `allowInput` decides whether the fields can be typed into. */
  function syncReadonly() {
    for (const input of [self._input, secondInput]) {
      if (!input) continue;
      if (config.allowInput) input.removeAttribute("readonly");
      else input.setAttribute("readonly", "readonly");
    }
  }
  if (!config.allowInput || secondInput) syncReadonly();
  if (secondInput) {
    secondInput.setAttribute("data-fp-omit", "");
    config.ignoredFocusElements.push(secondInput);
  }
  self._positionElement = config.positionElement || self._input;

  // --- Dates ------------------------------------------------------------

  /**
   * @param {unknown} input
   * @param {string} [format]
   */
  function setSelectedDate(input, format) {
    /** @type {any[]} */
    let dates = [];
    if (Array.isArray(input)) {
      dates = input.map((d) => self.parseDate(d, format));
    } else if (input instanceof Date || typeof input === "number") {
      dates = [self.parseDate(input, format)];
    } else if (typeof input === "string") {
      if (isRange) {
        dates = input
          .split(self.l10n.rangeSeparator)
          .map((d) => self.parseDate(d, format));
      } else if (isMultiple) {
        dates = input
          .split(config.conjunction)
          .map((d) => self.parseDate(d, format));
      } else {
        dates = [self.parseDate(input, format)];
      }
    } else {
      report(`Invalid date supplied: ${JSON.stringify(input)}`);
    }
    self.selectedDates = config.allowInvalidPreload
      ? dates
      : dates.filter((d) => d instanceof Date && isSelectable(d, false));
    endOnly =
      isRange &&
      self.selectedDates.length === 1 &&
      self.selectedDates[0] === dates[1];
    if (isRange) {
      self.selectedDates.sort(byTime);
    }
  }

  const placeholderIsValue =
    element.placeholder && element.value === element.placeholder;
  const hasDefaultDate = !!config.defaultDate || config.defaultDate === 0;
  if (hasDefaultDate) {
    setSelectedDate(config.defaultDate, config.dateFormat);
  } else if (element.value && !placeholderIsValue) {
    setSelectedDate(element.value, config.dateFormat);
  }
  if (secondInput?.value) {
    const second = self.parseDate(secondInput.value);
    if (second) {
      endOnly = self.selectedDates.length === 0;
      self.selectedDates.push(second);
    }
  }

  const { minDate, maxDate } = config;
  initialDate =
    self.selectedDates[0] ??
    (minDate && minDate.getTime() > self.now.getTime()
      ? minDate
      : maxDate && maxDate.getTime() < self.now.getTime()
        ? maxDate
        : self.now);
  self.currentYear = initialDate.getFullYear();
  self.currentMonth = initialDate.getMonth();
  if (self.selectedDates.length > 0) {
    latestSelectedDate = self.selectedDates[0];
  }

  /** @param {Date} date @param {boolean} [timeless] */
  function isEnabled(date, timeless = true) {
    const { _minDate: min, _maxDate: max } = config;
    // The common case, every day of every grid, needs no parsing at all.
    if (!min && !max && !config._enable && config._disable.length === 0) {
      return true;
    }
    const target = self.parseDate(date, undefined, timeless);
    if (target && isOutside(target)) return false;
    if (!config._enable && config._disable.length === 0) return true;
    if (target === undefined) return false;
    const allow = !!config._enable;
    return (config._enable ?? config._disable).some((/** @type {any} */ rule) =>
      matchRule(rule, target),
    )
      ? allow
      : !allow;
  }
  self.isEnabled = isEnabled;

  /**
   * Whether a date that is typed or set can be selected. In a week, any day
   * stands for it.
   *
   * @param {Date} date
   * @param {boolean} [timeless]
   */
  function isSelectable(date, timeless) {
    if (isEnabled(date, timeless)) return true;
    if (pickerMode !== "week") return false;
    const start = weekStartOf(date);
    return [0, 1, 2, 3, 4, 5, 6].some((day) =>
      isEnabled(
        new Date(start.getFullYear(), start.getMonth(), start.getDate() + day),
      ),
    );
  }

  /**
   * Whether `date` is before `minDate` or after `maxDate`. A month, quarter
   * or year that holds the limit is inside.
   *
   * @param {Date} date
   */
  function isOutside(date) {
    const { _minDate: min, _maxDate: max } = config;
    return (
      (!!min && compareCells(date, min) < 0) ||
      (!!max && compareCells(date, max) > 0)
    );
  }

  /** The month, quarter or year of `date`, counted in cells of the grid. */
  /** @param {Date} date */
  function cellIndex(date) {
    return Math.floor(
      (date.getFullYear() * 12 + date.getMonth()) / monthsPerCell,
    );
  }

  /** @param {Date} a @param {Date} b */
  function compareCells(a, b) {
    return isGridMode ? cellIndex(a) - cellIndex(b) : compareDays(a, b);
  }

  /**
   * @param {any} rule
   * @param {Date} date
   * @returns {boolean}
   */
  function matchRule(rule, date) {
    if (typeof rule === "function") return !!rule(date);
    if (rule?.match) return matchRule(rule.match, date);
    const time = date.getTime();
    if (rule instanceof Date) return rule.getTime() === time;
    return (
      !!rule?.from &&
      !!rule.to &&
      time >= rule.from.getTime() &&
      time <= rule.to.getTime()
    );
  }

  /**
   * Why `date` can't be picked, and the days that share the reason.
   * `undefined` for a day no rule gives a reason for.
   *
   * @param {Date} date
   * @returns {undefined | { reason: string; from?: Date; to?: Date }}
   */
  function closedBy(date) {
    if (config._enable || isOutside(date)) return undefined;
    return config._disable.find(
      (/** @type {any} */ rule) => rule.reason && matchRule(rule, date),
    );
  }
  self.closedBy = closedBy;

  /**
   * @param {Date} date
   * @returns {undefined | { text: string; kind?: "warning" }}
   */
  function noteOf(date) {
    return isGridMode ? undefined : toNote(config.dayNote?.(date));
  }
  self.noteOf = noteOf;

  /**
   * Why the first of typed dates that can't be picked is closed.
   * @param {Date[] | undefined} dates
   * @returns {UnreadText["closed"]}
   */
  function whyClosed(dates) {
    if (config.allowInvalidPreload) return undefined;
    const closed = dates?.find((date) => !isSelectable(date));
    if (!closed) return undefined;
    const day = new Date(closed);
    day.setHours(0, 0, 0, 0);
    return isOutside(day)
      ? { min: config._minDate, max: config._maxDate }
      : { reason: closedBy(day)?.reason, next: nextFree(day) };
  }

  /**
   * The next day, or start of a week, month, quarter or year, that can be
   * picked.
   *
   * @param {Date} date
   */
  function nextFree(date) {
    if (!isGridMode) {
      if (pickerMode !== "week") return findDay(date, 1, isOpenDay);
      const start = weekStartOf(date);
      const next = findDay(start, 7, isOpenDay);
      return next && weekStartOf(next);
    }
    const first = Math.floor(date.getMonth() / monthsPerCell);
    for (let i = 1; i <= 12; i++) {
      const next = new Date(date.getFullYear(), (first + i) * monthsPerCell);
      if (isEnabled(next)) return next;
    }
    return undefined;
  }

  /**
   * Whether `date` can be picked or focused. `isDayBlocked` is for limits
   * that only apply to picking from the grid, such as the length of a range:
   * a typed or programmatic value is not checked against it, so it cannot be
   * a disable rule.
   *
   * @param {Date} date
   */
  function isOpenDay(date) {
    return isEnabled(date) && !config.isDayBlocked?.(date, self);
  }

  /**
   * Whether the arrow keys stop at `date`: also at a closed day that can say
   * why it is closed.
   *
   * @param {Date} date
   */
  function isReachableDay(date) {
    return isOpenDay(date) || !!closedBy(date);
  }

  /** @param {Date} date */
  function selectedIndex(date) {
    return self.selectedDates.findIndex(
      (/** @type {unknown} */ d) =>
        d instanceof Date && compareDays(d, date) === 0,
    );
  }

  // --- Value ------------------------------------------------------------

  /** @param {string} [format] */
  function dateString(format) {
    const fmt =
      format || (config.altInput ? config.altFormat : config.dateFormat);
    return self.selectedDates
      .map((/** @type {Date} */ date) => self.formatDate(date, fmt))
      .filter(
        (
          /** @type {string} */ text,
          /** @type {number} */ i,
          /** @type {string[]} */ all,
        ) => !isRange || all.indexOf(text) === i,
      )
      .join(isRange ? self.l10n.rangeSeparator : config.conjunction);
  }

  function updateValue() {
    if (secondInput) {
      // A range reflects each end into its own input.
      const format = config.altInput ? config.altFormat : config.dateFormat;
      const [from, to] = rangeEnds().map((/** @type {Date | undefined} */ d) =>
        d ? self.formatDate(d, format) : "",
      );
      if (!unread.has(self._input)) self._input.value = from;
      if (!unread.has(secondInput)) secondInput.value = to;
      if (self.altInput) self.input.value = dateString(config.dateFormat);
    } else if (unread.has(self._input)) {
      if (self.altInput) self.input.value = self.unreadValue(self._input);
    } else {
      self.input.value = dateString(config.dateFormat);
      if (self.altInput) self.altInput.value = dateString(config.altFormat);
    }
  }

  /**
   * Calls the `on<Event>` option, if any, with the instance.
   *
   * @param {import("./calendar.js").CalendarHookName} event
   * @param {import("./calendar.js").CalendarCloseReason} [reason]
   */
  function triggerEvent(event, reason) {
    if (self.config === undefined) return;
    config[event]?.(self, reason);
    if (event === "onChange") {
      for (const type of ["change", "input"]) {
        self.input.dispatchEvent(
          markCalendarEvent(
            new Event(type, { bubbles: true, cancelable: true }),
          ),
        );
      }
    }
  }

  // --- DOM --------------------------------------------------------------

  /** @param {number} index */
  function monthLabel(index) {
    return self.l10n.months[
      config.shorthandCurrentMonth ? "shorthand" : "longhand"
    ][index];
  }

  function buildMonthNav() {
    const nav = createElement("div", "bx--date-picker__month-nav");
    monthNavRef = nav;
    // Out of the tab order, like the year input: Tab leaves the field and
    // PageUp/PageDown change the month from the grid. Screen readers still
    // find them as labelled buttons.
    prevMonthNavRef = createElement(
      "button",
      "bx--date-picker__nav-button bx--date-picker__nav-button--previous",
    );
    prevMonthNavRef.innerHTML = config.prevArrow;
    nextMonthNavRef = createElement(
      "button",
      "bx--date-picker__nav-button bx--date-picker__nav-button--next",
    );
    nextMonthNavRef.innerHTML = config.nextArrow;
    for (const button of [prevMonthNavRef, nextMonthNavRef]) {
      button.type = "button";
      button.tabIndex = -1;
    }
    labelNavButtons();
    buildMonths();
    return nav;
  }

  function labelNavButtons() {
    if (!prevMonthNavRef) return;
    const unit =
      pickerMode === "year" ? "decade" : isYearView ? "year" : "month";
    setNavLabels(
      config.prevLabel ?? `Previous ${unit}`,
      config.nextLabel ?? `Next ${unit}`,
    );
  }

  function buildMonths() {
    monthNavRef.replaceChildren(prevMonthNavRef);
    yearInputs = [];
    monthLabels = [];
    for (let i = 0; i < config.showMonths; i++) {
      const month = createElement("div", "bx--date-picker__month");
      const current = createElement("div", "bx--date-picker__heading");
      if (monthSelect) {
        month.appendChild(monthSelect.buildHeading(i));
        monthNavRef.appendChild(month);
        continue;
      }
      if (!isGridMode) {
        const label = createElement("span", "bx--date-picker__month-label");
        current.appendChild(label);
        monthLabels.push(label);
      }
      const wrapper = createElement("div", "bx--date-picker__year");
      const year = createElement("input", "bx--date-picker__year-input");
      year.type = "number";
      year.tabIndex = -1;
      year.setAttribute("aria-label", self.l10n.yearAriaLabel ?? "Year");
      wrapper.append(
        year,
        createElement(
          "span",
          "bx--date-picker__year-step bx--date-picker__year-step--up",
        ),
        createElement(
          "span",
          "bx--date-picker__year-step bx--date-picker__year-step--down",
        ),
      );
      current.appendChild(wrapper);
      month.appendChild(current);
      yearInputs.push(year);
      monthNavRef.appendChild(month);
    }
    monthNavRef.appendChild(nextMonthNavRef);
    yearInputRef = yearInputs[0];
    syncYearBounds();
    updateNavigation();
  }

  function syncYearBounds() {
    const { _minDate: min, _maxDate: max } = config;
    for (const year of yearInputs ?? []) {
      if (min) year.min = String(min.getFullYear());
      else year.removeAttribute("min");
      if (max) year.max = String(max.getFullYear());
      else year.removeAttribute("max");
      year.disabled = !!min && !!max && min.getFullYear() === max.getFullYear();
    }
  }

  /** @param {string} prev @param {string} next */
  function setNavLabels(prev, next) {
    prevMonthNavRef.setAttribute("aria-label", prev);
    nextMonthNavRef.setAttribute("aria-label", next);
  }

  /** @param {boolean} hidePrev @param {boolean} hideNext */
  function setNavOff(hidePrev, hideNext) {
    for (const [button, hidden] of /** @type {const} */ ([
      [prevMonthNavRef, hidePrev],
      [nextMonthNavRef, hideNext],
    ])) {
      toggleClass(button, "bx--date-picker__nav-button--disabled", hidden);
      if (hidden) button.setAttribute("aria-disabled", "true");
      else button.removeAttribute("aria-disabled");
    }
  }

  function updateNavigation() {
    if (!monthNavRef) return;
    yearInputs.forEach(
      (/** @type {HTMLInputElement} */ year, /** @type {number} */ i) => {
        const date = new Date(self.currentYear, self.currentMonth + i, 1);
        if (monthLabels[i]) {
          monthLabels[i].textContent =
            config.showMonths > 1
              ? `${monthLabel(date.getMonth())} `
              : monthLabel(date.getMonth());
        }
        year.value = String(date.getFullYear());
        const label = monthLabels[i];
        const wrapper = /** @type {any} */ (year.parentNode);
        // Some locales put the year first, after which some write a word
        // the year input can't hold ("2000年1月").
        const suffix = yearSuffix(config.locale);
        let suffixElement = wrapper?.nextElementSibling?.classList.contains(
          "bx--date-picker__year-suffix",
        )
          ? wrapper.nextElementSibling
          : null;
        if (suffix && !suffixElement) {
          suffixElement = createElement("span", "bx--date-picker__year-suffix");
          suffixElement.setAttribute("aria-hidden", "true");
          wrapper?.after(suffixElement);
        } else if (!suffix && suffixElement) {
          suffixElement.remove();
          suffixElement = null;
        }
        if (suffixElement) suffixElement.textContent = suffix;
        wrapper?.classList.toggle("bx--date-picker__year--suffixed", !!suffix);
        if (label && wrapper) {
          const yearEnd = suffixElement ?? wrapper;
          if (isMonthFirst(config.locale)) {
            if (label.nextSibling !== wrapper) wrapper.before(label);
          } else if (yearEnd.nextSibling !== label) {
            yearEnd.after(label);
          }
        }
      },
    );
    const { _minDate: min, _maxDate: max } = config;
    let hidePrev = false;
    let hideNext = false;
    if (pickerMode === "year") {
      const start = decadeStart() - 1;
      hidePrev = !!min && start <= min.getFullYear();
      hideNext = !!max && start + 11 >= max.getFullYear();
    } else if (isYearView) {
      hidePrev = !!min && self.currentYear <= min.getFullYear();
      hideNext = !!max && self.currentYear >= max.getFullYear();
    } else {
      hidePrev =
        !!min &&
        (self.currentYear === min.getFullYear()
          ? self.currentMonth <= min.getMonth()
          : self.currentYear < min.getFullYear());
      hideNext =
        !!max &&
        (self.currentYear === max.getFullYear()
          ? self.currentMonth + 1 > max.getMonth()
          : self.currentYear > max.getFullYear());
    }
    prevMonthHidden = hidePrev;
    nextMonthHidden = hideNext;
    if (monthSelect?.choosing) {
      monthSelect.render();
    } else {
      if (monthSelect) labelNavButtons();
      monthSelect?.render();
      setNavOff(hidePrev, hideNext);
      announceView();
    }
    config.onNavigate?.(new Date(self.currentYear, self.currentMonth, 1));
  }

  /** Puts the shown month(s), year, or decade into the live region. */
  function announceView() {
    if (!announcerRef) return;
    let text;
    if (pickerMode === "year") {
      const start = decadeStart() - 1;
      text = `${start} - ${start + 11}`;
    } else if (isYearView) {
      text = String(self.currentYear);
    } else {
      const monthFirst = isMonthFirst(config.locale);
      const suffix = yearSuffix(config.locale);
      text = Array.from({ length: config.showMonths }, (_, i) => {
        const date = new Date(self.currentYear, self.currentMonth + i, 1);
        const month = self.l10n.months.longhand[date.getMonth()];
        const year = date.getFullYear();
        return monthFirst ? `${month} ${year}` : `${year}${suffix} ${month}`;
      }).join(" – ");
    }
    announce(text);
  }

  /** @param {string} text */
  function announce(text) {
    if (announcerRef && announcerRef.textContent !== text) {
      announcerRef.textContent = text;
    }
  }

  /** @type {import("./calendar-month-select.js").MonthSelect | undefined} */
  let monthSelect;
  function buildMonthSelect() {
    if (!config.monthSelect || isGridMode) return;
    monthSelect = createMonthSelect({
      container: self.calendarContainer,
      now: () => self.now,
      bounds: () => ({ min: config._minDate, max: config._maxDate }),
      shownMonth: () => self.currentYear * 12 + self.currentMonth,
      monthNames: () => self.l10n.months.shorthand,
      monthTitle: (date) =>
        config.shorthandCurrentMonth
          ? isMonthFirst(config.locale)
            ? `${monthLabel(date.getMonth())} ${date.getFullYear()}`
            : `${date.getFullYear()}${yearSuffix(config.locale)} ${monthLabel(date.getMonth())}`
          : formatMonthYear(date, config.locale, self.l10n.months.longhand),
      isRtl,
      setArrows: ({ previous, next }) => {
        setNavOff(!previous, !next);
        setNavLabels(previous ?? "", next ?? "");
      },
      announce,
      redraw,
      showMonth: (month) => jumpToDate(monthDate(month), true),
      focusMonth: (month) => {
        const cell = [
          .../** @type {NodeListOf<Cell>} */ (
            daysRef.querySelectorAll(".bx--date-picker__day[tabindex]")
          ),
        ].find(
          ({ dateObj }) =>
            dateObj.getFullYear() * 12 + dateObj.getMonth() === month,
        );
        cell?.focus();
        return !!cell;
      },
    });
  }

  function buildWeekdays() {
    weekdaysRef ??= createElement("div", "bx--date-picker__weekdays");
    // Each day's label already names its weekday.
    weekdaysRef.setAttribute("aria-hidden", "true");
    const { shorthand } = self.l10n.weekdays;
    const first = self.l10n.firstDayOfWeek;
    const labels = [...shorthand.slice(first), ...shorthand.slice(0, first)];
    weekdaysRef.replaceChildren();
    for (let m = 0; m < config.showMonths; m++) {
      const group = createElement("div", "bx--date-picker__weekday-row");
      for (const label of labels) {
        group.appendChild(
          createElement("span", "bx--date-picker__weekday", label),
        );
      }
      weekdaysRef.appendChild(group);
    }
    return weekdaysRef;
  }

  /**
   * A day cell. Days of the neighbouring months are `outside`; with two or
   * more months on show they are also `hidden`, since the next grid shows
   * them.
   *
   * @param {Date} date
   * @param {number} index
   * @param {import("./day-state.js").DayStateContext} context
   * @param {{ outside?: "previous" | "next"; hidden?: boolean; base?: string }} [kind]
   */
  function createDay(
    date,
    index,
    context,
    { outside, hidden, base = "bx--date-picker__day" } = {},
  ) {
    const day = createElement("span", base, String(date.getDate()));
    day.setAttribute(
      "role",
      base === "bx--date-picker__day" ? "gridcell" : "option",
    );
    if (outside) day.classList.add("bx--date-picker__day--outside-month");
    if (hidden) day.classList.add("bx--date-picker__day--hidden");
    day.dateObj = date;
    day.$i = index;
    day.$outside = outside;
    const label = self.formatDate(date, config.ariaDateFormat);
    const description = config.dayDescription?.(date);
    const reason = closedBy(date)?.reason;
    const note = noteOf(date);
    day.setAttribute(
      "aria-label",
      `${label}${description ? `, ${description}` : ""}${reason ? `. ${reason}` : ""}${note ? `. ${note.text}` : ""}`,
    );
    if (note) {
      day.classList.add("bx--date-picker__day--note");
      toggleClass(
        day,
        "bx--date-picker__day--note-warning",
        note.kind === "warning",
      );
    } else if (description) {
      day.classList.add("bx--date-picker__day--described");
    }
    const extraClass = config.dayClass?.(date);
    if (extraClass)
      day.classList.add(...extraClass.split(WHITESPACE).filter(Boolean));
    const state = applyDayState(day, context, true);
    if (reason) day.tabIndex = -1;
    if (!hidden && state.today) {
      self.todayDateElem = day;
      day.classList.add("bx--date-picker__day--today");
      day.setAttribute("aria-current", "date");
    }
    if (
      weekNumbersRef &&
      config.showMonths === 1 &&
      outside !== "previous" &&
      index % 7 === 6
    ) {
      weekNumbersRef.appendChild(
        createElement(
          "span",
          "bx--date-picker__week-number",
          String(config.getWeek(date)),
        ),
      );
    }
    return day;
  }

  /**
   * Sets an attribute only when its value changes, so an unchanged cell
   * costs no DOM write.
   *
   * @param {Element} element
   * @param {string} name
   * @param {string | null} value
   */
  function setAttributeIfChanged(element, name, value) {
    if (element.getAttribute(name) === value) return;
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
  }

  /**
   * Sets a state class on a day. A fresh cell has no state classes yet, so
   * it only needs the ones that are on.
   *
   * @param {Element} day
   * @param {string} name
   * @param {boolean} on
   * @param {boolean} fresh
   */
  function setDayClass(day, name, on, fresh) {
    if (!fresh) toggleClass(day, name, on);
    else if (on) day.classList.add(name);
  }

  /** @param {Date} date */
  const isEnabledDay = (date) => isEnabled(date, true);
  /** @param {Date} date */
  const isBlockedDay = (date) => !!config.isDayBlocked?.(date, self);

  /**
   * What `dayState` reads, built once for each pass over the cells.
   * @returns {import("./day-state.js").DayStateContext}
   */
  function dayContext() {
    return {
      selected: self.selectedDates,
      range: isRange,
      today: self.now,
      isEnabled: isEnabledDay,
      isBlocked: isBlockedDay,
    };
  }

  /** The states a pick can change; `today` never does. */
  const SELECTION_STATES = /** @type {const} */ ([
    "selected",
    "rangeStart",
    "rangeEnd",
    "inRange",
    "disabled",
  ]);

  /**
   * Draws a day's state from `dayState`. A pick updates the cells already
   * built rather than rebuilding them.
   *
   * @param {any} day
   * @param {import("./day-state.js").DayStateContext} context
   * @param {boolean} [fresh] Whether the cell was just created.
   */
  function applyDayState(day, context, fresh = false) {
    const state = dayState(day.dateObj, context, day.$outside);
    if (state.selected) self.selectedDateElem = day;
    for (const key of SELECTION_STATES) {
      setDayClass(day, DAY_STATE_CLASSES[key], state[key], fresh);
    }
    // axe only exempts inactive text from the contrast check when it is
    // marked `aria-disabled`, not by a CSS class.
    if (fresh) {
      if (!state.disabled || state.blocked) day.tabIndex = -1;
      if (state.selected) day.setAttribute("aria-selected", "true");
      if (state.disabled) day.setAttribute("aria-disabled", "true");
      return state;
    }
    setAttributeIfChanged(day, "aria-selected", state.selected ? "true" : null);
    setAttributeIfChanged(day, "aria-disabled", state.disabled ? "true" : null);
    // Left by a range preview or a week highlight; both are redrawn after.
    toggleClass(day, "bx--date-picker__day--blocked", false);
    toggleClass(day, "bx--date-picker__day--week", false);
    return state;
  }

  function dayCells() {
    return /** @type {Cell[]} */ ([
      ...daysRef.querySelectorAll(".bx--date-picker__day"),
    ]);
  }

  /** Updates the built days for a new selection, in place. */
  function refreshDays() {
    self.selectedDateElem = undefined;
    const context = dayContext();
    for (const day of dayCells()) applyDayState(day, context);
    if (pickerMode === "week") highlightWeek();
    if (isRange && self.selectedDates.length === 1) previewRange();
  }

  /**
   * @param {number} year
   * @param {number} month
   */
  function buildMonthDays(year, month) {
    const offset =
      (new Date(year, month, 1).getDay() - self.l10n.firstDayOfWeek + 7) % 7;
    const prevDays = daysInMonth(year, month - 1);
    const days = daysInMonth(year, month);
    const hidden = config.showMonths > 1;
    const context = dayContext();
    const fragment = document.createDocumentFragment();
    let index = 0;
    for (let n = prevDays + 1 - offset; n <= prevDays; n++, index++) {
      fragment.appendChild(
        createDay(new Date(year, month - 1, n), index, context, {
          outside: "previous",
          hidden,
        }),
      );
    }
    for (let n = 1; n <= days; n++, index++) {
      fragment.appendChild(createDay(new Date(year, month, n), index, context));
    }
    for (
      let n = days + 1;
      n <= 42 - offset && (config.showMonths === 1 || index % 7 !== 0);
      n++, index++
    ) {
      fragment.appendChild(
        createDay(new Date(year, month + 1, n % days), index, context, {
          outside: "next",
          hidden,
        }),
      );
    }
    const container = createElement("div", "bx--date-picker__month-days");
    container.setAttribute("role", "grid");
    container.setAttribute(
      "aria-label",
      `${self.l10n.months.longhand[month]} ${year}`,
    );
    if (isMultiple || isRange) {
      container.setAttribute("aria-multiselectable", "true");
    }
    const cells = [...fragment.childNodes];
    for (let i = 0; i < cells.length; i += 7) {
      const row = createElement("div", "bx--date-picker__week");
      row.setAttribute("role", "row");
      row.append(...cells.slice(i, i + 7));
      container.appendChild(row);
    }
    return container;
  }

  function buildDays() {
    if (!daysRef) return;
    daysRef.replaceChildren();
    weekNumbersRef?.replaceChildren();
    self.selectedDateElem = undefined;
    self.todayDateElem = undefined;
    if (isGridMode) return buildGrid();
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < config.showMonths; i++) {
      const date = new Date(self.currentYear, self.currentMonth + i, 1);
      fragment.appendChild(buildMonthDays(date.getFullYear(), date.getMonth()));
    }
    daysRef.appendChild(fragment);
    monthDaysRef = /** @type {HTMLElement} */ (daysRef.firstChild);
    if (pickerMode === "week") highlightWeek();
    if (isRange && self.selectedDates.length === 1) previewRange();
  }

  // --- Month and year grids ---------------------------------------------

  /** @param {number} [year] */
  function decadeStart(year = self.currentYear) {
    return year - (year % 10);
  }

  function buildGrid() {
    const isYear = pickerMode === "year";
    const container = createElement(
      "div",
      isQuarter
        ? "bx--date-picker__grid bx--date-picker__grid--quarters"
        : "bx--date-picker__grid",
    );
    container.tabIndex = -1;
    container.setAttribute("role", "listbox");
    container.setAttribute(
      "aria-label",
      isYear ? "Years" : isQuarter ? "Quarters" : "Months",
    );
    const start = decadeStart() - 1;
    const now = self.now;
    /** @param {Date} date */
    const quarterOf = (date) => Math.floor(date.getMonth() / 3);
    const context = dayContext();
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < (isQuarter ? 4 : 12); i++) {
      const date = isYear
        ? new Date(start + i, 0, 1)
        : new Date(self.currentYear, isQuarter ? i * 3 : i);
      const cell = createDay(date, i, context, {
        base: "bx--date-picker__grid-cell",
      });
      cell.classList.remove(
        "bx--date-picker__day--disabled",
        "bx--date-picker__day--selected",
        "bx--date-picker__day--today",
      );
      // A month or year is disabled only when it is out of bounds (below),
      // not because its first day is.
      cell.removeAttribute("aria-current");
      cell.removeAttribute("aria-disabled");
      cell.removeAttribute("aria-selected");
      cell.tabIndex = -1;
      const year = date.getFullYear();
      if (isOutside(date)) {
        cell.classList.add("bx--date-picker__grid-cell--disabled");
        cell.setAttribute("aria-disabled", "true");
      }
      const target = self.selectedDates[0];
      if (
        target &&
        target.getFullYear() === year &&
        (isYear ||
          (isQuarter ? quarterOf(target) === i : target.getMonth() === i))
      ) {
        cell.classList.add("bx--date-picker__grid-cell--selected");
        cell.setAttribute("aria-selected", "true");
        self.selectedDateElem = cell;
      }
      if (
        year === now.getFullYear() &&
        (isYear ||
          (isQuarter
            ? quarterOf(now) === i
            : date.getMonth() === now.getMonth()))
      ) {
        cell.classList.add("bx--date-picker__grid-cell--today");
        cell.setAttribute("aria-current", "date");
        self.todayDateElem = cell;
      }
      if (isYear) {
        cell.textContent = String(year);
        cell.setAttribute("data-year", String(year));
      } else if (isQuarter) {
        cell.textContent = `Q${i + 1}`;
        cell.setAttribute("aria-label", `Q${i + 1} ${year}`);
      } else {
        cell.textContent = self.l10n.months.shorthand[i];
      }
      fragment.appendChild(cell);
    }
    container.appendChild(fragment);
    daysRef.appendChild(container);
    monthDaysRef = container;
    if (isYear) {
      decadeRef.textContent = `${start} - ${start + 11}`;
    }
  }

  // --- Week picker ------------------------------------------------------

  /** First day of the week containing `date`. */
  /** @param {Date} date */
  function weekStartOf(date) {
    const offset = (date.getDay() - self.l10n.firstDayOfWeek + 7) % 7;
    return new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() - offset,
    );
  }

  function highlightWeek() {
    const [selected] = self.selectedDates;
    if (!selected) return;
    const start = weekStartOf(selected).getTime();
    const end = start + 7 * DAY_MS;
    for (const day of dayCells()) {
      const time = day.dateObj.getTime();
      // Compare by day so a daylight-saving hour cannot drop an edge day.
      if (time >= start - DAY_MS / 2 && time < end - DAY_MS / 2) {
        day.classList.add(
          "bx--date-picker__day--week",
          "bx--date-picker__day--selected",
        );
      }
    }
  }

  /** @param {Event} event */
  function hoverWeek(event) {
    const day = eventTarget(event).closest?.(".bx--date-picker__day");
    if (!day?.dateObj) return;
    const start = weekStartOf(day.dateObj).getTime();
    for (const cell of dayCells()) {
      const time = cell.dateObj.getTime();
      toggleClass(
        cell,
        "bx--date-picker__day--in-range",
        time >= start - DAY_MS / 2 && time < start + 7 * DAY_MS - DAY_MS / 2,
      );
    }
  }

  function clearHoverRange() {
    for (const day of daysRef?.querySelectorAll(
      ".bx--date-picker__day--in-range",
    ) ?? []) {
      day.classList.remove("bx--date-picker__day--in-range");
    }
  }

  /** @param {MouseEvent} event */
  function previewExtension(event) {
    if (!event.shiftKey || !multipleAnchor) {
      clearHoverRange();
      return;
    }
    const day = eventTarget(event).closest?.(".bx--date-picker__day");
    if (!day?.dateObj) return;
    const [from, to] = orderedTimes(multipleAnchor, day.dateObj);
    for (const cell of dayCells()) {
      const time = cell.dateObj.getTime();
      toggleClass(cell, IN_RANGE, time >= from && time <= to);
    }
  }

  // --- Range preview ----------------------------------------------------

  /** @param {HTMLElement} [hovered] */
  function previewRange(hovered) {
    if (
      self.selectedDates.length !== 1 ||
      (hovered &&
        (!hovered.classList.contains("bx--date-picker__day") ||
          hovered.classList.contains("bx--date-picker__day--disabled")))
    ) {
      return;
    }
    const anchor = self.selectedDates[0].getTime();
    const hover = hovered
      ? /** @type {import("./calendar.js").DayElement} */ (
          hovered
        ).dateObj.getTime()
      : firstDay(monthDaysRef).dateObj.getTime();
    const from = Math.min(hover, anchor);
    const to = Math.max(hover, anchor);
    let containsDisabled = false;
    let minAllowed = 0;
    let maxAllowed = 0;
    for (let t = from; t < to; t += DAY_MS) {
      if (!isEnabled(new Date(t), true)) {
        containsDisabled ||= t > from && t < to;
        if (t < anchor && (!minAllowed || t > minAllowed)) minAllowed = t;
        else if (t > anchor && (!maxAllowed || t < maxAllowed)) maxAllowed = t;
      }
    }
    const cells = /** @type {NodeListOf<Cell>} */ (
      daysRef.querySelectorAll(
        `.bx--date-picker__month-days:nth-child(-n+${config.showMonths}) .bx--date-picker__day`,
      )
    );
    for (const cell of cells) {
      const time = cell.dateObj.getTime();
      const blocked =
        (minAllowed > 0 && time < minAllowed) ||
        (maxAllowed > 0 && time > maxAllowed);
      if (blocked) {
        cell.classList.add("bx--date-picker__day--blocked");
        cell.classList.remove(RANGE_START, IN_RANGE, RANGE_END);
        continue;
      }
      if (containsDisabled) continue;
      cell.classList.remove(
        RANGE_START,
        IN_RANGE,
        RANGE_END,
        "bx--date-picker__day--blocked",
      );
      if (hovered) {
        hovered.classList.add(hover <= anchor ? RANGE_START : RANGE_END);
        if (anchor < hover && time === anchor) cell.classList.add(RANGE_START);
        else if (anchor > hover && time === anchor)
          cell.classList.add(RANGE_END);
        if (
          time >= minAllowed &&
          (maxAllowed === 0 || time <= maxAllowed) &&
          time > Math.min(anchor, hover) &&
          time < Math.max(anchor, hover)
        ) {
          cell.classList.add(IN_RANGE);
        }
      }
    }
  }

  // --- Build ------------------------------------------------------------

  /**
   * Whether the header and grid exist yet. With `lazy`, a popup calendar
   * builds them on first open, so closed pickers cost one empty element
   * each. Inline calendars still build them up front.
   */
  let filled = false;

  function fillContents() {
    if (filled) return;
    filled = true;
    const container = self.calendarContainer;
    const fragment = document.createDocumentFragment();
    buildMonthSelect();
    fragment.appendChild(buildMonthNav());
    if (monthSelect) fragment.appendChild(monthSelect.grid);
    const bodyRef = createElement("div", "bx--date-picker__body");
    if (config.weekNumbers) {
      const wrapper = createElement("div", "bx--date-picker__week-numbers");
      wrapper.appendChild(
        createElement(
          "span",
          "bx--date-picker__weekday",
          self.l10n.weekAbbreviation ?? "Wk",
        ),
      );
      weekNumbersRef = createElement(
        "div",
        "bx--date-picker__week-number-list",
      );
      wrapper.appendChild(weekNumbersRef);
      bodyRef.appendChild(wrapper);
    }
    const mainRef = createElement("div", "bx--date-picker__main");
    if (pickerMode === "year") {
      // The decade label stands in for the month and year inputs.
      decadeRef = createElement("span", "bx--date-picker__decade");
      /** @type {HTMLElement} */ (
        monthNavRef.querySelector(".bx--date-picker__heading")
      ).replaceChildren(decadeRef);
      yearInputs = [];
    } else if (!isGridMode) {
      mainRef.appendChild(buildWeekdays());
    }
    daysRef = createElement("div", "bx--date-picker__days");
    daysRef.tabIndex = -1;
    mainRef.appendChild(daysRef);
    bodyRef.appendChild(mainRef);
    fragment.appendChild(bodyRef);
    container.prepend(fragment);
    // Announces the month (or year, or decade) the arrows and keys move to.
    announcerRef = createElement("span", "bx--assistive-text");
    announcerRef.setAttribute("aria-live", "polite");
    bodyRef.after(announcerRef);
    buildDays();
    updateNavigation();
    bindContentEvents();
  }

  function build() {
    const container = createElement("div", "bx--date-picker__calendar");
    self.calendarContainer = container;
    container.tabIndex = -1;
    toggleClass(
      container,
      "bx--date-picker__calendar--animate",
      config.animate === true,
    );
    toggleClass(
      container,
      "bx--date-picker__calendar--multi-month",
      config.showMonths > 1,
    );
    toggleClass(
      container,
      "bx--date-picker__calendar--week-numbers",
      config.weekNumbers,
    );
    // The month, quarter, and year grids are shorter than the day grid.
    if (isGridMode) {
      container.classList.add(
        isQuarter
          ? "bx--date-picker__calendar--quarter"
          : pickerMode === "year"
            ? "bx--date-picker__calendar--year"
            : "bx--date-picker__calendar--month",
      );
    }
    if (!config.lazy || config.inline) {
      fillContents();
    }

    const custom = config.appendTo?.nodeType !== undefined;
    if (config.inline || config.static) {
      container.classList.add(
        config.inline
          ? "bx--date-picker__calendar--inline"
          : "bx--date-picker__calendar--static",
      );
      if (config.inline) {
        if (!custom && element.parentNode) {
          element.parentNode.insertBefore(container, self._input.nextSibling);
        } else if (config.appendTo) {
          config.appendTo.appendChild(container);
        }
      }
      if (config.static) staticAnchor().appendChild(container);
    }
    if (!config.static && !config.inline) {
      (config.appendTo ?? document.body).appendChild(container);
    }
  }

  /** @type {HTMLElement | undefined} */
  let anchor;
  /**
   * The wrapper a static calendar opens from, around the field.
   * @returns {HTMLElement}
   */
  function staticAnchor() {
    if (anchor) return anchor;
    const wrapper = createElement("div", "bx--date-picker__anchor");
    element.parentNode?.insertBefore(wrapper, element);
    wrapper.appendChild(element);
    if (self.altInput) wrapper.appendChild(self.altInput);
    anchor = wrapper;
    return wrapper;
  }

  /**
   * Moves the calendar to match `static`: under the field, or out to
   * `appendTo` (else the page) and placed there, as if built that way.
   * Focus inside the calendar stays where it was.
   */
  function placeContainer() {
    const container = self.calendarContainer;
    if (!container || config.inline) return;
    const active = document.activeElement;
    const focused =
      active instanceof HTMLElement && container.contains(active)
        ? active
        : null;
    container.classList.toggle(
      "bx--date-picker__calendar--static",
      config.static,
    );
    if (config.static) {
      // A `position` callback may have set `fixed`, which hides the clip from
      // the next open.
      container.style.removeProperty("position");
      container.style.removeProperty("top");
      container.style.removeProperty("left");
      container.style.removeProperty("right");
      staticAnchor().appendChild(container);
    } else {
      (config.appendTo ?? document.body).appendChild(container);
    }
    if (self.isOpen) {
      bindOpenListeners();
      positionCalendar();
    }
    focused?.focus({ preventScroll: true });
  }

  // --- Navigation -------------------------------------------------------

  /**
   * @param {number} value
   * @param {boolean} [isOffset]
   */
  function changeMonth(value, isOffset = true) {
    const delta = isOffset ? value : value - self.currentMonth;
    if ((delta < 0 && prevMonthHidden) || (delta > 0 && nextMonthHidden)) {
      return;
    }
    self.currentMonth += delta;
    if (self.currentMonth < 0 || self.currentMonth > 11) {
      self.currentYear += self.currentMonth > 11 ? 1 : -1;
      self.currentMonth = (self.currentMonth + 12) % 12;
      triggerEvent("onYearChange");
    }
    buildDays();
    triggerEvent("onMonthChange");
    updateNavigation();
  }
  self.changeMonth = changeMonth;

  /** @param {number} newYear */
  function changeYear(newYear) {
    if (
      !newYear ||
      (config._minDate && newYear < config._minDate.getFullYear()) ||
      (config._maxDate && newYear > config._maxDate.getFullYear())
    ) {
      return;
    }
    const isNew = self.currentYear !== newYear;
    self.currentYear = newYear;
    if (config._maxDate && self.currentYear === config._maxDate.getFullYear()) {
      self.currentMonth = Math.min(
        config._maxDate.getMonth(),
        self.currentMonth,
      );
    } else if (
      config._minDate &&
      self.currentYear === config._minDate.getFullYear()
    ) {
      self.currentMonth = Math.max(
        config._minDate.getMonth(),
        self.currentMonth,
      );
    }
    if (isNew) {
      redraw();
      triggerEvent("onYearChange");
    }
  }
  self.changeYear = changeYear;

  /**
   * @param {unknown} [jumpDate]
   * @param {boolean} [notify]
   */
  function jumpToDate(jumpDate, notify) {
    const target =
      jumpDate === undefined
        ? (latestSelectedDate ??
          (config._minDate && config._minDate > self.now
            ? config._minDate
            : config._maxDate && config._maxDate < self.now
              ? config._maxDate
              : self.now))
        : self.parseDate(jumpDate);
    const oldYear = self.currentYear;
    const oldMonth = self.currentMonth;
    if (target !== undefined) {
      self.currentYear = target.getFullYear();
      self.currentMonth = target.getMonth();
    }
    if (notify && self.currentYear !== oldYear) triggerEvent("onYearChange");
    if (
      notify &&
      (self.currentYear !== oldYear || self.currentMonth !== oldMonth)
    ) {
      triggerEvent("onMonthChange");
    }
    redraw();
  }
  self.jumpToDate = jumpToDate;

  /**
   * Whether `date` falls in one of the months on show.
   *
   * @param {Date} date
   */
  function isMonthShown(date) {
    const offset =
      date.getFullYear() * 12 +
      date.getMonth() -
      (self.currentYear * 12 + self.currentMonth);
    return offset >= 0 && offset < config.showMonths;
  }

  function redraw() {
    updateNavigation();
    buildDays();
  }
  self.redraw = redraw;

  // --- Selection --------------------------------------------------------

  /**
   * The last day picked without Shift in "multiple" mode. Shift-picks
   * extend from it and leave it in place.
   * @type {Date | undefined}
   */
  let multipleAnchor;

  /** @param {Date} a @param {Date} b */
  function orderedTimes(a, b) {
    return a <= b ? [a.getTime(), b.getTime()] : [b.getTime(), a.getTime()];
  }

  /** @param {Date} date */
  function extendMultiple(date) {
    const [from, to] = orderedTimes(/** @type {Date} */ (multipleAnchor), date);
    const picked = new Set(
      self.selectedDates.map((/** @type {Date} */ d) => d.getTime()),
    );
    const cursor = new Date(from);
    while (cursor.getTime() <= to) {
      if (!picked.has(cursor.getTime()) && isOpenDay(cursor)) {
        self.selectedDates.push(new Date(cursor));
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    latestSelectedDate = new Date(date);
    return latestSelectedDate;
  }

  /** @param {Date} date */
  function selectDateValue(date) {
    const selected = new Date(date);
    latestSelectedDate = selected;
    if (isMultiple) {
      const index = selectedIndex(selected);
      if (index === -1) self.selectedDates.push(selected);
      else self.selectedDates.splice(index, 1);
    } else if (isRange) {
      if (self.selectedDates.length === 2 && secondInput) {
        // With both ends set, a click edits only the end whose input is
        // focused rather than starting a new range.
        const next = secondFocused
          ? [self.selectedDates[0], selected]
          : [selected, self.selectedDates[1]];
        if (next[0] > next[1]) {
          if (secondFocused) next[0] = next[1];
          else next[1] = next[0];
        }
        self.selectedDates = next;
      } else {
        if (self.selectedDates.length === 2) clear(false, false);
        endOnly = false;
        self.selectedDates.push(selected);
        if (compareDays(selected, self.selectedDates[0]) !== 0) {
          self.selectedDates.sort(byTime);
        }
      }
    } else if (pickerMode === "week") {
      self.selectedDates = [weekStartOf(selected)];
    } else {
      self.selectedDates = [selected];
    }
    return selected;
  }

  /** @param {Event} event */
  function selectDate(event) {
    event.preventDefault();
    event.stopPropagation();
    // Enter on an input or a month control lands here too.
    const target =
      /** @type {import("./calendar.js").DayElement | null | undefined} */ (
        eventTarget(event).closest?.(SELECTABLE_DAY)
      );
    if (!target) return;
    // Shift with a click, Enter or Space extends a "multiple" selection.
    const extend =
      isMultiple &&
      !!multipleAnchor &&
      /** @type {MouseEvent | KeyboardEvent} */ (event).shiftKey;
    const selected = extend
      ? extendMultiple(target.dateObj)
      : selectDateValue(target.dateObj);
    if (isMultiple && !extend) multipleAnchor = selected;
    halfRangePicked = isRange && self.selectedDates.length === 1;
    const changeView =
      (selected.getMonth() < self.currentMonth ||
        selected.getMonth() > self.currentMonth + config.showMonths - 1) &&
      !isRange;
    self.selectedDateElem = target;
    dropReplaced();
    if (changeView) {
      const isNewYear = self.currentYear !== selected.getFullYear();
      self.currentYear = selected.getFullYear();
      self.currentMonth = selected.getMonth();
      if (isNewYear) triggerEvent("onYearChange");
      triggerEvent("onMonthChange");
    }
    // A pick inside the months on show only changes state, so patch the
    // cells and leave the header; one that moves the view needs both.
    if (changeView) {
      updateNavigation();
      buildDays();
    } else {
      refreshDays();
    }
    updateValue();
    const closing =
      config.closeOnSelect &&
      (isRange ? self.selectedDates.length === 2 : !isMultiple);
    // A pick that closes the calendar hands focus to the input; focusing
    // the day on the way costs a style update and a focus and blur pair.
    if (closing) {
      focusAndClose();
    } else if (!changeView && !isRange && config.showMonths === 1) {
      focusDay(target);
    } else {
      self.selectedDateElem?.focus();
    }
    triggerEvent("onChange");
  }

  /**
   * A pick takes the place of the typed text it gives a date for, and of the
   * text in the field that had the focus.
   */
  function dropReplaced() {
    setUnread(self._input);
    if (secondInput && (secondFocused || rangeEnds()[1])) {
      setUnread(secondInput);
    }
  }

  /** Clicks on the month or year grids. */
  /** @param {Event} event */
  function selectGridCell(event) {
    const cell = eventTarget(event).closest?.(".bx--date-picker__grid-cell");
    if (!cell) return;
    event.preventDefault();
    event.stopPropagation();
    if (cell.classList.contains("bx--date-picker__grid-cell--disabled")) return;
    setGridDate(cell.dateObj);
    if (config.closeOnSelect) self.close();
  }

  /** @param {Date} date */
  function setGridDate(date) {
    const next =
      pickerMode === "year"
        ? new Date(date.getFullYear(), 0, 1)
        : new Date(self.currentYear, date.getMonth(), date.getDate());
    self.setDate(next, true);
    if (isYearView) buildDays();
  }

  /** @param {boolean} [notify] @param {boolean} [toInitial] */
  function clear(notify = true, toInitial = true) {
    clearUnread();
    emptySelection(toInitial);
    self.input.value = "";
    if (self.altInput) self.altInput.value = "";
    if (secondInput) secondInput.value = "";
    if (notify) triggerEvent("onChange");
  }
  self.clear = clear;

  /** @param {boolean} [toInitial] */
  function emptySelection(toInitial = true) {
    self.selectedDates = [];
    endOnly = false;
    halfRangePicked = false;
    latestSelectedDate = undefined;
    multipleAnchor = undefined;
    if (toInitial) {
      self.currentYear = initialDate.getFullYear();
      self.currentMonth = initialDate.getMonth();
    }
    redraw();
  }

  /**
   * @param {unknown} date
   * @param {boolean} [notify]
   * @param {string} [format]
   */
  function setDate(date, notify = false, format = config.dateFormat) {
    clearUnread();
    applyDate(date, notify, format);
  }
  self.setDate = setDate;

  /**
   * @param {unknown} date
   * @param {boolean} notify
   * @param {string} [format]
   */
  function applyDate(date, notify, format) {
    if ((date !== 0 && !date) || (Array.isArray(date) && date.length === 0)) {
      return clear(notify);
    }
    setSelectedDate(date, format);
    halfRangePicked = false;
    latestSelectedDate = self.selectedDates[self.selectedDates.length - 1];
    // Redraws the grid, at the selection's month.
    jumpToDate(undefined, notify);
    if (self.selectedDates.length === 0) emptySelection();
    updateValue();
    if (notify) triggerEvent("onChange");
  }

  // --- Options ----------------------------------------------------------

  function applyL10n() {
    self.l10n = resolveL10n();
    if (weekdaysRef) buildWeekdays();
  }

  /** @type {Record<string, () => void>} */
  const CALLBACKS = {
    locale: applyL10n,
    firstDayOfWeek: applyL10n,
    allowInput: syncReadonly,
    prevLabel: labelNavButtons,
    nextLabel: labelNavButtons,
    animate: () =>
      toggleClass(
        self.calendarContainer,
        "bx--date-picker__calendar--animate",
        config.animate,
      ),
    // A replaced array would drop the range's second input, which would then
    // close the calendar when it took focus.
    ignoredFocusElements: () => {
      config.ignoredFocusElements = [...(config.ignoredFocusElements ?? [])];
      if (secondInput && !config.ignoredFocusElements.includes(secondInput)) {
        config.ignoredFocusElements.push(secondInput);
      }
    },
    showMonths: () => {
      toggleClass(
        self.calendarContainer,
        "bx--date-picker__calendar--multi-month",
        config.showMonths > 1,
      );
      if (filled) {
        buildMonths();
        buildWeekdays();
      }
      triggerEvent("onMonthChange");
    },
    minDate: () => jumpToDate(),
    maxDate: () => jumpToDate(),
    positionElement: () => {
      self._positionElement = config.positionElement || self._input;
    },
    clickOpens: bindOpenTriggers,
    inert: syncInert,
    static: placeContainer,
  };

  /**
   * @param {string | Record<string, unknown>} option
   * @param {unknown} [value]
   */
  function set(option, value) {
    const options = typeof option === "object" ? option : { [option]: value };
    const keys = Object.keys(options);
    Object.assign(config, options);
    for (const key of keys) CALLBACKS[key]?.();
    // Only options that change the grid redraw it; the rest change how the
    // calendar behaves, or only the field's text.
    if (keys.every((key) => QUIET_OPTIONS.has(key) || HOOKS.includes(key))) {
      return;
    }
    if (keys.every((key) => QUIET_OPTIONS.has(key) || TEXT_OPTIONS.has(key))) {
      updateValue();
      return;
    }
    redraw();
    // The window can turn while a date is being typed.
    if (keys.every((key) => key === "showMonths")) return;
    updateValue();
  }
  self.set = set;

  // --- Open and close ---------------------------------------------------

  let secondFocused = false;
  /**
   * Whether a lone range end was picked in the calendar rather than typed.
   * Leaving the picker drops a half range only when it was picked: one
   * click is an unfinished gesture, but typed text is what the user meant.
   */
  let halfRangePicked = false;

  function bindOpenTriggers() {
    triggerListeners.clear();
    if (!config.clickOpens) return;
    /** @param {HTMLInputElement} input @param {(e: Event) => void} handler */
    const bindInput = (input, handler) => {
      triggerListeners.add(input, "focus", (event) => {
        if (!isClosedFocus(input)) handler(event);
      });
      triggerListeners.add(input, "click", handler);
    };
    if (secondInput) {
      bindInput(self._input, (event) => {
        event.preventDefault();
        self.isOpen = false;
        open();
      });
      bindInput(secondInput, () => {
        const [, end] = rangeEnds();
        if (end) {
          latestSelectedDate = end;
          jumpToDate(end);
        }
        secondFocused = true;
        self.isOpen = false;
        open();
      });
    } else {
      bindInput(self._input, open);
    }
  }

  /** @param {Event} [_event] @param {HTMLElement} [positionElement] */
  function open(_event, positionElement = self._positionElement) {
    if (self._input.disabled || config.inline) return;
    const wasOpen = self.isOpen;
    fillContents();
    self.isOpen = true;
    if (!wasOpen) {
      self.calendarContainer.classList.add("bx--date-picker__calendar--open");
      self._input.classList.add("active");
      bindOpenListeners(positionElement);
      triggerEvent("onOpen");
      positionCalendar(positionElement);
    }
  }
  self.open = open;

  /**
   * @param {import("./calendar.js").CalendarCloseReason} [reason] Passed to
   *   `onClose`: an Escape or outside click the calendar handled, or the
   *   caller's own. Unset for a pick, which the caller can tell from the
   *   selection.
   */
  function close(reason) {
    // An inline calendar never opens, so it never closes either.
    if (config.inline) return;
    self.isOpen = false;
    self.calendarContainer?.classList.remove("bx--date-picker__calendar--open");
    if (self._input) self._input.classList.remove("active");
    openListeners.clear();
    stopFollowing();
    monthSelect?.close();
    // A shift preview would still show when the calendar next opens.
    if (isMultiple) clearHoverRange();
    triggerEvent("onClose", reason);
  }
  self.close = close;
  self.toggle = (/** @type {Event} */ event) => {
    if (self.isOpen) return close();
    open(event);
  };

  /** @param {import("./calendar.js").CalendarCloseReason} [reason] */
  function focusAndClose(reason) {
    // Focus first: focusing the input after closing would reopen it.
    self._input.focus();
    close(reason);
  }

  /** Stops re-placing the calendar when its anchor moves. */
  let stopFollowing = () => {};

  /**
   * Document listeners that only matter while the calendar is open.
   * @param {HTMLElement} [positionElement] The element the calendar opens against.
   */
  function bindOpenListeners(positionElement = self._positionElement) {
    openListeners.clear();
    stopFollowing();
    openListeners.add(document, "mousedown", documentClick);
    openListeners.add(document, "focus", documentClick, { capture: true });
    if (!config.inline && !config.static) {
      openListeners.add(window, "resize", onResize);
      // Content added or removed above the field (a notice in a Modal) moves
      // it without a resize; follow it.
      stopFollowing = observeMove(positionElement, () => {
        if (self.isOpen) positionCalendar(positionElement);
      });
    }
  }

  let resizeTimer = 0;
  function onResize() {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (self.isOpen && !config.static && !config.inline) positionCalendar();
    }, 50);
  }

  /** @param {Event} event */
  function documentClick(event) {
    if (!self.isOpen || config.inline) return;
    const target = eventTarget(event);
    const inCalendar = self.calendarContainer.contains(target);
    const isInput =
      target === self.input ||
      target === self.altInput ||
      target === secondInput ||
      element.contains(target);
    const lostFocus = !isInput && !inCalendar;
    const ignored = config.ignoredFocusElements.some(
      (/** @type {Node} */ node) => node.contains(target),
    );
    if (lostFocus && !ignored) {
      if (config.allowInput) {
        // Leaving doesn't say which input was edited.
        commitIfEdited(self._input);
        if (secondInput) commitIfEdited(secondInput);
        // The next open starts at the selection's month.
        else if (self.selectedDates.length > 0) jumpToDate();
        else emptySelection();
      }
      close("outside-click");
      if (halfRangePicked && self.selectedDates.length === 1) clear(false);
    }
  }

  /** @param {HTMLElement} [customPositionElement] */
  function positionCalendar(customPositionElement) {
    if (typeof config.position === "function") {
      return void config.position(self, customPositionElement);
    }
    // A static or inline calendar sits in the layout: nothing to place.
    if (!self.calendarContainer || config.inline || config.static) return;
    const anchor = customPositionElement || self._positionElement;
    const container = self.calendarContainer;
    let height = 0;
    for (const child of /** @type {HTMLElement[]} */ ([
      ...container.children,
    ])) {
      height += child.offsetHeight;
    }
    const width = container.offsetWidth;
    const [vertical, horizontal] = String(config.position).split(" ");
    const bounds = anchor.getBoundingClientRect();
    const showOnTop =
      vertical === "above" ||
      (vertical !== "below" &&
        window.innerHeight - bounds.bottom < height &&
        bounds.top > height);
    const top =
      window.pageYOffset +
      bounds.top +
      (showOnTop ? -height - 2 : anchor.offsetHeight + 2);
    const center = horizontal === "center";
    // `left` and `right` are physical. `start`, `end` and no alignment
    // follow the direction: in RTL the calendar's right edge meets the
    // anchor's.
    const right =
      horizontal === "right" ||
      (horizontal !== "left" && !center && (horizontal === "end") !== isRtl());
    let left = window.pageXOffset + bounds.left;
    if (center) left -= (width - bounds.width) / 2;
    else if (right) left -= width - bounds.width;
    const bodyWidth = document.body.offsetWidth;
    const rightEdge = bodyWidth - (window.pageXOffset + bounds.right);
    const rightMost = left + width > bodyWidth;
    // Past the left edge, it lines up with the anchor's left edge instead,
    // as past the right edge it lines up with the right one.
    if (!rightMost && left < window.pageXOffset) {
      left = window.pageXOffset + Math.max(0, bounds.left);
    }
    container.style.top = `${top}px`;
    if (rightMost) {
      container.style.left = "auto";
      container.style.right = `${Math.max(0, rightEdge)}px`;
    } else {
      container.style.left = `${left}px`;
      container.style.right = "auto";
    }
  }

  // --- Keyboard and pointer ---------------------------------------------

  /**
   * Whether focus is on a day of the grid, open or not: a blocked day (the
   * start of a range under `minRangeDays`, say) still navigates away.
   *
   * @param {HTMLElement} node
   */
  function isDayFocused(node) {
    return (
      daysRef !== undefined &&
      !node.classList.contains("bx--date-picker__day--hidden") &&
      daysRef.contains(node)
    );
  }

  /** @param {HTMLElement} node */
  function isInView(node) {
    return (
      daysRef !== undefined &&
      !node.classList.contains("bx--date-picker__day--hidden") &&
      !node.classList.contains("bx--date-picker__day--disabled") &&
      daysRef.contains(node)
    );
  }

  /** @param {HTMLElement} node */
  function focusDay(node) {
    node.focus();
    if (isRange) previewRange(node);
  }

  /** @param {number} delta */
  function firstAvailableDay(delta) {
    const from = delta > 0 ? 0 : config.showMonths - 1;
    const to = delta > 0 ? config.showMonths : -1;
    for (let m = from; m !== to; m += delta) {
      const cells = /** @type {NodeListOf<Cell>} */ (
        daysRef.children[m].querySelectorAll(".bx--date-picker__day")
      );
      const start = delta > 0 ? 0 : cells.length - 1;
      const end = delta > 0 ? cells.length : -1;
      for (let i = start; i !== end; i += delta) {
        const cell = cells[i];
        if (
          !cell.classList.contains("bx--date-picker__day--hidden") &&
          isOpenDay(cell.dateObj)
        ) {
          return cell;
        }
      }
    }
    return undefined;
  }

  /**
   * The first day `offset` days from `from` that `fits`, then on one day at a
   * time in the same direction. Gives up after a year.
   *
   * @param {Date} from
   * @param {number} offset
   * @param {(date: Date) => boolean} fits
   */
  function findDay(from, offset, fits) {
    const step = Math.sign(offset);
    for (let days = offset; Math.abs(days) <= 366; days += step) {
      const date = new Date(
        from.getFullYear(),
        from.getMonth(),
        from.getDate() + days,
      );
      if (fits(date)) return date;
    }
    return undefined;
  }

  /**
   * Focuses the cell for `date`, moving the view a month at a time until it
   * is on screen.
   *
   * @param {Date} date
   */
  function focusDate(date) {
    const find = () =>
      dayCells().find(
        (cell) =>
          cell.dateObj.getTime() === date.getTime() &&
          !cell.classList.contains("bx--date-picker__day--hidden"),
      );
    let cell = find();
    if (!cell) {
      const direction =
        date.getTime() < firstDay(monthDaysRef).dateObj.getTime() ? -1 : 1;
      // Step the view in months, as the nav buttons would, but build the
      // grid once for the month it lands on: a year jump would otherwise
      // build it, and report the view, twelve times.
      const start = self.currentYear * 12 + self.currentMonth;
      let view = start;
      for (let i = 0; i < 13 && !viewBlocked(view, direction); i++) {
        view += direction;
        if (isDayInView(date, view)) break;
      }
      if (view !== start) {
        const year = Math.floor(view / 12);
        const yearChanged = year !== self.currentYear;
        self.currentYear = year;
        self.currentMonth = view - year * 12;
        if (yearChanged) triggerEvent("onYearChange");
        buildDays();
        triggerEvent("onMonthChange");
        updateNavigation();
        cell = find();
      }
    }
    if (cell) focusDay(cell);
  }

  /**
   * Whether the nav button that steps `view` (a month count, year * 12 +
   * month) in `direction` is off at `minDate` or `maxDate`.
   *
   * @param {number} view
   * @param {number} direction
   */
  function viewBlocked(view, direction) {
    const { _minDate: min, _maxDate: max } = config;
    if (direction < 0) {
      return !!min && view <= min.getFullYear() * 12 + min.getMonth();
    }
    return !!max && view >= max.getFullYear() * 12 + max.getMonth();
  }

  /**
   * Whether `date` has a cell on show in the view that starts at `view`
   * (year * 12 + month): any of its 42 days with one month, only days of
   * the months themselves with more.
   *
   * @param {Date} date
   * @param {number} view
   */
  function isDayInView(date, view) {
    const year = Math.floor(view / 12);
    const month = view - year * 12;
    if (config.showMonths > 1) {
      const offset = date.getFullYear() * 12 + date.getMonth() - view;
      return offset >= 0 && offset < config.showMonths;
    }
    const lead =
      (new Date(year, month, 1).getDay() - self.l10n.firstDayOfWeek + 7) % 7;
    const time = date.getTime();
    return (
      time >= new Date(year, month, 1 - lead).getTime() &&
      time < new Date(year, month, 43 - lead).getTime()
    );
  }

  /**
   * Focuses the first open day of the month that holds `month`.
   *
   * @param {Date} month
   */
  function focusFirstOpenDayOfMonth(month) {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const date = new Date(first);
    while (date.getMonth() === first.getMonth()) {
      if (isOpenDay(date)) {
        // Show the month first, as the first panel.
        jumpToDate(date, true);
        return focusDate(date);
      }
      date.setDate(date.getDate() + 1);
    }
  }

  /** @param {any} current @param {number} delta */
  function nextAvailableDay(current, delta) {
    const target = findDay(current.dateObj, delta, isReachableDay);
    if (target) focusDate(target);
  }

  /** @param {number} offset */
  function focusOnDay(offset) {
    const active = /** @type {HTMLElement} */ (document.activeElement);
    const dayFocused = isDayFocused(active || document.body);
    const start = dayFocused
      ? active
      : self.selectedDateElem && isInView(self.selectedDateElem)
        ? self.selectedDateElem
        : self.todayDateElem && isInView(self.todayDateElem)
          ? self.todayDateElem
          : firstAvailableDay(offset > 0 ? 1 : -1);
    if (start === undefined) self._input.focus();
    else if (dayFocused) nextAvailableDay(start, offset);
    else focusDay(start);
  }

  /** @param {KeyboardEvent} event */
  function onKeyDown(event) {
    const target = eventTarget(event);
    const isInput = target === self._input || target === secondInput;
    const { allowInput } = config;
    const allowKeydown = self.isOpen && (!allowInput || !isInput);
    const allowInlineKeydown = config.inline && isInput && !allowInput;
    const code = keyCodeOf(event);
    const inCalendar = self.calendarContainer.contains(target);

    // Escape closes an open calendar from the calendar or its inputs, typed
    // or not, and goes no further, so an enclosing Modal stays open.
    if (code === 27 && self.isOpen && (isInput || inCalendar)) {
      // Escape that cancels an IME composition is not a close.
      if (isImeComposition(event)) return;
      event.preventDefault();
      event.stopPropagation();
      // From an input, focus stays where it is.
      if (isInput) close("escape-key");
      else focusAndClose("escape-key");
      return;
    }

    if (code === 13 && isInput) {
      // A read-only field has nothing to apply or to open, and the Enter of
      // an IME composition isn't meant for the calendar.
      if (config.inert || isImeComposition(event)) return;
      if (allowInput) {
        // Enter applies the date. It must not also submit the form.
        event.preventDefault();
        commitTypedValue(target);
        self.close();
        return;
      }
      open();
    } else if (inCalendar || allowKeydown || allowInlineKeydown) {
      switch (code) {
        case 13:
          if (isGridMode) break;
          selectDate(event);
          break;
        case 32:
          // Space selects a focused day, as Enter does.
          if (isGridMode || isInput || !isDayFocused(target)) break;
          event.preventDefault();
          selectDate(event);
          break;
        case 33:
        case 34:
        case 35:
        case 36:
          if (isGridMode || isInput || !isDayFocused(target)) break;
          event.preventDefault();
          focusByKey(target, code, event.shiftKey);
          break;
        case 8:
        case 46:
          if (isInput && !allowInput) {
            event.preventDefault();
            clear();
          }
          break;
        case 37:
        case 39:
          if (isGridMode) break;
          if (!isInput) {
            event.preventDefault();
            const active = /** @type {HTMLElement} */ (document.activeElement);
            if (allowInput === false || (active && isDayFocused(active))) {
              const delta = inlineStep(code, isRtl());
              if (event.ctrlKey) {
                event.stopPropagation();
                focusFirstOpenDayOfMonth(
                  new Date(self.currentYear, self.currentMonth + delta, 1),
                );
              } else {
                focusOnDay(delta);
              }
            }
          }
          break;
        case 38:
        case 40: {
          if (isGridMode) break;
          event.preventDefault();
          const delta = code === 40 ? 1 : -1;
          if (target.$i !== undefined || isInput) {
            if (event.ctrlKey) {
              event.stopPropagation();
              focusFirstOpenDayOfMonth(
                new Date(self.currentYear - delta, self.currentMonth, 1),
              );
            } else {
              focusOnDay(delta * 7);
            }
          } else if (target === yearInputRef) {
            changeYear(self.currentYear - delta);
          }
          break;
        }
        case 9:
          // The button of `monthSelect` is between the field and the days.
          if (
            !isGridMode &&
            !monthSelect &&
            daysRef?.contains(target) &&
            event.shiftKey
          ) {
            event.preventDefault();
            self._input.focus();
          }
          break;
        default:
          break;
      }
    }
    // A field that takes text keeps the space, and left and right.
    const isTyping = isInput && allowInput && TEXT_KEYS.has(code);
    if (isGridMode && (inCalendar || isInput) && !isTyping) {
      onGridKeyDown(event);
    }
  }

  /**
   * PageUp/PageDown move to the same day a month (with Shift, a year) away,
   * or the month's last day when it is shorter. Home/End move to the
   * first/last day of the week. A closed day steps on, as the arrows do.
   *
   * @param {any} day
   * @param {number} code
   * @param {boolean} shiftKey
   */
  function focusByKey(day, code, shiftKey) {
    const from = day.dateObj;
    let target;
    if (code === 33 || code === 34) {
      const months = (code === 34 ? 1 : -1) * (shiftKey ? 12 : 1);
      const month = new Date(from.getFullYear(), from.getMonth() + months, 1);
      target = new Date(
        month.getFullYear(),
        month.getMonth(),
        Math.min(
          from.getDate(),
          daysInMonth(month.getFullYear(), month.getMonth()),
        ),
      );
    } else {
      const offset = (from.getDay() - self.l10n.firstDayOfWeek + 7) % 7;
      target = new Date(
        from.getFullYear(),
        from.getMonth(),
        from.getDate() + (code === 36 ? -offset : 6 - offset),
      );
    }
    const delta = Math.round(
      (Date.UTC(target.getFullYear(), target.getMonth(), target.getDate()) -
        Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) /
        DAY_MS,
    );
    if (delta !== 0) nextAvailableDay(day, delta);
  }

  /** @param {KeyboardEvent} event */
  function onGridKeyDown(event) {
    let code = keyCodeOf(event);
    // Space picks like Enter; PageUp/PageDown step the year (or decade).
    if (code === 32) code = 13;
    const page = code === 33 ? -1 : code === 34 ? 1 : 0;
    const shift =
      code === 37 || code === 39
        ? inlineStep(code, isRtl())
        : /** @type {Record<number, number>} */ (GRID_SHIFTS)[code];
    if (shift === undefined && code !== 13 && !page) return;
    if (code !== keyCodeOf(event) || page) event.preventDefault();
    let cells = /** @type {HTMLCollectionOf<Cell> | undefined} */ (
      monthDaysRef?.children
    );
    if (!cells) return;
    let index = Array.prototype.indexOf.call(cells, document.activeElement);
    if (index === -1) {
      const target =
        /** @type {Cell | null} */ (
          daysRef.querySelector(".bx--date-picker__grid-cell--selected")
        ) ?? cells[0];
      target.focus();
      index = target.$i;
    }
    if (page) {
      stepView(/** @type {-1 | 1} */ (page));
      cells = /** @type {HTMLCollectionOf<Cell> | undefined} */ (
        monthDaysRef?.children
      );
      cells?.[index]?.focus();
    } else if (shift !== undefined) {
      // Up and down move a row: three cells, or two for quarters.
      const step =
        isQuarter && Math.abs(shift) === 3 ? Math.sign(shift) * 2 : shift;
      const count = cells.length;
      cells[(count + index + step) % count].focus();
    } else if (cells[0].parentNode?.contains(document.activeElement)) {
      const active = /** @type {import("./calendar.js").DayElement} */ (
        document.activeElement
      );
      if (!active.classList.contains("bx--date-picker__grid-cell--disabled")) {
        setGridDate(active.dateObj);
        if (config.closeOnSelect) self.close();
      }
    }
  }

  /** @param {string} text */
  function askParseText(text) {
    const { dateFormat, locale, parseText } = config;
    const now = new Date();
    const date = parseText?.(text, {
      today: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
      locale,
      dateFormat,
      firstDayOfWeek: self.l10n.firstDayOfWeek,
    });
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
      return undefined;
    }
    return exactDate(date.getFullYear(), date.getMonth(), date.getDate());
  }

  /**
   * One typed date. A custom `parseDate` reads it alone, and `parseText` is
   * asked last.
   *
   * @param {string} text
   * @param {{ after?: Date; needsFullYear?: boolean }} [options]
   * @returns {import("./typed-date.js").TypedDate}
   */
  function readDate(text, options) {
    const format = config.altInput ? config.altFormat : config.dateFormat;
    const exact = parseTypedDate(text, parseContext, format);
    if (!(isRange || isMultiple || pickerMode === "single")) {
      return { date: exact };
    }
    const read = config.parseDate
      ? undefined
      : readTypedDate(text, {
          format,
          locale: config.locale,
          l10n: self.l10n,
          today: new Date(),
          min: config._minDate,
          max: config._maxDate,
          ...options,
        });
    if (!exact) {
      // A part of a list isn't words that can have its separator.
      return (
        read ?? (options?.needsFullYear ? {} : { date: askParseText(text) })
      );
    }
    const same = read?.date && compareDays(read.date, exact) === 0;
    return { date: exact, other: same ? read.other : undefined };
  }

  /** @param {HTMLInputElement} input */
  const startOf = (input) =>
    input === secondInput ? rangeEnds()[0] : undefined;

  /**
   * @param {string} text
   * @param {HTMLInputElement} input
   */
  self.readTyped = (text, input) => readDate(text, { after: startOf(input) });

  /**
   * The dates typed in an input. No `dates` if any of it isn't one.
   *
   * @param {string} text
   * @param {HTMLInputElement} input
   * @returns {Typed}
   */
  function parseTyped(text, input) {
    const separator = isMultiple
      ? config.conjunction
      : isRange && !secondInput && self.l10n.rangeSeparator;
    const parts = separator ? text.split(separator) : [text];
    /** @type {Date[]} */
    const dates = [];
    for (let i = 0; i < parts.length;) {
      if (parts[i].trim() === "") {
        i++;
        continue;
      }
      const after = isRange && !secondInput ? dates[0] : startOf(input);
      let read = readDate(parts[i], { after });
      let count = 1;
      // "Thu, Dec 24, 2026" has the separator of a list in it, twice.
      for (let more = isMultiple ? 3 : 1; more > 1; more--) {
        if (i + more > parts.length) continue;
        const joined = parts.slice(i, i + more).join(separator || "");
        const whole = readDate(joined, { needsFullYear: true });
        if (whole.date) {
          read = whole;
          count = more;
          break;
        }
      }
      const { date, missing } = read;
      if (!date) return { missing };
      if (!isMultiple || dates.every((other) => compareDays(other, date))) {
        dates.push(date);
      }
      i += count;
    }
    return { dates };
  }

  /**
   * The dates typed in an input, and its text if any of them can't be picked.
   * A list then has the ones that can.
   *
   * @param {HTMLInputElement} input
   * @param {string} text
   * @returns {{ dates?: Date[]; kept?: UnreadText }}
   */
  function readInput(input, text) {
    const { dates, missing } = parseTyped(text, input);
    const closed = whyClosed(dates);
    if (dates && !closed) return { dates };
    return {
      dates: isMultiple
        ? dates?.filter((date) => isSelectable(date))
        : undefined,
      kept: { text, closed, missing },
    };
  }

  /**
   * Applies what was typed in an input. Range inputs each edit one end.
   * Text that can't be picked stays. Of a list, the other days are selected.
   *
   * @param {HTMLInputElement} input
   * @param {boolean} [always] Report a change even to the same date.
   */
  function commitTypedValue(input, always = true) {
    const text = input.value;
    const { dates, kept } = readInput(input, text);
    const wasUnread = unread.has(input);
    const before = rangeEnds().map(Number);
    setUnread(input, kept);
    if (kept) {
      report(`${kept.closed ? "Disabled" : "Invalid"} date provided: ${text}`);
    }
    if (!secondInput) {
      const same =
        !!dates &&
        !kept &&
        !wasUnread &&
        dates.length === self.selectedDates.length &&
        dates.every((date, i) => +date === +self.selectedDates[i]);
      if (dates?.length) return applyDate(dates, always || !same);
      emptySelection();
      updateValue();
      if (always || !same) triggerEvent("onChange");
      return;
    }
    const [date] = dates ?? [];
    const isEnd = input === secondInput;
    const [start, end] = rangeEnds();
    const same =
      !!dates && !wasUnread && Number(date) === before[isEnd ? 1 : 0];
    applyDate(isEnd ? [start, date] : [date, end], always || !same);
  }

  /**
   * Applies an input's text when it no longer matches the end it edits.
   *
   * @param {HTMLInputElement} input
   */
  function commitIfEdited(input) {
    const text = input.value.trimEnd();
    const known = unread.get(input);
    if (known?.text.trimEnd() === text) {
      // Typing hid the error, and the text is the same again.
      const { kept } = readInput(input, known.text);
      if (kept) return setUnread(input, kept);
    } else if (!known && text === fieldText(input)) return;
    commitTypedValue(input, false);
  }
  self.commitIfEdited = commitIfEdited;

  /** The text of the date an input holds. @param {HTMLInputElement} input */
  function fieldText(input) {
    if (!secondInput) return dateString();
    const date = rangeEnds()[input === secondInput ? 1 : 0];
    return date
      ? self.formatDate(
          date,
          config.altInput ? config.altFormat : config.dateFormat,
        )
      : "";
  }

  /**
   * The error goes while the text is being corrected.
   * @param {Event} event
   */
  function hideUnread(event) {
    const input = /** @type {HTMLInputElement} */ (event.target);
    const kept = unread.get(input);
    if (kept && !isCalendarEvent(event)) {
      config.onUnread?.(input, { ...kept, hidden: true });
    }
  }

  /**
   * Drops a text that `value` doesn't have.
   * @param {Event} event
   */
  function dropUnread(event) {
    const input = /** @type {HTMLInputElement} */ (event.target);
    if (!unread.get(input)?.closed) return;
    setUnread(input);
    updateValue();
  }

  /** @param {FocusEvent} event */
  function onBlur(event) {
    const related = event.relatedTarget;
    if (related instanceof Node && self.calendarContainer.contains(related)) {
      return;
    }
    commitIfEdited(/** @type {HTMLInputElement} */ (event.target));
  }

  /**
   * What the previous and next arrows do: a month, a year in the month
   * grid, or a decade in the year grid.
   *
   * @param {-1 | 1} direction
   */
  function stepView(direction) {
    const prev = direction < 0;
    if (pickerMode === "year") {
      changeYear(decadeStart() + direction * 10);
    } else if (isYearView) {
      const wanted = self.currentYear + direction;
      if (!(prev ? prevMonthHidden : nextMonthHidden)) {
        changeYear(wanted);
      }
    } else {
      changeMonth(direction);
    }
  }

  /** @param {MouseEvent} event */
  function onNavClick(event) {
    const target = eventTarget(event);
    const prev = prevMonthNavRef.contains(target);
    const next = nextMonthNavRef.contains(target);
    if (prev || next) {
      const button = prev ? prevMonthNavRef : nextMonthNavRef;
      if (button.hasAttribute("aria-disabled")) return;
      if (monthSelect?.step(prev ? -1 : 1)) return;
      stepView(prev ? -1 : 1);
    } else if (yearInputs.includes(target)) {
      target.select();
    } else if (target.classList.contains("bx--date-picker__year-step--up")) {
      changeYear(self.currentYear + 1);
    } else if (target.classList.contains("bx--date-picker__year-step--down")) {
      changeYear(self.currentYear - 1);
    }
  }

  /**
   * A typed year, once it has four digits.
   *
   * @param {Event} event
   */
  function onYearInput(event) {
    const target = eventTarget(event);
    const year = Number.parseInt(target.value, 10);
    if (!Number.isNaN(year) && target.value.length >= 4) changeYear(year);
  }

  /**
   * @param {EventTarget | undefined} target
   * @param {string} type
   * @param {(event: any) => void} handler
   */
  function on(target, type, handler) {
    if (target) listeners.add(target, type, handler);
  }

  function bindEvents() {
    on(self._input, "keydown", onKeyDown);
    on(secondInput, "keydown", onKeyDown);
    if (!filled) {
      // Pre-warm: build the calendar as the pointer reaches an input, so a
      // click opens one that already exists. Keyboard focus opens it, and
      // `open()` builds it first anyway.
      on(self._input, "pointerenter", fillContents);
      on(secondInput, "pointerenter", fillContents);
    }
    // Capture, so `inert` runs ahead of every handler in the calendar.
    for (const type of ["click", "mousedown", "keydown"]) {
      listeners.add(self.calendarContainer, type, blockWhenInert, {
        capture: true,
      });
    }
    on(self.calendarContainer, "keydown", onKeyDown);
    for (const input of [self._input, secondInput]) {
      on(input, "input", hideUnread);
      on(input, RESTORE_EVENT, dropUnread);
      if (config.allowInput) on(input, "blur", onBlur);
    }
    bindOpenTriggers();
    if (secondInput) {
      on(self._input, "focus", () => {
        latestSelectedDate = self.selectedDates[0];
        secondFocused = false;
        // Show the start's month, unless it already is: focus returns here
        // after every range pick, and a jump rebuilds the grid.
        const [start] = self.selectedDates;
        if (start && !isMonthShown(start)) jumpToDate(start);
      });
    }
  }

  /** @param {Event} event */
  function blockWhenInert(event) {
    if (!config.inert) return;
    event.stopImmediatePropagation();
    if (/** @type {KeyboardEvent} */ (event).key !== "Tab") {
      event.preventDefault();
    }
  }

  function syncInert() {
    if (config.inert) {
      self.calendarContainer.setAttribute("aria-disabled", "true");
    } else {
      self.calendarContainer.removeAttribute("aria-disabled");
    }
  }

  /** Listeners on the header and grid, bound once they are built. */
  function bindContentEvents() {
    on(monthNavRef, "click", onNavClick);
    if (monthSelect) {
      for (const heading of [monthNavRef, monthSelect.grid]) {
        on(heading, "click", (event) => monthSelect?.press(event.target));
        on(heading, "keydown", monthSelect.handleKeydown);
      }
    }
    on(monthNavRef, "keyup", onYearInput);
    on(monthNavRef, "input", onYearInput);
    on(daysRef, "click", isGridMode ? selectGridCell : selectDate);
    /** @param {(event: any) => void} handler */
    const onHover = (handler) =>
      on(daysRef, "mouseover", (event) => {
        if (!config.inert) handler(event);
      });
    if (isRange) {
      onHover((event) => previewRange(eventTarget(event)));
    } else if (pickerMode === "week") {
      onHover(hoverWeek);
      on(daysRef, "mouseleave", clearHoverRange);
    } else if (isMultiple) {
      onHover(previewExtension);
      on(daysRef, "mouseleave", clearHoverRange);
      on(window, "keyup", (event) => {
        if (event.key === "Shift") clearHoverRange();
      });
    }
  }

  // --- Lifecycle --------------------------------------------------------

  function destroy() {
    if (self.config !== undefined) triggerEvent("onDestroy");
    listeners.clear();
    triggerListeners.clear();
    openListeners.clear();
    stopFollowing();
    clearTimeout(resizeTimer);
    self.calendarContainer?.remove();
    // Unwrap the field, wherever `static` left the calendar.
    if (anchor?.parentNode) {
      while (anchor.firstChild) {
        anchor.parentNode.insertBefore(anchor.firstChild, anchor);
      }
      anchor.remove();
    }
    anchor = undefined;
    if (self.altInput) {
      self.input.type = "text";
      self.altInput.remove();
      self.altInput = undefined;
    }
    if (secondInput) detachCalendar(secondInput);
    self.input.type = self.input._type;
    self.input.removeAttribute("readonly");
    detachCalendar(self.input);
    for (const key of [
      "config",
      "calendarContainer",
      "selectedDateElem",
      "todayDateElem",
      "_input",
      "_positionElement",
    ]) {
      self[key] = undefined;
    }
    // Release the parts for GC: no method runs after destroy.
    daysRef =
      monthDaysRef =
      monthNavRef =
      weekdaysRef =
        /** @type {any} */ (undefined);
  }
  self.destroy = destroy;

  // --- Init -------------------------------------------------------------

  built = true;
  try {
    build();
    if (config.inert) syncInert();
    bindEvents();
    if (self.selectedDates.length || secondInput) updateValue();
  } catch (error) {
    // A consumer callback, such as `formatDate`, can throw mid-build.
    // Take down what was built so the input is left as it was.
    destroy();
    throw error;
  }
  attachCalendar(self.input, self);
  if (secondInput) attachCalendar(secondInput, self);
  triggerEvent("onReady");
  return self;
}
