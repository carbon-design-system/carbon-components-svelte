<script context="module">
  /**
   * @param {unknown} value
   * @returns {value is Record<string, unknown>}
   */
  function isPlainObject(value) {
    return (
      typeof value === "object" &&
      value !== null &&
      value.constructor === Object
    );
  }

  /**
   * @param {unknown} value
   * @returns {value is { from?: unknown; to?: unknown; match?: unknown; reason?: unknown }}
   */
  function isObjectRule(value) {
    return (
      isPlainObject(value) &&
      (("from" in value && "to" in value) || "match" in value)
    );
  }

  /**
   * @param {unknown} a
   * @param {unknown} b
   * @returns {boolean}
   */
  function sameItem(a, b) {
    if (a === b) return true;
    if (a instanceof Date && b instanceof Date) {
      return a.getTime() === b.getTime();
    }
    return (
      isObjectRule(a) &&
      isObjectRule(b) &&
      a.reason === b.reason &&
      sameItem(a.match, b.match) &&
      sameItem(a.from, b.from) &&
      sameItem(a.to, b.to)
    );
  }

  /**
   * Option props are primitives, functions, elements, `Date`s, or flat
   * arrays and objects of those. One rebuilt each render
   * (`minDate={new Date(...)}`, `disabledDates={[isWeekend]}`) arrives new
   * but equal, so compare one level deep: `Date`s by time, `{ from, to }`
   * rules by their ends, other items by identity.
   *
   * @param {unknown} a
   * @param {unknown} b
   */
  function sameValue(a, b) {
    if (sameItem(a, b)) return true;
    if (Array.isArray(a) && Array.isArray(b)) {
      return (
        a.length === b.length && a.every((item, i) => sameItem(item, b[i]))
      );
    }
    if (
      isPlainObject(a) &&
      isPlainObject(b) &&
      Object.keys(a).length === Object.keys(b).length
    ) {
      return Object.keys(a).every((key) => sameItem(a[key], b[key]));
    }
    return false;
  }

  /**
   * @param {string | { from: string; to: string }} atOpen
   * @param {string | { from: string; to: string }} atClose
   */
  function dateStrChanged(atOpen, atClose) {
    if (typeof atClose === "object") {
      const open = /** @type {{ from: string; to: string }} */ (atOpen);
      return open.from !== atClose.from || open.to !== atClose.to;
    }
    return atOpen !== atClose;
  }

  /**
   * @param {number[]} atOpen
   * @param {Date[]} dates
   */
  function selectedDatesChanged(atOpen, dates) {
    const atClose = (dates || []).map((date) => date.getTime());
    return (
      atClose.length !== atOpen.length ||
      atClose.some((time, index) => time !== atOpen[index])
    );
  }

  /** @param {Date} date */
  function monthValue(date) {
    return date.getFullYear() * 12 + date.getMonth();
  }
</script>

<script>
  /**
   * The line below the days, for the day under the pointer or the focus.
   * Hidden from screen readers, which read `note` with the day.
   * @slot {{ date: Date; note: string }} note
   */

  /**
   * @event {string | { selectedDates: [dateFrom: Date, dateTo?: Date]; dateStr: string | { from: string; to: string; } }} change
   */

  /**
   * @event {{ selectedDates: Date[]; dateStr: string | { from: string; to: string; } }} open
   */

  /**
   * @event close
   * @type {object}
   * @property {"escape-key" | "outside-click" | "select" | "programmatic"} trigger
   */

  /**
   * @event {null} clear
   */

  /**
   * Fires when the calendar is created and whenever it moves to another
   * month, year, or decade, with the first and last dates on show. Use it
   * to load data for the visible dates, such as `disabledDates`.
   * @event view
   * @type {object}
   * @property {Date} start
   * @property {Date} end
   */

  /**
   * @event error
   * @type {object}
   * @property {Error} error
   * @property {string} value
   */

  /**
   * Specify the date picker type.
   * Changing it after mount rebuilds the calendar.
   * `"week"` selects a whole week: a picked day becomes the first day of its
   * week, so `value` is that date in `dateFormat`. A `value` set from outside
   * is kept as given.
   * @type {"simple" | "single" | "range" | "month" | "quarter" | "year" | "week" | "multiple"}
   */
  export let datePickerType = "simple";

  /**
   * Specify the date picker input value.
   * Follows the inputs when the owning form resets.
   * @type {number | string}
   * @bindable writable
   */
  export let value = "";

  /**
   * Specify the date picker start date value (from).
   * Only works with the "range" date picker type.
   * Follows the inputs when the owning form resets.
   * @type {string}
   * @bindable writable
   */
  export let valueFrom = "";

  /**
   * Specify the date picker end date value (to).
   * Only works with the "range" date picker type.
   * Follows the inputs when the owning form resets.
   * @type {string}
   * @bindable writable
   */
  export let valueTo = "";

  /**
   * Specify the date format.
   * Use `"F Y"` or `"m/Y"` with `datePickerType="month"`, and `"Y"` with
   * `datePickerType="year"`.
   */
  export let dateFormat = "m/d/Y";

  /**
   * Specify a separate format for the text shown in the input, using the
   * same tokens as `dateFormat`. `value` and the submitted form field keep
   * using `dateFormat`.
   * Not supported with the "simple" and "range" date picker types.
   * @type {string | undefined}
   */
  export let displayFormat = undefined;

  /**
   * Specify the maximum date.
   * Changing it drops selected dates that fall outside, updating `value`
   * (or `valueFrom`/`valueTo`) and `selectedDates` without a `change` event.
   * @type {null | string | Date}
   */
  export let maxDate = null;

  /**
   * Specify the minimum date.
   * Changing it drops selected dates that fall outside, updating `value`
   * (or `valueFrom`/`valueTo`) and `selectedDates` without a `change` event.
   * @type {null | string | Date}
   */
  export let minDate = null;

  /**
   * @typedef {string | Date | { from: string | Date; to: string | Date; reason?: string } | { match: string | Date | ((date: Date) => boolean); reason?: string } | ((date: Date) => boolean)} DatePickerDateRule
   */

  /**
   * Specify dates to disable in the calendar. A date matches a rule when it
   * equals a string or `Date`, falls within a `{ from, to }` range, or a
   * predicate function returns `true`. Strings follow `dateFormat`.
   * An object rule, `{ from, to }` or `{ match }`, can say why in `reason`.
   * The calendar then has a line with the reason for the day under the pointer
   * or the focus, the arrow keys also reach that day, and typing it shows an
   * error with the reason.
   * When `enabledDates` is also non-empty, `enabledDates` takes priority and
   * `disabledDates` is ignored.
   * Reassign the array to update an open calendar; mutating it in place
   * (`push`) is not reactive. If the currently selected date becomes
   * disabled by a rule change, it stays selected.
   * Only works with the "single", "range", and "multiple" date picker types.
   * @type {ReadonlyArray<DatePickerDateRule>}
   */
  export let disabledDates = [];

  /**
   * The error for a typed date that is disabled. Receives the rule's `reason`,
   * if it has one, and the next day that can be picked, such as "January 4",
   * or `undefined` when there is none within a year. For the other types it's
   * the next week, month, quarter, or year.
   * @type {(reason: string | undefined, nextDay: string | undefined) => string}
   */
  export let disabledDateText = (reason, nextDay) =>
    `${reason ?? `This ${unitOf(datePickerType)} can't be picked`}${nextDay ? `. The next free ${unitOf(datePickerType)} is ${nextDay}` : ""}`;

  /**
   * The error for a typed date before `minDate` or after `maxDate`. Receives
   * both in words, such as "January 4, 2027", or `undefined` for one that
   * isn't set.
   * @type {(earliest: string | undefined, latest: string | undefined) => string}
   */
  export let dateLimitsText = (earliest, latest) =>
    earliest && latest
      ? `Enter a date from ${earliest} to ${latest}`
      : latest
        ? `Enter a date up to ${latest}`
        : `Enter a date from ${earliest}`;

  /**
   * The text of the button that goes back to today's month, in the line below
   * the days.
   */
  export let todayText = "Today";

  /**
   * Specify the only dates to enable in the calendar; every other date is
   * disabled. Takes the same rule shapes as `disabledDates`. When both are
   * non-empty, `enabledDates` takes priority and `disabledDates` is ignored.
   * Reassign the array to update an open calendar; mutating it in place
   * (`push`) is not reactive. If the currently selected date becomes
   * disabled by a rule change, it stays selected.
   * Only works with the "single", "range", and "multiple" date picker types.
   * @type {ReadonlyArray<DatePickerDateRule>}
   */
  export let enabledDates = [];

  /**
   * Specify the fewest days a range may span, counting both ends.
   * While the start is picked, days that would make a shorter range are
   * disabled. Typed and programmatic values are not checked.
   * Only works with the "range" date picker type.
   * @type {number | undefined}
   */
  export let minRangeDays = undefined;

  /**
   * Specify the most days a range may span, counting both ends.
   * While the start is picked, days that would make a longer range are
   * disabled. Typed and programmatic values are not checked.
   * Only works with the "range" date picker type.
   * @type {number | undefined}
   */
  export let maxRangeDays = undefined;

  /**
   * Specify the month to show when the calendar opens with no date
   * selected. Only the month and year are used; the day is ignored.
   * Values may be a Date, or a string in the same format as `dateFormat`.
   * Clamped into `minDate` / `maxDate` when it falls outside them.
   * Ignored once a date is selected, until the selection is cleared.
   * Only works with the "single", "range", and "multiple" date picker
   * types.
   * @type {null | string | Date}
   */
  export let initialMonth = null;

  /**
   * Specify the locale. English when unset.
   * @type {string | Partial<import("./calendar-dates.js").CalendarLocale> | undefined}
   */
  export let locale = undefined;

  /**
   * Specify the first day of the week, from 0 (Sunday) to 6 (Saturday).
   * Overrides the locale's own first day, which is used when unset.
   * @type {undefined | 0 | 1 | 2 | 3 | 4 | 5 | 6}
   */
  export let firstDayOfWeek = undefined;

  /**
   * Set to `true` to show each week's number beside it in the calendar.
   * Weeks are numbered per ISO 8601. The column is only shown with a
   * single month.
   */
  export let weekNumbers = false;

  /**
   * Set to `false` to allow picking from the calendar only: the field
   * stays focusable but can't be typed into.
   */
  export let allowInput = true;

  /** Set to `false` to keep the calendar open after a date is picked. */
  export let closeOnSelect = true;

  /**
   * Parse typed text into a date. Receives the text and `dateFormat`;
   * return `undefined` for text that isn't a date. Without it, a field with a
   * calendar also reads dates in other ways than `dateFormat`.
   * @type {undefined | ((text: string, format: string) => Date | undefined)}
   */
  export let parseDate = undefined;

  /**
   * Read typed text that isn't a date in digits or with the name of a month.
   * Set it to `naturalDate` for words such as "in 2 weeks". It is asked last,
   * and only for what a person types. Return `undefined` for text that isn't
   * a date. The time of the date is dropped.
   * Only works with the "single", "range", and "multiple" date picker types.
   * @type {undefined | ((text: string, context: import("./natural-date.js").ParseTextContext) => Date | undefined)}
   */
  export let parseText = undefined;

  /**
   * Format a date for the field. Receives the date and the format in use.
   * @type {undefined | ((date: Date, format: string) => string)}
   */
  export let formatDate = undefined;

  /**
   * Which dates to show in words with their input, once it loses focus or
   * Enter is pressed. The words hide when the user types again.
   * - `"ambiguous"`: typed dates whose day and month could be read either
   *   way, such as 04/11/2026, in words after any helper text. Only with a
   *   numeric `dateFormat` such as `"m/d/Y"` or `"d.m.Y"`, not with a spelled
   *   month (`M`, `F`), a leading year (`"Y-m-d"`), or a `displayFormat`, nor
   *   in the fluid variant.
   * - `"always"`: every date, as its weekday and how far away it is, such as
   *   "Monday, in 12 days". It takes the place of the helper text. A typed
   *   date that could be read either way offers the other one.
   * - `"none"`: no dates.
   *
   * Only for the "simple", "single", and "range" types.
   * @type {"ambiguous" | "always" | "none"}
   */
  export let readBack = "ambiguous";

  /**
   * The text that reads back a date. Receives the date and `locale`. Defaults
   * to the weekday and the distance with `readBack="always"`, else to the
   * date in the locale's long style, such as "April 11, 2026", or
   * "11. April 2026" for `"de"`.
   * @type {(date: Date, locale: string | Partial<import("./calendar-dates.js").CalendarLocale>) => string}
   */
  export let readBackText = function readBackText(date, locale) {
    return readBack === "always"
      ? formatWeekdayAndDistance(date, locale)
      : formatDateInWords(date, locale);
  };

  /**
   * The question that offers the other reading of a typed date with
   * `readBack="always"`. Receives that date, such as "Nov 4, 2027", which is
   * the part to press.
   * @type {(date: string) => string}
   */
  export let otherReadingText = (date) => `Or did you mean ${date}?`;

  /**
   * Number of months the calendar shows side by side. A window with room for
   * one shows one.
   * Not supported with the "week", "month", "quarter", and "year" types.
   * @type {1 | 2}
   */
  export let months = 1;

  /** Separator between dates in the field, with `datePickerType="multiple"`. */
  export let conjunction = ", ";

  /**
   * Show the month in the calendar header in full ("September") or short
   * ("Sep"), from the active `locale`.
   * @type {"long" | "short"}
   */
  export let monthLabel = "long";

  /**
   * @typedef {{ label: string; value: Date | ((context: { today: Date }) => Date); disabled?: boolean }} DatePickerPreset
   */

  /**
   * Shortcuts to a day in a row below the calendar, such as "Tomorrow". A
   * function for `value` is called each time the calendar opens, so it can
   * count from `today`. A shortcut to a day that can't be picked is disabled.
   * Only works with the "single" date picker type.
   * @type {ReadonlyArray<DatePickerPreset>}
   */
  export let presets = [];

  /** The accessible name of the row of `presets`. */
  export let presetsLabelText = "Shortcuts";

  /**
   * Set to `true` to make the name of the month a button that opens the twelve
   * months of the year, and from there twelve years. It takes the place of the
   * field for the year.
   * Not supported with the "month", "quarter", and "year" types.
   */
  export let monthSelect = false;

  /**
   * Where a portalled calendar opens relative to its field: below, above,
   * or whichever fits.
   * @type {"auto" | "bottom" | "top"}
   */
  export let direction = "auto";

  /**
   * How a portalled calendar lines up with its field. `"start"` and `"end"`
   * follow the writing direction: in RTL, `"start"` is the right edge.
   * @type {"start" | "center" | "end"}
   */
  export let align = "start";

  /**
   * Position a portalled calendar against this element instead of the field.
   * @type {undefined | HTMLElement}
   */
  export let anchor = undefined;

  /**
   * Set to `true` to keep an initial value outside `minDate`/`maxDate` or
   * the enabled dates, instead of clearing it.
   */
  export let keepOutOfRangeValue = false;

  /**
   * Describe a day for screen readers, such as "2 events". The text is added
   * to the day's label, and the day gets a marker.
   * @type {undefined | ((date: Date) => string | undefined)}
   */
  export let dayDescription = undefined;

  /**
   * A note for a day, such as "Two other windows". The day gets a mark, a
   * circle, or a diamond with `kind: "warning"`. The calendar has a line below
   * the days with the note of the day under the pointer or the focus, and
   * screen readers read it with the day. The line also shows a day's
   * `dayDescription` when it has no note.
   * Only works with the "single", "range", and "multiple" date picker types.
   * @type {undefined | ((date: Date) => string | { text: string; kind?: "warning" } | undefined)}
   */
  export let dayNote = undefined;

  /**
   * Add a class to a day, such as for holidays.
   * @type {undefined | ((date: Date) => string | undefined)}
   */
  export let dayClass = undefined;

  /** Set to `true` to animate the calendar as it opens. */
  export let animate = false;

  /**
   * Elements that count as part of the calendar: focusing or clicking them
   * doesn't close it, such as a "Today" button beside the field.
   * @type {ReadonlyArray<HTMLElement>}
   */
  export let keepOpenFor = [];

  /**
   * Accessible name of the calendar. Defaults to "Choose a date" (or a
   * month, quarter, or year, by `datePickerType`).
   * @type {string | undefined}
   */
  export let calendarLabelText = undefined;

  /**
   * Label of the button that shows the previous month. Defaults to
   * "Previous month" (or year, or decade, by `datePickerType`).
   * @type {string | undefined}
   */
  export let previousLabelText = undefined;

  /**
   * Label of the button that shows the next month. Defaults to "Next month"
   * (or year, or decade, by `datePickerType`).
   * @type {string | undefined}
   */
  export let nextLabelText = undefined;

  /**
   * Set to `true` to render the calendar permanently below the input
   * instead of in a popup. `open` and `close` events are not dispatched,
   * `portalMenu` is ignored, and the calendar stops accepting input while
   * the input is read-only or disabled.
   * Not supported with the "simple" date picker type.
   */
  export let inline = false;

  /**
   * Set to `true` to show a button that clears the date. It appears while
   * there is a value, and not while the input is read-only or disabled.
   * In range mode it sits on the end input and clears both dates.
   */
  export let clearable = false;

  /** Specify the ARIA label for the clear button. */
  export let clearButtonLabelText = "Clear date";

  /**
   * Set to `true` for a narrower field, sized for a short format such as
   * `dateFormat="m/y"`; a full date like `mm/dd/yyyy` is cut off. Only
   * applies to the `"simple"` type; on other types it logs a warning.
   */
  export let short = false;

  /**
   * Set to `true` to fill the parent's width instead of the fixed input width.
   * A range splits the width between its two inputs. Always on in an
   * `InputGroup`.
   */
  export let fullWidth = false;

  /**
   * Set to `true` to use the fluid variant.
   * Inherited from the parent `FluidForm` context,
   * so it does not need to be set when used inside `FluidForm`.
   */
  export let fluid = false;

  /**
   * Set to `true` to always render the calendar in a portal, or `false` to
   * keep it in place. Left unset, the calendar opens in a portal inside a
   * `Modal`, or when a box around it (`overflow` other than `visible`, such
   * as a `DataTable`) would cut it off.
   *
   * When the date picker is inside a native `<dialog>` (opened with
   * `showModal()`) or an open `[popover]` element, the calendar auto-mounts
   * into that top-layer ancestor and uses `position: fixed` so it renders
   * above the backdrop instead of behind it.
   * @type {boolean | undefined}
   */
  export let portalMenu = undefined;

  /** Set an id for the date picker element */
  export let id = useId("date-picker");

  /**
   * Bind to the calendar for programmatic control: `open()`, `close()`,
   * `showMonth(date)`, `focusDate(date)`, `isOpen`, and `selectedDates`.
   * Available for every `datePickerType` except `"simple"`, where it stays
   * `null`.
   * @type {import("./calendar-api.js").DatePickerCalendar | null}
   * @bindable readonly
   */
  export let calendar = null;

  /**
   * Bind to the selected dates as `Date` objects, in the same order as
   * `calendar.selectedDates` (range: start, then end). A range with only an
   * end has that one date; `valueFrom` is then empty. Setting it selects
   * those dates and updates `value` (or `valueFrom`/`valueTo`). At mount, a
   * non-empty `value` takes precedence. Reassign the array to update; do not
   * mutate it.
   * Not supported with the "simple" date picker type.
   * @type {ReadonlyArray<Date>}
   * @bindable writable
   */
  export let selectedDates = [];

  /**
   * Set to `true` to open the calendar. Updates when the user opens or
   * closes it. Setting it to `false` closes the calendar and dispatches
   * `close` with the `"programmatic"` trigger, as Modal does.
   * Ignored by the "simple" type and inline calendars.
   * @bindable writable
   */
  export let open = false;

  import {
    afterUpdate,
    createEventDispatcher,
    getContext,
    onMount,
    setContext,
    tick,
  } from "svelte";
  import { derived, writable } from "svelte/store";
  import {
    getThemeZoneClass,
    themeZoneClasses,
  } from "../ThemeZone/theme-zone.js";
  import {
    FORM_CONTEXT_KEY,
    MODAL_CONTEXT_KEY,
  } from "../constants/context-keys.js";
  import { clippedBy } from "../utils/fit-align.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import {
    declaredDirection,
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { rafThrottle } from "../utils/raf-throttle.js";
  import { addPooledListener } from "../utils/window-listener-pool.js";
  import { createCalendarApi } from "./calendar-api.js";
  import {
    formatDate as formatWithTokens,
    getCalendarLocale,
  } from "./calendar-dates.js";
  import { createCalendar } from "./create-calendar.js";
  import {
    getTopLayerAncestor,
    positionCalendarFixed,
  } from "./date-picker-top-layer.js";
  import {
    createReadBack,
    formatDateInWords,
    formatWeekdayAndDistance,
    hasDay,
    hasNumericDayAndMonth,
  } from "./date-readback.js";
  import { daysInWords, freeInWords, limitInWords } from "./day-words.js";
  import { getPropWarnings, getShortWarning } from "./unsupported-options.js";

  const localeContext = getLocaleContext();

  // The sizes in `_date-picker-calendar.scss`.
  const MONTH_WIDTH = 280;
  const WEEK_COLUMN = 40;
  const CALENDAR_PADDING = 8;
  const DAY_MODES = new Set(["single", "range", "multiple"]);
  const GRID_MODES = new Set(["month", "quarter", "year"]);

  /** What one pick is called. @param {string} type */
  const unitOf = (type) => (DAY_MODES.has(type) ? "day" : type);

  const dispatch = createEventDispatcher();
  const insideModal = getContext(MODAL_CONTEXT_KEY);
  const formContext = getContext(FORM_CONTEXT_KEY);
  // In an InputGroup the picker takes its share of the row, like a field.
  const inInputGroup = !!getContext("carbon:InputGroup");

  // An inline calendar lives in the layout, so there is nothing to portal.
  $: effectivePortalMenu =
    !inline && (portalMenu === undefined ? !!insideModal : portalMenu);
  // Set for one open when the in-place calendar turns out to be cut off by
  // a box around it (a scrolling panel, a DataTable): it moves to a portal
  // instead. Only when `portalMenu` is left unset.
  let portalWhenClipped = false;
  $: calendarPortalled = effectivePortalMenu || portalWhenClipped;
  $: isFluid = fluid || !!formContext?.isFluid;

  /**
   * @type {import("svelte/store").Writable<Array<{ id: string; labelText: string; readonly: boolean; disabled: boolean; invalid: boolean; warn: boolean }>>}
   */
  const inputs = writable([]);
  /**
   * @type {import("svelte/store").Readable<ReadonlyArray<string>>}
   */
  const inputIds = derived(inputs, (_) => _.map(({ id }) => id));
  const readonlyAny = derived(inputs, (_) =>
    _.some(({ readonly }) => readonly),
  );
  const disabledAny = derived(inputs, (_) =>
    _.some(({ disabled }) => disabled),
  );
  const invalidAny = derived(inputs, (_) => _.some(({ invalid }) => invalid));
  const warnAny = derived(inputs, (_) => _.some(({ warn }) => warn));
  const sharedFluid = writable(false);
  $: sharedFluid.set(isFluid);
  // Neutral = neither invalid nor warn overrides the default border (readonly may still apply).
  $: fluidNeutral = isFluid && !$invalidAny && !$warnAny;
  /**
   * @type {import("svelte/store").Writable<number | string>}
   */
  const inputValue = writable(value);
  /**
   * @type {import("svelte/store").Writable<string>}
   */
  const inputValueFrom = writable(valueFrom);
  /**
   * @type {import("svelte/store").Writable<string>}
   */
  const inputValueTo = writable(valueTo);
  const mode = writable(datePickerType);
  const sharedDateFormat = writable(dateFormat);
  /**
   * @type {import("svelte/store").Writable<string | Partial<import("./calendar-dates.js").CalendarLocale>>}
   */
  const sharedLocale = writable(locale ?? $localeContext.locale ?? "en");
  const sharedConjunction = writable(conjunction);
  /**
   * Typed text that can't be picked, in the first and the second input.
   * `closedText` says why, for a date.
   * @type {import("svelte/store").Writable<Array<undefined | { text: string; closedText?: string; missing?: boolean; hidden?: boolean }>>}
   */
  const unreadFields = writable([undefined, undefined]);
  const sharedClearable = writable(clearable);
  const sharedClearButtonLabelText = writable(clearButtonLabelText);
  /**
   * @type {import("svelte/store").Writable<null | import("./date-readback.js").ReadBack>}
   */
  const sharedReadBack = writable(null);
  /**
   * @type {import("svelte/store").Readable<boolean>}
   */
  const range = derived(mode, (_) => _ === "range");
  /**
   * @type {import("svelte/store").Readable<boolean>}
   */
  const multiple = derived(mode, (_) => _ === "multiple");
  /**
   * @type {import("svelte/store").Readable<boolean>}
   */
  const hasCalendar = derived(
    mode,
    (_) =>
      _ === "single" ||
      _ === "range" ||
      _ === "month" ||
      _ === "quarter" ||
      _ === "year" ||
      _ === "week" ||
      _ === "multiple",
  );

  /** @type {null | HTMLDivElement} */
  let datePickerRef = null;
  /** @type {HTMLInputElement | null} */
  let inputRef = null;
  /** @type {HTMLInputElement | null} */
  let inputRefTo = null;
  let prevValue = value;
  let prevValueFrom = valueFrom;
  let prevValueTo = valueTo;
  // Copies, so `disabledDates` or `enabledDates` mutated in place
  // (`disabledDates.push(date); disabledDates = disabledDates`) still
  // compares as changed: `sameValue` returns early on the same array.
  let prevDisabledDates = [...disabledDates];
  let prevEnabledDates = [...enabledDates];
  /** Bumped when the calendar gets new rules, which the line reads from it. */
  let rulesEpoch = 0;
  let prevInitialMonth = initialMonth;
  /** @type {Record<string, unknown>} */
  let prevAppliedOptions = {};
  let creating = false;
  let creationFailed = false;
  // Bumped by `recreateCalendar()`. Named in the init block so it re-runs.
  let calendarEpoch = 0;
  /** @type {Record<string, unknown> | null} */
  let pendingOptions = null;
  /** @type {import("./calendar.js").CalendarInstance | null} */
  let engine = null;
  const clearing = { fromCode: clearFromCode };
  $: calendar = engine ? createCalendarApi(engine, clearing.fromCode) : null;

  // A portalled calendar leaves a ThemeZone and a LayoutDirection in the
  // DOM, so it takes the zone's theme class and the direction, as Portal
  // content does.
  const zoneClass = getThemeZoneClass();
  const layoutDirection = getLayoutDirection();

  $: if (engine?.calendarContainer) {
    for (const name of Object.values(themeZoneClasses)) {
      engine.calendarContainer.classList.toggle(
        name,
        calendarPortalled && name === $zoneClass,
      );
    }
  }

  // The calendar swaps ArrowLeft and ArrowRight, and opens at the field's
  // right edge, in RTL. Read when needed: nothing reports a `dir` change.
  const isRtl = () =>
    resolveLayoutDirection(
      $layoutDirection,
      engine?.calendarContainer?.isConnected
        ? engine.calendarContainer
        : datePickerRef,
    ) === "rtl";

  $: if (engine?.calendarContainer) {
    setCalendarDirection(
      engine.calendarContainer,
      calendarPortalled,
      $layoutDirection,
    );
    // A `dir` around the picker can change in the same update, after this
    // runs, so read again once the update is done.
    tick().then(() => {
      if (!engine?.calendarContainer) return;
      setCalendarDirection(
        engine.calendarContainer,
        calendarPortalled,
        $layoutDirection,
      );
    });
  }

  /**
   * A portalled calendar takes the nearest `dir` around the picker, else
   * the LayoutDirection's.
   * @param {HTMLElement} container
   * @param {boolean} portalled
   * @param {"ltr" | "rtl" | undefined} contextDirection
   */
  function setCalendarDirection(container, portalled, contextDirection) {
    const dir = portalled
      ? declaredDirection(contextDirection, datePickerRef)
      : undefined;
    if (dir) {
      container.setAttribute("dir", dir);
    } else {
      container.removeAttribute("dir");
    }
  }
  // The engine reports `open` once the calendar shows under the field, so
  // it can be measured there before it paints. A clipped one moves out to
  // the page, or into the dialog or popover it opened in (as a portalled
  // calendar would), and comes back on close for the next open to measure.
  function portalIfClipped() {
    if (portalMenu !== undefined || effectivePortalMenu || !engine) return;
    if (!clippedBy(engine.calendarContainer)) return;
    portalWhenClipped = true;
    topLayerAncestor = getTopLayerAncestor(datePickerRef);
    calendarUsesFixedPositioning = !!topLayerAncestor;
    engine.set({
      appendTo: topLayerAncestor ?? undefined,
      position: topLayerAncestor ? positionCalendarFixed : propOptions.position,
      static: false,
    });
  }

  /**
   * How many of the months fit beside each other. A calendar opens from
   * either edge of the field, an inline one only from its start.
   *
   * @param {number} count
   * @param {boolean} withWeekNumbers
   */
  function fittingMonths(count, withWeekNumbers) {
    const field = inline ? datePickerRef : (anchor ?? datePickerRef);
    if (count < 2 || !field) return count;
    const { left, right } = field.getBoundingClientRect();
    const windowWidth = document.documentElement.clientWidth;
    // jsdom has no layout.
    if (windowWidth === 0) return count;
    const fromLeft = windowWidth - left;
    const fromStart = isRtl() ? right : fromLeft;
    const room = inline ? fromStart : Math.max(fromLeft, right);
    const months =
      room - CALENDAR_PADDING - (withWeekNumbers ? WEEK_COLUMN : 0);
    return Math.min(count, Math.max(1, Math.floor(months / MONTH_WIDTH)));
  }

  /**
   * @param {typeof engine} instance
   * @param {number} count
   * @param {boolean} withWeekNumbers
   */
  function fitMonths(instance, count, withWeekNumbers) {
    if (!instance || !DAY_MODES.has(datePickerType)) return;
    const showMonths = fittingMonths(count, withWeekNumbers);
    if (showMonths !== instance.config.showMonths) {
      instance.set("showMonths", showMonths);
    }
  }

  /** @type {(() => void) | undefined} */
  let unlistenFit;
  /** @param {boolean} active */
  function fitMonthsOnResize(active) {
    if (active === !!unlistenFit) return;
    unlistenFit?.();
    unlistenFit = active
      ? addPooledListener("resize", () => {
          fitMonths(engine, months, weekNumbers);
        })
      : undefined;
  }

  function unportal() {
    portalWhenClipped = false;
    calendarUsesFixedPositioning = false;
    engine?.set({
      appendTo: datePickerRef ?? undefined,
      position: propOptions.position,
      static: true,
    });
  }

  /** @type {Set<string>} */
  const reportedWarnings = new Set();
  /** @param {string} message */
  function reportOnce(message) {
    if (reportedWarnings.has(message)) return;
    reportedWarnings.add(message);
    console.warn(message);
  }
  let prevDatePickerType = datePickerType;
  let prevInline = inline;
  let prevWeekNumbers = weekNumbers;
  let prevMonthSelect = monthSelect;
  let prevDisplayFormat = displayFormat;
  let prevUsesDisplayFormat = !!displayFormat && datePickerType !== "range";
  let calendarUsesFixedPositioning = false;
  /** @type {(() => void) | null} */
  let detachReposition = null;
  /** @type {HTMLElement | null} */
  let topLayerAncestor = null;
  // Set from onOpen/onClose. Outside-click listener attaches only while open.
  let calendarOpen = false;
  let prevOpen = open;
  // A copy of the `selectedDates` this component last wrote or applied, so a
  // consumer write can be told apart from its own echo, including one that
  // mutates the array in place.
  let prevSelectedDates = [...selectedDates];
  let prevMinRangeDays = minRangeDays;
  let prevMaxRangeDays = maxRangeDays;
  /** @type {string | { from: string; to: string }} */
  let dateStrAtOpen;
  /**
   * What the last `change` reported, so a blur after it stays quiet.
   * @type {undefined | string | { from: string; to: string }}
   */
  let reportedDateStr;
  /** @type {number[]} */
  let selectedDatesAtOpen = [];

  /** The `value` for the calendar's current selection. */
  function formatSelectedDates() {
    const instance = /** @type {NonNullable<typeof engine>} */ (engine);
    const { dateFormat, conjunction } = instance.config;
    return (
      instance.unreadValue(instance._input) ??
      instance.selectedDates
        .map((date) => instance.formatDate(date, dateFormat))
        .join(conjunction)
    );
  }

  /** The `valueFrom` and `valueTo` for the calendar's current selection. */
  function formatRangeEnds() {
    const instance = /** @type {NonNullable<typeof engine>} */ (engine);
    return instance.rangeEnds().map((date, i) => {
      const field = /** @type {HTMLInputElement} */ (i ? inputRefTo : inputRef);
      return (
        instance.unreadValue(field) ??
        (date ? instance.formatDate(date, instance.config.dateFormat) : "")
      );
    });
  }

  /**
   * Whether the calendar already holds exactly this range, as it does right
   * after the user picks one.
   * @param {string} from
   * @param {string} to
   */
  function isRangePicked(from, to) {
    const [start, end] = formatRangeEnds();
    return from === start && to === end;
  }

  function currentDateStr() {
    const from = /** @type {HTMLInputElement} */ (inputRef);
    if (!$range) return engine?.unreadValue(engine._input) ?? from.value;
    const to = /** @type {HTMLInputElement} */ (inputRefTo);
    return {
      from: engine?.unreadValue(from) ?? from.value,
      to: engine?.unreadValue(to) ?? to.value,
    };
  }

  /**
   * Mirror the inputs into `valueFrom`/`valueTo` in range mode. An input
   * whose text the calendar hasn't read yet is still being typed in.
   */
  function syncRangeValues() {
    if (!$range || !engine) return;
    const [from, to] = formatRangeEnds();
    /** @param {HTMLInputElement | null} input @param {string} end */
    const isRead = (input, end) =>
      !!input && input.value === (engine?.unreadText(input) ?? end);
    if (isRead(inputRef, from)) valueFrom = from;
    if (isRead(inputRefTo, to)) valueTo = to;
  }

  function snapshotCloseBaseline() {
    dateStrAtOpen = currentDateStr();
    selectedDatesAtOpen = (engine?.selectedDates || []).map((date) =>
      date.getTime(),
    );
  }

  function refreshCloseBaselineOnOpen() {
    if (
      selectedDatesChanged(selectedDatesAtOpen, engine?.selectedDates || [])
    ) {
      dateStrAtOpen = currentDateStr();
    } else {
      snapshotCloseBaseline();
    }
  }

  /**
   * An event's dates are copies: the calendar edits its own array and
   * dates in place on the next pick, which would rewrite a detail a
   * listener kept.
   */
  function buildCalendarDetail() {
    const dates = engine?.selectedDates || [];
    return {
      selectedDates: dates.map((date) => new Date(date)),
      dateStr: currentDateStr(),
    };
  }

  /** Dispatches `change` with the calendar's selection. */
  function reportChange() {
    const detail = buildCalendarDetail();
    syncRangeValues();
    syncSelectedDatesFromCalendar();
    reportedDateStr = detail.dateStr;
    return dispatch("change", detail);
  }

  /**
   * The calendar says why it closed, except after a pick: a changed
   * selection is then a `select`, anything else an outside click.
   * Deferred so range values are in sync.
   *
   * @param {import("./calendar.js").CalendarCloseReason} [reason]
   */
  function dispatchDeferredClose(reason) {
    if (!engine) return;

    const detail = buildCalendarDetail();
    syncRangeValues();
    // Leaving a range after its first pick empties it.
    syncSelectedDatesFromCalendar();

    const selectionChanged =
      selectedDatesChanged(selectedDatesAtOpen, detail.selectedDates) ||
      dateStrChanged(dateStrAtOpen, detail.dateStr);
    const trigger = reason ?? (selectionChanged ? "select" : "outside-click");
    dispatch("close", { ...detail, trigger });
  }

  function attachFixedRepositionListeners() {
    if (!engine || detachReposition) return;
    // Repositioning reads the calendar's children and the input's rect, so
    // coalesce to one pass per frame. Capture catches scroll on any ancestor;
    // passive tells the browser the handler never blocks scrolling.
    const reposition = rafThrottle(() => {
      if (engine) positionCalendarFixed(engine);
    });
    const unlisteners = [
      addPooledListener("scroll", reposition, { capture: true, passive: true }),
      addPooledListener("resize", reposition, { passive: true }),
    ];
    detachReposition = () => {
      for (const unlisten of unlisteners) unlisten();
      reposition.cancel();
      detachReposition = null;
    };
  }

  /**
   * @type {(data: { id: string; labelText: string }) => void}
   */
  function add(data) {
    inputs.update((_) => [
      ..._,
      {
        readonly: false,
        disabled: false,
        invalid: false,
        warn: false,
        ...data,
      },
    ]);
  }

  /**
   * @param {string} id
   * @param {Record<string, unknown>} patch
   */
  function updateInput(id, patch) {
    inputs.update((_) =>
      _.map((input) => (input.id === id ? { ...input, ...patch } : input)),
    );
  }

  /**
   * @type {(id: string, readonly: boolean) => void}
   */
  function setReadonly(id, readonly) {
    updateInput(id, { readonly });
  }

  /**
   * @type {(id: string, disabled: boolean) => void}
   */
  function setDisabled(id, disabled) {
    updateInput(id, { disabled });
  }

  /**
   * @type {(id: string, invalid: boolean, warn: boolean) => void}
   */
  function setValidation(id, invalid, warn) {
    updateInput(id, { invalid, warn });
  }

  /**
   * @type {(data: { id: string; ref: HTMLInputElement }) => void}
   */
  function declareRef({ id, ref }) {
    if ($inputIds.indexOf(id) === 0) {
      inputRef = ref;
    } else {
      inputRefTo = ref;
    }
  }

  /**
   * `fromCalendar` marks the native `change` the calendar fires after its
   * `onChange`, which has already dispatched `change`. Any other one is for
   * the calendar to read, which reports a new date itself.
   * @type {(data: { type: "input" | "change"; value: string; input: HTMLInputElement; fromCalendar?: boolean }) => void}
   */
  function updateValue({ type, value, input, fromCalendar }) {
    if (engine && type === "change" && !fromCalendar) {
      engine.commitIfEdited(input);
      if (
        reportedDateStr === undefined ||
        dateStrChanged(reportedDateStr, currentDateStr())
      ) {
        reportChange();
      }
      return;
    }

    if ((!engine && type === "input") || type === "change") {
      inputValue.set(engine?.unreadValue(input) ?? value);
    }

    if (fromCalendar) return;

    if (type === "change") dispatch("change", value);
  }

  /**
   * Whether a range start is pending with `minRangeDays` or `maxRangeDays`
   * set, so some days are blocked.
   *
   * @param {{ selectedDates: Date[] }} instance
   */
  function hasPendingRangeWindow(instance) {
    return (
      $range &&
      instance.selectedDates.length === 1 &&
      (minRangeDays != null || maxRangeDays != null)
    );
  }

  /**
   * While a range start is pending, whether `date` would make the range
   * shorter than `minRangeDays` or longer than `maxRangeDays`. Reads the
   * current props on every call; the calendar asks as it rebuilds the grid
   * right after the start is picked.
   *
   * @param {Date} date
   * @param {{ selectedDates: Date[] }} instance
   */
  function isOutsideRangeWindow(date, instance) {
    if (!hasPendingRangeWindow(instance)) return false;
    const [start] = instance.selectedDates;
    // Both are local midnight; rounding absorbs a daylight-saving hour.
    const span =
      Math.abs(Math.round((date.getTime() - start.getTime()) / 86_400_000)) + 1;
    return (
      (maxRangeDays != null && span > maxRangeDays) ||
      (minRangeDays != null && span < minRangeDays)
    );
  }

  /**
   * Mirror the calendar's selection into `selectedDates`. The `Date`s are
   * copies: the calendar keeps its own, and a consumer mutating one in place
   * would change the selection without a redraw.
   */
  function syncSelectedDatesFromCalendar() {
    if (!engine) return;
    const next = engine.selectedDates.map((date) => new Date(date));
    if (!sameValue(next, selectedDates)) selectedDates = next;
    prevSelectedDates = [...selectedDates];
  }

  /**
   * Select `selectedDates` in the calendar and write the matching strings.
   * A prop write is not a user change, so nothing is dispatched.
   */
  function applySelectedDates() {
    prevSelectedDates = [...selectedDates];
    // Dates set along with new bounds are checked against those.
    applyOptionIfChanged("minDate", minDate);
    applyOptionIfChanged("maxDate", maxDate);
    /** @type {NonNullable<typeof engine>} */ (engine).setDate(
      [...selectedDates],
      false,
    );
    writeSelectionToValue();
  }

  /**
   * Write the calendar's selection into `value` (or `valueFrom`/`valueTo`),
   * recorded as already applied so `afterUpdate` does not parse it back.
   * The props are assigned as well as the stores: Svelte 3/4 drop a store
   * write made by a `$:` block that runs after `$: value = $inputValue`,
   * like the one that calls `initCalendar`.
   */
  function writeSelectionToValue() {
    if ($range) {
      const [from, to] = formatRangeEnds();
      prevValueFrom = from;
      prevValueTo = to;
      inputValueFrom.set(from);
      inputValueTo.set(to);
      valueFrom = from;
      valueTo = to;
    } else {
      prevValue = formatSelectedDates();
      inputValue.set(prevValue);
      value = prevValue;
    }
  }

  /**
   * Opens or closes the calendar to match the `open` prop. A close through
   * the prop reports the `"programmatic"` trigger, like Modal's.
   */
  function applyOpenProp() {
    if (!engine || inline || open === calendarOpen) return;
    if (open) {
      if ($readonlyAny || $disabledAny) return;
      engine.open();
    } else {
      engine.close("programmatic");
    }
  }

  /**
   * Empties the selection (both ends in range mode), then returns focus to
   * the input, which opens the calendar the same way a click would.
   */
  function clear() {
    if ($readonlyAny || $disabledAny) return;
    if (engine) {
      // Fires `onChange`, which dispatches `change` like clearing by hand.
      engine.clear();
      if ($range) {
        inputValueFrom.set("");
        inputValueTo.set("");
      } else {
        inputValue.set("");
      }
    } else {
      inputValue.set("");
      dispatch("change", "");
    }
    dispatch("clear");
    (engine?.altInput ?? inputRef)?.focus();
  }

  function clearFromCode() {
    engine?.clear(false);
    writeSelectionToValue();
    syncSelectedDatesFromCalendar();
  }

  /**
   * Focus alone opens the calendar, which would cover the text that a press
   * on it has just changed.
   *
   * @type {(input: HTMLInputElement) => void}
   */
  function focusWithoutOpening(input) {
    engine?.set("clickOpens", false);
    input.focus();
    engine?.set("clickOpens", interactive.clickOpens);
  }

  // A reset restores the inputs without an event and leaves the calendar
  // alone. Read the DOM, since a parent may have changed the value after mount.
  function handleFormReset() {
    if ($range) {
      const nextFrom = inputRef?.value ?? "";
      const nextTo = inputRefTo?.value ?? "";
      inputValueFrom.set(nextFrom);
      inputValueTo.set(nextTo);
      // Pre-set so afterUpdate's own diff doesn't fire a second, redundant
      // calendar.setDate right after this one.
      prevValueFrom = nextFrom;
      prevValueTo = nextTo;
      if (engine) engine.setDate([nextFrom, nextTo]);
      syncSelectedDatesFromCalendar();
      return;
    }

    // With `displayFormat` the named input is hidden, and a reset skips
    // hidden inputs, so read the visible one.
    const next = engine?.altInput
      ? engine.altInput.value
      : (inputRef?.value ?? "");
    inputValue.set(next);
    prevValue = next;
    if (engine) engine.setDate(next);
    syncSelectedDatesFromCalendar();
  }

  /**
   * A date as the field shows it, for the message on text that isn't one.
   * @type {() => string}
   */
  function formatExample() {
    const date = new Date(new Date().getFullYear(), 11, 24);
    const format = (usesDisplayFormat && displayFormat) || dateFormat;
    return engine
      ? engine.formatDate(date, format)
      : formatWithTokens(date, format, getCalendarLocale(effectiveLocale));
  }

  /** @param {NonNullable<import("./calendar.js").UnreadText["closed"]>} closed */
  function describeClosed(closed) {
    if ("next" in closed) {
      const { reason, next } = closed;
      return disabledDateText(
        reason,
        next && freeInWords(next, datePickerType, effectiveLocale),
      );
    }
    const { min, max } = closed;
    return dateLimitsText(
      min && limitInWords(min, datePickerType, effectiveLocale),
      max && limitInWords(max, datePickerType, effectiveLocale),
    );
  }

  /** @type {(input: HTMLInputElement, message: string) => void} */
  function setFieldError(input, message) {
    (engine?.altInput ?? input).setCustomValidity(message);
  }

  /**
   * @type {() => void}
   */
  function openCalendar() {
    engine?.open();
  }

  /**
   * The calendar sets `todayDateElem` even when today is disabled, which
   * can't take focus. Same test as the calendar's own `isInView`, against
   * the whole container so month and year cells count.
   *
   * @param {HTMLElement | undefined} elem
   */
  function isFocusableDay(elem) {
    return (
      !!elem &&
      /** @type {NonNullable<typeof engine>} */ (
        engine
      ).calendarContainer.contains(elem) &&
      !elem.classList.contains("bx--date-picker__day--hidden") &&
      !elem.classList.contains("bx--date-picker__day--disabled") &&
      !elem.classList.contains("bx--date-picker__grid-cell--disabled")
    );
  }

  /**
   * Returns `false` when there is no calendar to focus (simple mode, or a
   * failed or pending calendar init).
   * @type {() => boolean}
   */
  function focusCalendar() {
    if (!engine) return false;
    // Escape (or programmatic close) leaves the calendar in the DOM but
    // hidden via CSS, so focusing its elements is a no-op unless it's
    // reopened first.
    if (!engine.isOpen) {
      engine.open();
    }
    (
      [engine.selectedDateElem, engine.todayDateElem].find(isFocusableDay) ||
      engine.calendarContainer.querySelector(
        ".bx--date-picker__day[tabindex]:not([aria-disabled])",
      ) ||
      engine.calendarContainer.querySelector(
        ".bx--date-picker__day[tabindex], .bx--date-picker__grid-cell[tabindex]",
      ) ||
      engine.calendarContainer
    ).focus();
    return true;
  }

  createIdScope(id);
  setContext("carbon:DatePicker", {
    range,
    multiple,
    inputValue,
    inputValueFrom,
    inputValueTo,
    inputIds,
    hasCalendar,
    dateFormat: sharedDateFormat,
    locale: sharedLocale,
    conjunction: sharedConjunction,
    unreadFields,
    formatExample,
    setFieldError,
    clearable: sharedClearable,
    clearButtonLabelText: sharedClearButtonLabelText,
    clear,
    readBack: sharedReadBack,
    focusWithoutOpening,
    isFluid: sharedFluid,
    add,
    setReadonly,
    setDisabled,
    setValidation,
    declareRef,
    updateValue,
    handleFormReset,
    openCalendar,
    focusCalendar,
  });

  /**
   * @param {string} optionKey
   * @param {unknown} value
   */
  function applyOptionIfChanged(optionKey, value) {
    if (!sameValue(prevAppliedOptions[optionKey], value)) {
      /** @type {NonNullable<typeof engine>} */ (engine).set(optionKey, value);
      prevAppliedOptions[optionKey] = value;
    }
  }

  /** Track each prop with its own `prev*` reference, so clearing one back
   * to `[]` restores the "no rule" state exactly once. */
  function applyDisabledDates() {
    if (sameValue(disabledDates, prevDisabledDates)) return;
    prevDisabledDates = [...disabledDates];
    rulesEpoch += 1;
    /** @type {NonNullable<typeof engine>} */ (engine).set(
      "disable",
      disabledDates,
    );
  }

  function applyEnabledDates() {
    if (sameValue(enabledDates, prevEnabledDates)) return;
    prevEnabledDates = [...enabledDates];
    // An empty `enable` array would enable nothing; `undefined` is no rule.
    /** @type {NonNullable<typeof engine>} */ (engine).set(
      "enable",
      enabledDates.length > 0 ? enabledDates : undefined,
    );
  }

  /**
   * Parses `initialMonth` with the active `dateFormat`, the same parsing
   * `minDate` / `maxDate` use, and clamps it into the calendar's resolved
   * bounds so the view never lands on a fully disabled month.
   * @returns {Date | null}
   */
  function resolveInitialMonth() {
    if (initialMonth == null) return null;
    const parsed = /** @type {NonNullable<typeof engine>} */ (engine).parseDate(
      initialMonth,
      dateFormat,
    );
    if (!parsed) return null;

    const { minDate: resolvedMinDate, maxDate: resolvedMaxDate } =
      /** @type {NonNullable<typeof engine>} */ (engine).config;
    let view = parsed;
    if (resolvedMaxDate && monthValue(view) > monthValue(resolvedMaxDate)) {
      view = resolvedMaxDate;
    }
    if (resolvedMinDate && monthValue(view) < monthValue(resolvedMinDate)) {
      view = resolvedMinDate;
    }
    return new Date(view.getFullYear(), view.getMonth(), 1);
  }

  /**
   * Moves the calendar's visible month to `initialMonth` while there is no
   * selection.
   */
  function applyInitialMonth() {
    if (!engine || engine.selectedDates.length > 0) return;
    if (GRID_MODES.has($mode)) return;
    const target = resolveInitialMonth();
    if (!target) return;
    engine.jumpToDate(target, false);
  }

  /**
   * New bounds make the calendar drop the selected dates they exclude and
   * rewrite the input, without an event. A prop write is not a user change,
   * so mirror the result without dispatching `change`.
   */
  function applyBounds() {
    if (
      !engine ||
      (sameValue(prevAppliedOptions.minDate, minDate) &&
        sameValue(prevAppliedOptions.maxDate, maxDate))
    ) {
      return;
    }
    const selectionCount = engine.selectedDates.length;
    // A value set along with the bounds isn't in the calendar yet.
    // `afterUpdate` puts it there, so don't write over it.
    const [from, to] = $range ? formatRangeEnds() : [formatSelectedDates()];
    const isNew = $range
      ? {
          from: $inputValueFrom !== prevValueFrom && $inputValueFrom !== from,
          to: $inputValueTo !== prevValueTo && $inputValueTo !== to,
        }
      : { from: $inputValue !== prevValue && $inputValue !== from, to: false };
    applyOptionIfChanged("minDate", minDate);
    applyOptionIfChanged("maxDate", maxDate);
    if (engine.selectedDates.length === selectionCount) return;
    if (!isNew.from && !isNew.to) {
      writeSelectionToValue();
      syncSelectedDatesFromCalendar();
    } else if ($range) {
      const [nextFrom, nextTo] = formatRangeEnds();
      if (!isNew.from) inputValueFrom.set((valueFrom = nextFrom));
      if (!isNew.to) inputValueTo.set((valueTo = nextTo));
    }
  }

  /** @param {Record<string, unknown>} options */
  async function initCalendar(options) {
    if (engine) {
      applyBounds();
      applyOptionIfChanged("locale", effectiveLocale);
      applyOptionIfChanged("firstDayOfWeek", effectiveFirstDay);
      applyOptionIfChanged("dateFormat", dateFormat);
      applyDisabledDates();
      applyEnabledDates();
      return;
    }

    // Creation is async. A second reactive run before it resolves would build
    // a second calendar on the same input. A failed init is not retried
    // either, since every retry would log the same error again.
    if (creating) {
      pendingOptions = options;
      return;
    }
    if (creationFailed) return;
    creating = true;
    const epoch = calendarEpoch;

    // Auto-detect a top-layer ancestor (native dialog or open popover) so the
    // calendar can participate in its top layer instead of being clipped behind
    // the backdrop. Computed at creation time — appendTo cannot change after.
    topLayerAncestor = getTopLayerAncestor(datePickerRef);
    calendarUsesFixedPositioning = effectivePortalMenu && !!topLayerAncestor;

    let created = null;
    try {
      created = await createCalendar({
        options: {
          ...options,
          ...(effectivePortalMenu
            ? {
                static: false,
                ...(topLayerAncestor && {
                  appendTo: topLayerAncestor,
                  position: positionCalendarFixed,
                }),
              }
            : { appendTo: datePickerRef }),
          // An empty `value` leaves the calendar without a selection.
          ...($inputValue !== "" && { defaultDate: $inputValue }),
          mode: /** @type {import("./calendar.js").CalendarMode} */ ($mode),
          rtl: isRtl,
          /** @type {import("./calendar.js").CalendarOptions["onUnread"]} */
          onUnread: (field, unread) => {
            const next = unread && {
              ...unread,
              closedText: unread.closed && describeClosed(unread.closed),
            };
            unreadFields.update(([from, to]) =>
              field === inputRefTo ? [from, next] : [next, to],
            );
          },
          /** @type {import("./calendar.js").CalendarOptions["onNavigate"]} */
          onNavigate: (month) => {
            shownMonth = month;
          },
        },
        base: /** @type {HTMLInputElement} */ (inputRef),
        input: inputRefTo,
        isDayBlocked: isOutsideRangeWindow,
        dispatch: (event, eventDetail) => {
          if (event === "error" || event === "view") {
            return dispatch(event, eventDetail);
          }
          if (event === "open") {
            calendarOpen = true;
            open = true;
            refreshCloseBaselineOnOpen();
            fitMonths(engine, months, weekNumbers);
            applyInitialMonth();
            portalIfClipped();
          } else if (event === "close") {
            calendarOpen = false;
            open = false;
            if (calendarUsesFixedPositioning) detachReposition?.();
            if (portalWhenClipped) unportal();
            const reason =
              /** @type {import("./calendar.js").CalendarCloseReason | undefined} */ (
                eventDetail
              );
            queueMicrotask(() => dispatchDeferredClose(reason));
            return;
          }
          if (calendarUsesFixedPositioning && event === "open")
            attachFixedRepositionListeners();
          if (event === "change") return reportChange();
          const detail = buildCalendarDetail();
          syncRangeValues();
          return dispatch(event, detail);
        },
      });
    } finally {
      creating = false;
    }
    // `recreateCalendar()` ran while this instance was being built, so it
    // belongs to the previous `datePickerType`. Discard it and start over.
    if (epoch !== calendarEpoch) {
      created?.destroy();
      const latestOptions = pendingOptions;
      pendingOptions = null;
      if (latestOptions) initCalendar(latestOptions);
      return;
    }
    pendingOptions = null;
    engine = created;
    creationFailed = !engine;
    if (!engine) return;
    // Record what the calendar was created with, then apply only what
    // changed in the meantime. Seeding this (rather than leaving it empty)
    // also keeps the first post-creation reactive run from treating
    // unchanged `minDate` / `maxDate` as newly changed; re-setting either
    // runs the calendar's `jumpToDate()` (no selection means "jump to
    // today"), which would otherwise silently yank the view away from
    // `initialMonth`.
    prevAppliedOptions = { ...options };
    initCalendar(options);

    const stringValueEmpty = $range
      ? $inputValueFrom === "" && $inputValueTo === ""
      : $inputValue === "";
    if (stringValueEmpty && selectedDates.length > 0) {
      applySelectedDates();
    } else {
      syncSelectedDatesFromCalendar();
    }
    snapshotCloseBaseline();
    applyInitialMonth();
    if (open) applyOpenProp();
    engine?.calendarContainer?.setAttribute(
      "role",
      inline ? "group" : "dialog",
    );
    engine.calendarContainer?.addEventListener(
      "keydown",
      handleCalendarKeydown,
      { capture: true },
    );
  }

  /**
   * A redraw while the calendar stays open drops focus on the page, so put it
   * back on the same date. This runs in the capture phase, before the
   * calendar's handler, and browsers run microtasks between listeners, so
   * wait a task rather than a `tick()`.
   *
   * @param {KeyboardEvent} event
   */
  function handleCalendarKeydown(event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    if (!engine?.isOpen) return;
    const time =
      /** @type {Partial<import("./calendar.js").DayElement> | null} */ (
        event.target
      )?.dateObj?.getTime();
    if (time === undefined) return;
    setTimeout(() => {
      if (!engine?.isOpen) return;
      if (engine.calendarContainer.contains(document.activeElement)) return;
      const day = [
        ...engine.calendarContainer.querySelectorAll(
          ".bx--date-picker__day, .bx--date-picker__grid-cell",
        ),
      ].find(
        (el) =>
          /** @type {import("./calendar.js").DayElement} */ (
            el
          ).dateObj?.getTime() === time &&
          isFocusableDay(/** @type {HTMLElement} */ (el)),
      );
      /** @type {HTMLElement | undefined} */ (day)?.focus();
    });
  }

  function destroyCalendar() {
    detachReposition?.();
    if (!engine) return;
    engine.calendarContainer?.removeEventListener(
      "keydown",
      handleCalendarKeydown,
      { capture: true },
    );
    engine.destroy();
    engine = null;
    calendarOpen = false;
  }

  /**
   * The calendar reads `mode` once, at creation, so options like these need
   * a new instance. The init block below builds it.
   */
  function recreateCalendar() {
    destroyCalendar();
    creationFailed = false;
    prevAppliedOptions = {};
    unreadFields.set([undefined, undefined]);
    calendarEpoch += 1;
  }

  onMount(() => () => {
    fitMonthsOnResize(false);
    destroyCalendar();
  });

  afterUpdate(() => {
    if (engine) {
      if ($range) {
        if (
          ($inputValueFrom !== prevValueFrom ||
            $inputValueTo !== prevValueTo) &&
          isRangePicked($inputValueFrom, $inputValueTo)
        ) {
          // The calendar just picked these ends itself; re-applying them
          // would redraw both months twice for nothing.
          prevValueFrom = $inputValueFrom;
          prevValueTo = $inputValueTo;
          syncSelectedDatesFromCalendar();
        } else if (
          $inputValueFrom !== prevValueFrom ||
          $inputValueTo !== prevValueTo
        ) {
          engine.setDate([$inputValueFrom, $inputValueTo]);
          prevValueFrom = $inputValueFrom;
          prevValueTo = $inputValueTo;

          // `setDate` writes the start input in `dateFormat`; write both
          // back as given, so each input shows its bound value.
          if ($inputValueFrom !== "") {
            /** @type {HTMLInputElement} */ (inputRef).value = $inputValueFrom;
          }
          if ($inputValueTo !== "") {
            /** @type {HTMLInputElement} */ (inputRefTo).value = $inputValueTo;
          }
          syncSelectedDatesFromCalendar();
        }
      } else if ($inputValue !== prevValue) {
        // A value the calendar itself just wrote is already in sync.
        // Re-parsing it would wipe the selection when a custom
        // `formatDate` emits text that `dateFormat` cannot parse.
        if ($inputValue !== formatSelectedDates()) engine.setDate($inputValue);
        syncSelectedDatesFromCalendar();
        prevValue = $inputValue;
      }
    }
  });

  $: sharedDateFormat.set(dateFormat);
  $: effectiveLocale = locale ?? $localeContext.locale ?? "en";
  $: effectiveFirstDay = firstDayOfWeek ?? $localeContext.firstDayOfWeek;
  $: sharedLocale.set(effectiveLocale);
  $: sharedConjunction.set(conjunction);
  // Repaint a pending range's window when the limits change.
  $: if (
    minRangeDays !== prevMinRangeDays ||
    maxRangeDays !== prevMaxRangeDays
  ) {
    prevMinRangeDays = minRangeDays;
    prevMaxRangeDays = maxRangeDays;
    if (engine?.selectedDates.length === 1) engine.redraw();
  }
  $: if (engine && !sameValue(selectedDates, prevSelectedDates)) {
    if (sameValue(selectedDates, engine.selectedDates)) {
      prevSelectedDates = [...selectedDates];
    } else {
      applySelectedDates();
    }
  }
  // Runs only when `open` itself changes; the calendar's own open and close
  // write it too, and then already match.
  $: if (open !== prevOpen) {
    prevOpen = open;
    applyOpenProp();
  }
  $: sharedClearable.set(clearable);
  $: sharedClearButtonLabelText.set(clearButtonLabelText);
  // A format that doesn't say which number is the day, in the input that is
  // typed into. Once built, the calendar says whether the swapped date could
  // be picked.
  $: hasTwoReadings = !displayFormat && hasNumericDayAndMonth(dateFormat);
  $: hasOneDatePerInput =
    datePickerType === "simple" ||
    datePickerType === "single" ||
    datePickerType === "range";
  $: sharedReadBack.set(
    hasOneDatePerInput &&
      ((readBack === "ambiguous" && hasTwoReadings) ||
        (readBack === "always" && hasDay(dateFormat)))
      ? createReadBack({
          dateFormat,
          locale: effectiveLocale,
          parseDate,
          readTyped: engine?.readTyped,
          always: readBack === "always",
          swappable: hasTwoReadings,
          text: readBackText,
          otherText: otherReadingText,
          isEnabled: engine?.isEnabled,
        })
      : null,
  );
  $: inputValue.set(value);
  $: value = $inputValue;
  $: inputValueFrom.set(valueFrom);
  $: valueFrom = $inputValueFrom;
  $: inputValueTo.set(valueTo);
  $: valueTo = $inputValueTo;
  $: if (engine && !sameValue(initialMonth, prevInitialMonth)) {
    prevInitialMonth = initialMonth;
    applyInitialMonth();
  }
  $: fitMonths(engine, months, weekNumbers);
  $: fitMonthsOnResize(!!engine && months > 1 && (calendarOpen || inline));
  $: interactionBlocked = $readonlyAny || $disabledAny;
  // A range writes to two inputs, and the calendar has no alt input for
  // the second.
  $: usesDisplayFormat = !!displayFormat && datePickerType !== "range";
  // The calendar only creates its `altInput` at init, so turning the feature on
  // or off needs a new instance. A format change just repaints.
  $: if (usesDisplayFormat !== prevUsesDisplayFormat) {
    prevUsesDisplayFormat = usesDisplayFormat;
    prevDisplayFormat = displayFormat;
    recreateCalendar();
  } else if (usesDisplayFormat && displayFormat !== prevDisplayFormat) {
    prevDisplayFormat = displayFormat;
    if (engine) {
      engine.set("altFormat", displayFormat);
      engine.setDate(engine.selectedDates, false);
    }
  }
  $: if ($hasCalendar) {
    for (const message of getPropWarnings({
      datePickerType,
      months,
      anchor,
      portalled: effectivePortalMenu,
    })) {
      reportOnce(message);
    }
  }
  $: if (short) {
    const message = getShortWarning(datePickerType);
    if (message) reportOnce(message);
  }
  // An inline calendar, the week number column and the button of
  // `monthSelect` are built at creation only.
  $: if (
    monthSelect !== prevMonthSelect ||
    inline !== prevInline ||
    weekNumbers !== prevWeekNumbers
  ) {
    prevMonthSelect = monthSelect;
    prevInline = inline;
    prevWeekNumbers = weekNumbers;
    recreateCalendar();
  }
  $: if (datePickerType !== prevDatePickerType) {
    prevDatePickerType = datePickerType;
    mode.set(datePickerType);
    recreateCalendar();
  }
  $: if ($hasCalendar && inputRef && calendarEpoch >= 0) {
    initCalendar({
      dateFormat,
      locale: effectiveLocale,
      maxDate,
      minDate,
      // default to static: true so the
      // date picker works inside a modal
      static: true,
      ...propOptions,
      showMonths: fittingMonths(months, weekNumbers),
      // The range calendar strips the `readonly` attribute when
      // `allowInput` is true, so read-only wins over `allowInput`.
      ...interactive,
      ...(disabledDates.length > 0 && { disable: disabledDates }),
      ...(enabledDates.length > 0 && { enable: enabledDates }),
      ...(usesDisplayFormat && { altInput: true, altFormat: displayFormat }),
      ...(inline && { inline: true }),
      ...(weekNumbers && { weekNumbers: true }),
      ...(monthSelect && { monthSelect: true }),
      ...(effectiveFirstDay !== undefined && {
        firstDayOfWeek: effectiveFirstDay,
      }),
    }).catch((error) => {
      console.error(error);
    });
  }
  const POSITION_DIRECTION = { auto: "auto", bottom: "below", top: "above" };

  // Engine options that come from props: primitives, functions, elements,
  // and one flat array (`keepOpenFor`), so `sameValue` never recurses.
  $: propOptions = {
    closeOnSelect,
    parseDate,
    parseText,
    formatDate,
    conjunction,
    shorthandCurrentMonth: monthLabel === "short",
    position:
      direction === "auto" && align === "start"
        ? "auto"
        : `${POSITION_DIRECTION[direction]} ${align}`,
    positionElement: anchor,
    allowInvalidPreload: keepOutOfRangeValue,
    animate,
    // Clicks and focus anywhere in the picker, its label included, stay
    // inside, as they do for DatePicker's own outside-click check.
    ignoredFocusElements: datePickerRef
      ? [datePickerRef, ...keepOpenFor]
      : keepOpenFor,
    dayDescription,
    dayNote,
    dayClass,
    prevLabel: previousLabelText,
    nextLabel: nextLabelText,
  };
  $: calendarLabel =
    calendarLabelText ??
    `Choose a ${GRID_MODES.has(datePickerType) ? datePickerType : "date"}`;
  $: engine?.calendarContainer.setAttribute("aria-label", calendarLabel);

  $: if (engine) {
    for (const [option, value] of Object.entries(propOptions)) {
      applyOptionIfChanged(option, value);
    }
  }

  // The line below the days. It is there for as long as a rule has a reason,
  // so the calendar keeps its height.
  /** @type {Date | undefined} */
  let shownMonth;
  /** @type {Date | undefined} */
  let hoveredDay;
  /** @type {Date | undefined} */
  let focusedDay;
  $: hasReasons =
    enabledDates.length === 0 &&
    disabledDates.some((rule) => isObjectRule(rule) && !!rule.reason);
  $: hasDayLine =
    DAY_MODES.has(datePickerType) && (hasReasons || dayNote !== undefined);
  $: lineDay = hoveredDay ?? focusedDay ?? selectedDates[0];
  $: lineText =
    hasDayLine && lineDay
      ? describeDay(engine, lineDay, [
          dayNote,
          dayDescription,
          effectiveLocale,
          rulesEpoch,
        ])
      : "";
  $: showsToday = (() => {
    if (!engine || !shownMonth) return true;
    const { now, config } = engine;
    const first = monthValue(shownMonth);
    const today = monthValue(now);
    return today >= first && today < first + (config.showMonths ?? 1);
  })();

  /**
   * @param {typeof engine} instance
   * @param {Date} date
   * @param {unknown[]} _changes
   */
  function describeDay(instance, date, _changes) {
    const closed = instance?.closedBy(date);
    if (!closed) {
      return instance?.noteOf(date)?.text ?? dayDescription?.(date) ?? "";
    }
    const { reason, from, to } = closed;
    return from && to && dayTime(from) !== dayTime(to)
      ? `${reason}, ${daysInWords(from, to, effectiveLocale)}`
      : reason;
  }

  /** @param {Date} date */
  const dayTime = (date) => new Date(date).setHours(0, 0, 0, 0);

  $: shortcuts =
    engine && datePickerType === "single"
      ? resolvePresets(
          engine,
          presets,
          minDate,
          maxDate,
          rulesEpoch,
          calendarOpen,
        )
      : [];

  /**
   * @param {NonNullable<typeof engine>} instance
   * @param {typeof presets} list
   * @param {unknown[]} _changes
   */
  function resolvePresets(instance, list, ..._changes) {
    const today = new Date(new Date().setHours(0, 0, 0, 0));
    return list.map(({ label, value, disabled }) => {
      const date = typeof value === "function" ? value({ today }) : value;
      return { label, date, disabled: disabled || !instance.isEnabled(date) };
    });
  }

  /** @param {Date} date */
  function pickPreset(date) {
    if (!engine) return;
    engine.setDate(date, true);
    if (!closeOnSelect || inline) return;
    // Before the close: an input that takes focus opens the calendar.
    (engine.altInput ?? inputRef)?.focus();
    engine.close();
  }

  function goToToday() {
    if (!engine) return;
    engine.jumpToDate(engine.now, true);
    const today = engine.todayDateElem;
    // Its button goes away, so the focus needs a new place.
    (today?.tabIndex === -1 && today.hasAttribute("tabindex")
      ? today
      : engine.calendarContainer
    ).focus();
  }

  /**
   * Keeps a part Svelte draws at the end of the calendar, which the engine
   * builds, and follows the day under the pointer and the focus.
   * @type {import("svelte/action").Action<HTMLElement, HTMLElement | undefined>}
   */
  function inCalendar(node, initial) {
    /** @type {HTMLElement | undefined} */
    let container;
    /** @param {Event} event */
    const dayOf = (event) =>
      /** @type {import("./calendar.js").DayElement | null | undefined} */ (
        /** @type {Element} */ (event.target).closest?.(".bx--date-picker__day")
      )?.dateObj;
    /** @type {Array<[string, (event: Event) => void]>} */
    const listeners = [
      ["mouseover", (event) => (hoveredDay = dayOf(event) ?? hoveredDay)],
      ["mouseleave", () => (hoveredDay = undefined)],
      [
        "focusin",
        (event) => {
          focusedDay = dayOf(event);
          if (focusedDay) hoveredDay = undefined;
        },
      ],
      ["focusout", () => (focusedDay = undefined)],
    ];
    /** @param {HTMLElement | undefined} next */
    function update(next) {
      if (next === container) return;
      destroy();
      container = next;
      if (!container) return;
      container.append(node);
      container.classList.add("bx--date-picker__calendar--footer");
      for (const [type, listener] of listeners) {
        container.addEventListener(type, listener);
      }
    }
    function destroy() {
      if (!container) return;
      container.classList.remove("bx--date-picker__calendar--footer");
      for (const [type, listener] of listeners) {
        container.removeEventListener(type, listener);
      }
    }
    update(initial);
    return { update, destroy };
  }

  // Read-only turns both off. Otherwise `allowInput` decides, so
  // calendar-only selection survives.
  $: interactive = {
    clickOpens: !$readonlyAny,
    allowInput: !$readonlyAny && allowInput,
    inert: interactionBlocked,
  };
  // Each `calendar.set` rebuilds the day grid, so only apply a real change.
  // The calendar is created with these values already.
  $: if (engine) {
    applyOptionIfChanged("clickOpens", interactive.clickOpens);
    applyOptionIfChanged("allowInput", interactive.allowInput);
    applyOptionIfChanged("inert", interactive.inert);
    // A disabled or read-only input can't open the calendar, so one that
    // turns so while open closes it.
    if (interactionBlocked && engine.isOpen) engine.close();
  }
</script>

<div
  class:bx--form-item={true}
  class:bx--form-item--fit={!fullWidth && !isFluid}
  class:bx--date-picker--fluid={isFluid}
  class:bx--date-picker--fluid--neutral={fluidNeutral}
  class:bx--date-picker--fluid--invalid={isFluid && $invalidAny}
  class:bx--date-picker--fluid--warn={isFluid && $warnAny}
  class:bx--date-picker--fluid--readonly={isFluid && $readonlyAny}
  {...$$restProps}
  on:click
  on:mouseover
  on:mouseenter
  on:mouseleave
>
  <div
    bind:this={datePickerRef}
    {id}
    class:bx--date-picker={true}
    class:bx--date-picker--short={short}
    class:bx--date-picker--full-width={fullWidth || inInputGroup}
    class:bx--date-picker--simple={datePickerType === "simple"}
    class:bx--date-picker--single={datePickerType === "single" ||
      datePickerType === "month" ||
      datePickerType === "quarter" ||
      datePickerType === "year" ||
      datePickerType === "week" ||
      datePickerType === "multiple"}
    class:bx--date-picker--range={datePickerType === "range"}
    class:bx--date-picker--inline={inline && $hasCalendar}
  >
    <slot />
    {#if engine && (hasDayLine || shortcuts.length > 0)}
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <div
        use:inCalendar={engine.calendarContainer}
        class:bx--date-picker__footer={true}
        on:keydown={(event) => {
          // The calendar takes Enter as a pick.
          if (event.key === "Enter") event.stopPropagation();
        }}
      >
        {#if hasDayLine}
          <div class:bx--date-picker__day-line={true}>
            {#if !showsToday && shortcuts.length === 0}
              <button
                type="button"
                class:bx--date-picker__footer-button={true}
                disabled={interactionBlocked}
                on:click={goToToday}
              >
                {todayText}
              </button>
            {/if}
            <!-- The day's own name has the same text. -->
            <span
              class:bx--date-picker__day-line-text={true}
              aria-hidden="true"
            >
              {#if lineText}
                <slot name="note" date={lineDay} note={lineText}
                  >{lineText}</slot
                >
              {/if}
            </span>
          </div>
        {/if}
        {#if shortcuts.length > 0}
          <div
            role="group"
            aria-label={presetsLabelText}
            class:bx--date-picker__presets={true}
          >
            {#each shortcuts as { label, date, disabled } (label)}
              <button
                type="button"
                class:bx--date-picker__footer-button={true}
                disabled={disabled || interactionBlocked}
                on:click={() => pickPreset(date)}
              >
                {label}
              </button>
            {/each}
          </div>
        {/if}
      </div>
    {/if}
  </div>
</div>
