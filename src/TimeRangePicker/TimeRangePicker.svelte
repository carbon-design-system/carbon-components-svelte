<script>
  /**
   * @typedef {import("../utils/time-range.js").TimeRangeValue} TimeRangeValue
   * @typedef {import("../utils/time-range.js").TimeRangePreset} TimeRangePreset
   * @typedef {import("../utils/time-range.js").TimeRangeProblem} TimeRangeProblem
   * @typedef {"quickRanges" | "customRange" | "from" | "to" | "boundHelp" | "changeTimeZone" | "timeZone" | "apply" | "previous" | "next" | "zoomOut" | "refresh" | "refreshNow" | "refreshOff" | "paused" | "invalidFrom" | "invalidTo" | "order" | "beforeMin" | "afterMax" | "tooLong" | "tooShort"} TimeRangePickerTranslationId
   * @typedef {object} TimeRangeRangeTextContext
   * @property {TimeRangePreset[]} ranges
   * @property {string} locale
   * @property {string} timeZone
   * @property {number | undefined} now
   * @property {number} weekStart
   * @property {"h12" | "h23"} hourCycle
   * @property {boolean} offset
   * @typedef {object} TimeRangeChangeDetail
   * @property {TimeRangeValue} value
   * @property {string} timeZone
   * @property {Date} start
   * @property {Date} end
   * @property {"preset" | "apply" | "step" | "zoom"} trigger
   * @typedef {object} TimeRangeRefreshDetail
   * @property {TimeRangeValue} value
   * @property {string} timeZone
   * @property {Date} start
   * @property {Date} end
   * @property {"interval" | "button" | "visible"} trigger
   */

  /**
   * Fires before the range is written. Call `preventDefault()` to keep the
   * value as it was; the panel stays open.
   * @event {TimeRangeChangeDetail} change
   * @event {TimeRangeRefreshDetail} refresh
   * @event open
   * @event close
   */

  /**
   * @restProps {div}
   */

  /**
   * The range: `{ from, to }`, each an absolute instant
   * (`"2026-11-06T14:00:00.000Z"`) or a relative expression (`"now-15m"`,
   * `"now/d"`). A relative range stays relative, so it can be saved or
   * shared as "last 15 minutes". Use `resolveRange` for the instants.
   * @type {TimeRangeValue}
   * @bindable writable
   */
  export let value = { from: "now-15m", to: "now" };

  /**
   * The IANA time zone the range is read and shown in, such as
   * `"Europe/Berlin"`. Left unset, it is the browser's, found after mount;
   * the server and the first render use `"UTC"`. Set it on the server and
   * the browser alike when the range is absolute.
   * @type {string | undefined}
   * @bindable writable
   */
  export let timeZone = undefined;

  /**
   * Seconds between `refresh` events, or `0` for none. Events stop while the
   * tab is hidden, and for a range in the past, which doesn't change.
   * Needs `refresh="auto"`.
   * @bindable writable
   */
  export let refreshInterval = 0;

  /**
   * What the refresh control offers: `"none"`, a refresh button, or `"auto"`
   * for a menu that says how often to refresh.
   * @type {"none" | "button" | "auto"}
   */
  export let refresh = "none";

  /**
   * The intervals the refresh menu lists, in seconds.
   * @type {number[]}
   */
  export let refreshIntervals = [10, 60, 300];

  /**
   * The quick ranges, which apply at once. Ranges with the same `group` sit
   * under one heading.
   * @type {TimeRangePreset[]}
   */
  export let ranges = defaultTimeRanges;

  /**
   * The time zones the panel lists. Defaults to every zone the browser knows.
   * @type {ReadonlyArray<string> | undefined}
   */
  export let timeZones = undefined;

  /**
   * Set to `true` to show the back, forward and zoom-out buttons. Back and
   * forward move by half of the range, or by whole days or months when the
   * range is whole days or months. Forward stops at now, and the range
   * follows the clock again.
   */
  export let stepping = false;

  /**
   * The earliest start that can be chosen: a `Date`, a timestamp, an ISO
   * string or a bound such as `"now-30d"`.
   * @type {Date | number | string | undefined}
   */
  export let min = undefined;

  /**
   * The latest end that can be chosen, given as `min` is. Set it after now
   * to let the forward button go there.
   * @type {Date | number | string | undefined}
   */
  export let max = undefined;

  /**
   * The longest range allowed: `"7d"`, `"90m"`, `"3M"`, or a number of
   * milliseconds.
   * @type {string | number | undefined}
   */
  export let maxRange = undefined;

  /**
   * The shortest range allowed, given as `maxRange` is.
   * @type {string | number | undefined}
   */
  export let minRange = undefined;

  /**
   * The instant `now` stands for. Left unset it is the clock. Set it to
   * render the same range on the server and in tests.
   * @type {Date | number | string | undefined}
   */
  export let now = undefined;

  /**
   * A language tag. Sets the month names, the date format and the first
   * day of the week. Never read from the browser, so the server and the
   * browser agree. English when unset.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * First day of the week, 0 (Sunday) to 6, for `now/w`. Defaults to the
   * locale's. Pin it when a shared link must mean the same week everywhere.
   * @type {number | undefined}
   */
  export let weekStart = undefined;

  /**
   * The clock of the times in the trigger. Defaults to the locale's.
   * @type {"h12" | "h23" | undefined}
   */
  export let hourCycle = undefined;

  /**
   * Set to `true` to open the panel.
   * @bindable writable
   */
  export let open = false;

  /**
   * Specify the size of the bar.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /**
   * Set to `true` to use the fluid variant, 64px with the labels inside.
   * Inherited from the parent `FluidForm` context.
   */
  export let fluid = false;

  /**
   * Where the panel opens, as `Popover`'s `align`.
   * @type {"bottom-start" | "bottom" | "bottom-end" | "top-start" | "top" | "top-end"}
   */
  export let align = "bottom-start";

  /** Set to `true` to disable the trigger and the buttons. */
  export let disabled = false;

  /** Names the control. The fluid variant shows it. */
  export let labelText = "Time range";

  /**
   * Override the text of the interface. Unset, it uses
   * `setTranslateContext`, then English. Return `undefined` to keep the
   * English text for an id.
   * @type {(id: TimeRangePickerTranslationId) => string | undefined}
   */
  export let translateWithId = function translateWithId(id) {
    return translate?.(id) ?? defaultTranslations[id];
  };

  /**
   * Default translation ids.
   * @type {{ quickRanges: "quickRanges"; customRange: "customRange"; from: "from"; to: "to"; boundHelp: "boundHelp"; changeTimeZone: "changeTimeZone"; timeZone: "timeZone"; apply: "apply"; previous: "previous"; next: "next"; zoomOut: "zoomOut"; refresh: "refresh"; refreshNow: "refreshNow"; refreshOff: "refreshOff"; paused: "paused"; invalidFrom: "invalidFrom"; invalidTo: "invalidTo"; order: "order"; beforeMin: "beforeMin"; afterMax: "afterMax"; tooLong: "tooLong"; tooShort: "tooShort" }}
   */
  export const translationIds = {
    quickRanges: "quickRanges",
    customRange: "customRange",
    from: "from",
    to: "to",
    boundHelp: "boundHelp",
    changeTimeZone: "changeTimeZone",
    timeZone: "timeZone",
    apply: "apply",
    previous: "previous",
    next: "next",
    zoomOut: "zoomOut",
    refresh: "refresh",
    refreshNow: "refreshNow",
    refreshOff: "refreshOff",
    paused: "paused",
    invalidFrom: "invalidFrom",
    invalidTo: "invalidTo",
    order: "order",
    beforeMin: "beforeMin",
    afterMax: "afterMax",
    tooLong: "tooLong",
    tooShort: "tooShort",
  };

  /**
   * The trigger's text for a range. The default names a quick range, a
   * rolling or calendar range ("Last 15 minutes", "Yesterday") and writes
   * an absolute one as "Nov 6, 09:00 – 12:30 (UTC−5)".
   * @type {(value: TimeRangeValue, context: TimeRangeRangeTextContext) => string}
   */
  export let rangeText = function rangeText(value, context) {
    const preset = context.ranges.find((range) => sameTimeRange(range, value));
    return preset ? preset.text : formatTimeRange(value, context);
  };

  /**
   * The text of a refresh interval, from its seconds: "10 seconds" in the
   * menu, and "10 sec" with `short`, on its button. Defaults to the locale's.
   * @type {(seconds: number, options: { short: boolean; locale: string }) => string}
   */
  export let intervalText = function intervalText(seconds, { short, locale }) {
    const [amount, unit] =
      seconds % 3600 === 0
        ? [seconds / 3600, "hour"]
        : seconds % 60 === 0
          ? [seconds / 60, "minute"]
          : [seconds, "second"];
    return new Intl.NumberFormat(locale, {
      style: "unit",
      unit,
      unitDisplay: short ? "short" : "long",
    }).format(amount);
  };

  /**
   * The line that says whose time the panel's times are in, from the zone's
   * city and its offset now, such as "Berlin" and "UTC+1".
   * @type {(city: string, offset: string) => string}
   */
  export let timeZoneText = function timeZoneText(city, offset) {
    return city === offset
      ? `Times are in ${city}.`
      : `Times are in ${city}, ${offset}.`;
  };

  /**
   * What a screen reader hears when a range is applied.
   * @type {(text: string) => string}
   */
  export let appliedText = function appliedText(text) {
    return `Time range set to ${text}`;
  };

  /**
   * Set an id; inner ids derive from it.
   */
  export let id = useId("time-range-picker");

  /**
   * Obtain a reference to the trigger button.
   * @bindable readonly
   * @type {null | HTMLButtonElement}
   */
  export let ref = null;

  import { createEventDispatcher, getContext, onMount, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import Layer from "../Layer/Layer.svelte";
  import Menu from "../Menu/Menu.svelte";
  import MenuDivider from "../Menu/MenuDivider.svelte";
  import MenuItem from "../Menu/MenuItem.svelte";
  import MenuItemRadioGroup from "../Menu/MenuItemRadioGroup.svelte";
  import Popover from "../Popover/Popover.svelte";
  import TextInput from "../TextInput/TextInput.svelte";
  import TimezonePicker from "../TimezonePicker/TimezonePicker.svelte";
  import { FORM_CONTEXT_KEY } from "../constants/context-keys.js";
  import BuiltinChevronDown from "../icons/ChevronDown.svelte";
  import BuiltinChevronLeft from "../icons/ChevronLeft.svelte";
  import BuiltinChevronRight from "../icons/ChevronRight.svelte";
  import BuiltinRenew from "../icons/Renew.svelte";
  import BuiltinTime from "../icons/Time.svelte";
  import BuiltinZoomOut from "../icons/ZoomOut.svelte";
  import { announce } from "../utils/announcer.js";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { dismiss } from "../utils/dismiss.js";
  import { createOpenCloseDispatcher } from "../utils/dispatch-open-close.js";
  import { holdDuringPress } from "../utils/hold-during-press.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { getDateTimeFormatter } from "../utils/intl-formatter-cache.js";
  import { isOutsideClick } from "../utils/is-outside-click.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { rovingFocus } from "../utils/roving-focus.js";
  import {
    defaultTimeRanges,
    formatAbsoluteRange,
    formatTimeRange,
    normalizeTimeBound,
    parseTimeBound,
    parseTimeRangeText,
    resolveRange,
    sameTimeRange,
    stepRange,
    toDateTimeFields,
    validateRange,
    zoomRange,
  } from "../utils/time-range.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import {
    formatUtcOffset,
    isTimeZone,
    offsetOf,
    resolveWeekStart,
  } from "../utils/zoned-time.js";

  const localeContext = getLocaleContext();

  const {
    ChevronDown = BuiltinChevronDown,
    ChevronLeft = BuiltinChevronLeft,
    ChevronRight = BuiltinChevronRight,
    Renew = BuiltinRenew,
    Time = BuiltinTime,
    ZoomOut = BuiltinZoomOut,
  } = getIconContext();

  const dispatch = createEventDispatcher();
  const notifyOpenChange = createOpenCloseDispatcher(dispatch);
  // The panel's fields, buttons and popover draw their ids from this one.
  createIdScope(id);

  const translate = getTranslateContext();
  const formContext = getContext(FORM_CONTEXT_KEY);

  const defaultTranslations = {
    [translationIds.quickRanges]: "Up to now",
    [translationIds.customRange]: "From and to",
    [translationIds.from]: "From",
    [translationIds.to]: "To",
    [translationIds.boundHelp]: "A date, a time, or now-6h",
    [translationIds.changeTimeZone]: "Change",
    [translationIds.timeZone]: "Time zone",
    [translationIds.apply]: "Apply",
    [translationIds.previous]: "Back",
    [translationIds.next]: "Forward",
    [translationIds.zoomOut]: "Zoom out",
    [translationIds.refresh]: "Refresh",
    [translationIds.refreshNow]: "Refresh now",
    [translationIds.refreshOff]: "Off",
    [translationIds.paused]: "Paused",
    [translationIds.invalidFrom]:
      "Enter a start such as now-2h, now/d or 2026-11-06 09:00.",
    [translationIds.invalidTo]:
      "Enter an end such as now, now/d or 2026-11-06 12:30.",
    [translationIds.order]: "The end must be after the start.",
    [translationIds.beforeMin]: "The start is earlier than this range can go.",
    [translationIds.afterMax]: "The end is later than this range can go.",
    [translationIds.tooLong]: "The range is longer than it can be.",
    [translationIds.tooShort]: "The range is shorter than it can be.",
  };

  $: t = (/** @type {TimeRangePickerTranslationId} */ key) =>
    translateWithId(key) || defaultTranslations[key];

  /** @type {Record<TimeRangeProblem, TimeRangePickerTranslationId>} */
  const PROBLEM_TEXT = {
    "invalid-from": "invalidFrom",
    "invalid-to": "invalidTo",
    order: "order",
    "before-min": "beforeMin",
    "after-max": "afterMax",
    "too-long": "tooLong",
    "too-short": "tooShort",
  };

  /** @type {null | HTMLSpanElement} */
  let rootRef = null;
  /** @type {null | HTMLDivElement} */
  let popoverRef = null;
  /** @type {null | HTMLDivElement} */
  let panelRef = null;
  /** @type {null | HTMLInputElement} */
  let fromRef = null;
  /** @type {null | HTMLInputElement} */
  let toRef = null;
  /** @type {null | HTMLInputElement} */
  let zoneRef = null;
  /** @type {null | HTMLButtonElement | HTMLAnchorElement} */
  let refreshRef = null;

  let mounted = false;
  /**
   * The clock when the range was last read, unset on the server.
   * @type {number | undefined}
   */
  let clock;
  /** @type {string | undefined} */
  let browserZone;
  // The panel's controls are built on the first open and kept.
  let built = false;

  // Naming and description belong on the trigger, which takes focus; the
  // rest go on the wrapper.
  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: wrapperProps,
  } = splitAriaNaming($$restProps));
  $: grouped = stepping || refresh !== "none";
  $: panelId = `${id}-panel`;
  $: effectiveLocale = locale ?? $localeContext.locale ?? "en";
  $: effectiveTimeZone = timeZone ?? $localeContext.timeZone;
  $: zone = pickZone(effectiveTimeZone, browserZone);
  $: effectiveWeekStart =
    weekStart ??
    $localeContext.firstDayOfWeek ??
    resolveWeekStart(effectiveLocale);
  $: fixedNow = now === undefined ? undefined : +new Date(now);
  $: at = fixedNow ?? clock;
  $: clockFormat = hourCycle ?? localeHourCycle(effectiveLocale);
  $: isFluid = fluid || !!formContext?.isFluid;

  /**
   * @param {string} language
   * @returns {"h12" | "h23"}
   */
  function localeHourCycle(language) {
    const { hour12 } = getDateTimeFormatter(language, {
      hour: "numeric",
    }).resolvedOptions();
    return hour12 ? "h12" : "h23";
  }

  /**
   * @param {string | undefined} wanted
   * @param {string | undefined} detected
   */
  function pickZone(wanted, detected) {
    const zone = wanted || detected || "UTC";
    return isTimeZone(zone) ? zone : "UTC";
  }

  function nowMs() {
    return fixedNow ?? Date.now();
  }

  /** @param {string} zoneName */
  function engine(zoneName) {
    return {
      now: nowMs(),
      timeZone: zoneName,
      weekStart: effectiveWeekStart,
    };
  }

  $: textContext = {
    ranges,
    locale: effectiveLocale,
    now: fixedNow,
    weekStart: effectiveWeekStart,
    hourCycle: clockFormat,
  };
  $: triggerText = rangeText(value, {
    ...textContext,
    timeZone: zone,
    offset: zone !== browserZone,
  });
  // A range that moves with the clock also says its times, as last read.
  $: timesText =
    at !== undefined &&
    [value.from, value.to].some(
      (bound) => parseTimeBound(bound)?.kind === "now",
    )
      ? timesOf(
          value,
          at,
          zone,
          effectiveWeekStart,
          effectiveLocale,
          clockFormat,
        )
      : "";
  $: paused = at !== undefined && !isLive(value, at, zone, effectiveWeekStart);

  /**
   * @param {TimeRangeValue} range
   * @param {number} at
   * @param {string} timeZone
   * @param {number} weekStart
   * @param {string} locale
   * @param {"h12" | "h23"} hourCycle
   */
  function timesOf(range, at, timeZone, weekStart, locale, hourCycle) {
    const { start, end } = resolveRange(range, {
      now: at,
      timeZone,
      weekStart,
    });
    if (Number.isNaN(+start) || Number.isNaN(+end)) return "";
    return formatAbsoluteRange(start, end, {
      now: at,
      timeZone,
      locale,
      hourCycle,
      seconds: false,
      offset: false,
    });
  }

  /**
   * Whether more can still come into the range.
   * @param {TimeRangeValue} range
   * @param {number} at
   * @param {string} timeZone
   * @param {number} weekStart
   */
  function isLive(range, at, timeZone, weekStart) {
    const to = parseTimeBound(range.to);
    if (to?.kind === "now" && !to.ops.some((op) => op.type === "round")) {
      return true;
    }
    return +resolveRange(range, { now: at, timeZone, weekStart }).end >= at;
  }

  // Limits and the stepping buttons. The clock is read when this runs, so a
  // button can be stale between renders; a click reads it again.
  $: limits = { min, max, maxRange, minRange };
  $: backTarget = steppedTo(
    value,
    -1,
    zone,
    effectiveWeekStart,
    fixedNow,
    limits,
  );
  $: forwardTarget = steppedTo(
    value,
    1,
    zone,
    effectiveWeekStart,
    fixedNow,
    limits,
  );
  $: zoomTarget = zoomedTo(value, zone, effectiveWeekStart, fixedNow, limits);

  /**
   * @param {TimeRangeValue} range
   * @param {-1 | 1} direction
   * @param {string} zoneName
   * @param {number} week
   * @param {number | undefined} fixed
   * @param {typeof limits} bounds
   */
  function steppedTo(range, direction, zoneName, week, fixed, bounds) {
    const next = stepRange(range, direction, {
      now: fixed ?? Date.now(),
      timeZone: zoneName,
      weekStart: week,
      max: bounds.max,
    });
    return next && fits(next, zoneName, week, fixed, bounds) ? next : null;
  }

  /**
   * @param {TimeRangeValue} range
   * @param {string} zoneName
   * @param {number} week
   * @param {number | undefined} fixed
   * @param {typeof limits} bounds
   */
  function zoomedTo(range, zoneName, week, fixed, bounds) {
    const next = zoomRange(range, 2, {
      now: fixed ?? Date.now(),
      timeZone: zoneName,
      weekStart: week,
      max: bounds.max,
    });
    return next && fits(next, zoneName, week, fixed, bounds) ? next : null;
  }

  /**
   * @param {TimeRangeValue} range
   * @param {string} zoneName
   * @param {number} week
   * @param {number | undefined} fixed
   * @param {typeof limits} bounds
   */
  function fits(range, zoneName, week, fixed, bounds) {
    return validateRange(range, {
      now: fixed ?? Date.now(),
      timeZone: zoneName,
      weekStart: week,
      ...bounds,
    }).valid;
  }

  // ---------------------------------------------------------------------
  // Committing a range
  // ---------------------------------------------------------------------

  /**
   * Ask the app, then write the range. `change` is dispatched first and can
   * be canceled: the value stays as it was, and the panel stays open with
   * what was typed.
   * @param {TimeRangeValue} next
   * @param {string} nextZone
   * @param {"preset" | "apply" | "step" | "zoom"} trigger
   * @returns {boolean} Whether the range was applied.
   */
  function commit(next, nextZone, trigger) {
    const resolved = resolveRange(next, engine(nextZone));
    const accepted = dispatch(
      "change",
      {
        value: next,
        timeZone: nextZone,
        start: resolved.start,
        end: resolved.end,
        trigger,
      },
      { cancelable: true },
    );
    if (!accepted) return false;
    value = next;
    if (nextZone !== zone) timeZone = nextZone;
    clock = Date.now();
    const text = rangeText(next, {
      ...textContext,
      timeZone: nextZone,
      offset: nextZone !== browserZone,
    });
    announce(appliedText(text), { source: rootRef, channel: id });
    return true;
  }

  function stepBack() {
    const next = steppedTo(
      value,
      -1,
      zone,
      effectiveWeekStart,
      fixedNow,
      limits,
    );
    if (next) commit(next, zone, "step");
  }

  function stepForward() {
    const next = steppedTo(
      value,
      1,
      zone,
      effectiveWeekStart,
      fixedNow,
      limits,
    );
    if (next) commit(next, zone, "step");
  }

  function zoomOut() {
    const next = zoomedTo(value, zone, effectiveWeekStart, fixedNow, limits);
    if (next) commit(next, zone, "zoom");
  }

  // ---------------------------------------------------------------------
  // Refresh
  // ---------------------------------------------------------------------

  /** @type {ReturnType<typeof setInterval> | undefined} */
  let timer;
  let lastRefresh = 0;

  $: seconds = refresh === "auto" && !paused ? refreshInterval : 0;
  $: restartTimer(mounted, seconds);

  /**
   * @param {boolean} isMounted
   * @param {number} seconds
   */
  function restartTimer(isMounted, seconds) {
    clearInterval(timer);
    timer = undefined;
    if (!isMounted || !(seconds > 0) || document.hidden) return;
    lastRefresh = Date.now();
    timer = setInterval(() => emitRefresh("interval"), seconds * 1000);
  }

  /** @param {"interval" | "button" | "visible"} trigger */
  function emitRefresh(trigger) {
    lastRefresh = clock = Date.now();
    const resolved = resolveRange(value, engine(zone));
    dispatch("refresh", {
      value,
      timeZone: zone,
      start: resolved.start,
      end: resolved.end,
      trigger,
    });
  }

  function handleVisibility() {
    if (document.hidden) {
      clearInterval(timer);
      timer = undefined;
      return;
    }
    if (!(seconds > 0)) return;
    // Ticks that came due while the tab was hidden collapse into one.
    const due = Date.now() - lastRefresh >= seconds * 1000;
    restartTimer(true, seconds);
    if (due) emitRefresh("visible");
  }

  onMount(() => {
    browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    clock = Date.now();
    mounted = true;
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
      cancelAnimationFrame(enableFrame);
    };
  });

  let menuOpen = false;
  let menuMinWidth = 0;

  $: everyText =
    refreshInterval > 0
      ? intervalText(refreshInterval, { short: true, locale: effectiveLocale })
      : t(translationIds.refreshOff);

  function toggleMenu() {
    if (refreshRef) menuMinWidth = refreshRef.offsetWidth;
    menuOpen = !menuOpen;
  }

  // ---------------------------------------------------------------------
  // The panel
  // ---------------------------------------------------------------------

  let draftFrom = "";
  let draftTo = "";
  let draftZone = "UTC";
  let choosingZone = false;
  let attempted = false;
  let fromVisited = false;
  let toVisited = false;
  let wasOpen = false;
  /**
   * What the fields were filled with. A bound whose text wasn't changed is
   * kept as it was: the text has no milliseconds.
   */
  let filled = { from: "", to: "", value };

  $: handleOpen(open);

  /** @param {boolean} isOpen */
  function handleOpen(isOpen) {
    if (isOpen === wasOpen) return;
    wasOpen = isOpen;
    if (!isOpen) return;
    built = true;
    choosingZone = false;
    draftZone = zone;
    attempted = fromVisited = toVisited = false;
    fillFields(value, zone);
  }

  /**
   * @param {TimeRangeValue} range
   * @param {string} zoneName
   */
  function fillFields(range, zoneName) {
    draftFrom = fieldText(range.from, "from", zoneName);
    draftTo = fieldText(range.to, "to", zoneName);
    filled = { from: draftFrom, to: draftTo, value: range };
  }

  /**
   * "now-6h" as it is, and an instant as "2026-11-06 09:00" in the zone.
   * @param {string} bound
   * @param {"from" | "to"} side
   * @param {string} zoneName
   */
  function fieldText(bound, side, zoneName) {
    const parsed = parseTimeBound(bound);
    if (!parsed || parsed.kind === "now") return normalizeTimeBound(bound);
    const { date, time } = toDateTimeFields(
      instantOf(bound, side, zoneName),
      zoneName,
    );
    return `${date} ${time}`;
  }

  /**
   * @param {string} bound
   * @param {"from" | "to"} side
   * @param {string} zoneName
   */
  function instantOf(bound, side, zoneName) {
    const { start, end } = resolveRange(
      { from: bound, to: bound },
      engine(zoneName),
    );
    return side === "from" ? start : end;
  }

  const CLOCK_TIME = /^(\d{1,2}):(\d{2})(:\d{2})?\s*(?:([ap])\.?m\.?)?$/i;

  /**
   * A time on its own is today's: "9:30", "9:30 pm".
   * @param {string} text
   * @param {string} zoneName
   */
  function withToday(text, zoneName) {
    const match = CLOCK_TIME.exec(text.trim());
    if (!match) return text;
    const [, hour, minute, second = "", half] = match;
    const hours = half
      ? (Number(hour) % 12) + (half.toLowerCase() === "p" ? 12 : 0)
      : Number(hour);
    const { date } = toDateTimeFields(nowMs(), zoneName);
    return `${date} ${String(hours).padStart(2, "0")}:${minute}${second}`;
  }

  /**
   * The stored form of a typed bound: a relative expression without spaces,
   * or the ISO instant, so a saved value never depends on a time zone.
   * @param {string} text
   * @param {"from" | "to"} side
   * @param {string} zoneName
   * @param {typeof filled} source
   * @returns {string | undefined} nothing when it doesn't read
   */
  function toStored(text, side, zoneName, source) {
    if (text === source[side]) return source.value[side];
    const typed = withToday(text, zoneName);
    const parsed = parseTimeBound(typed);
    if (!parsed) return undefined;
    return parsed.kind === "now"
      ? normalizeTimeBound(typed)
      : instantOf(typed, side, zoneName).toISOString();
  }

  /** @type {Record<TimeRangeProblem, "from" | "to">} */
  const PROBLEM_FIELD = {
    "invalid-from": "from",
    "before-min": "from",
    "invalid-to": "to",
    order: "to",
    "after-max": "to",
    "too-long": "to",
    "too-short": "to",
  };

  /**
   * What the fields hold, as a range, or why they hold none.
   * @param {boolean} isBuilt
   * @param {string} fromText
   * @param {string} toText
   * @param {string} zoneName
   * @param {typeof limits} bounds
   * @param {typeof filled} source
   * @param {unknown[]} _changes
   * @returns {{ value?: TimeRangeValue, problem?: TimeRangeProblem, field?: "from" | "to" }}
   */
  function evaluateDraft(
    isBuilt,
    fromText,
    toText,
    zoneName,
    bounds,
    source,
    _changes,
  ) {
    if (!isBuilt) return {};
    const from = toStored(fromText, "from", zoneName, source);
    if (from === undefined) return { problem: "invalid-from", field: "from" };
    const to = toStored(toText, "to", zoneName, source);
    if (to === undefined) return { problem: "invalid-to", field: "to" };
    const result = validateRange(
      { from, to },
      { ...engine(zoneName), ...bounds },
    );
    if (result.valid) return { value: { from, to } };
    return { problem: result.problem, field: PROBLEM_FIELD[result.problem] };
  }

  $: draft = evaluateDraft(
    built,
    draftFrom,
    draftTo,
    draftZone,
    limits,
    filled,
    [fixedNow, effectiveWeekStart],
  );

  // A start or end that does not read waits for the person to leave the
  // field. A limit that is broken shows at once.
  /**
   * @param {"from" | "to"} field
   * @param {typeof draft} state
   * @param {boolean} seen
   * @param {boolean} tried
   * @param {typeof t} translate
   */
  function problemFor(field, state, seen, tried, translate) {
    const { problem } = state;
    if (!problem || state.field !== field) return "";
    const syntax = problem === "invalid-from" || problem === "invalid-to";
    return !syntax || seen || tried ? translate(PROBLEM_TEXT[problem]) : "";
  }

  $: fromProblem = problemFor("from", draft, fromVisited, attempted, t);
  $: toProblem = problemFor("to", draft, toVisited, attempted, t);
  let held = false;
  let shownProblems = { from: "", to: "" };
  $: if (!held) shownProblems = { from: fromProblem, to: toProblem };

  function apply() {
    attempted = true;
    const { value: next } = draft;
    if (!next) {
      tick().then(() => {
        const target = draft.field === "to" ? toRef : fromRef;
        target?.focus();
      });
      return;
    }
    if (!commit(next, draftZone, "apply")) return;
    closePanel();
  }

  /** @param {{ from: string, to: string }} preset */
  function pickPreset(preset) {
    if (!commit({ from: preset.from, to: preset.to }, draftZone, "preset")) {
      return;
    }
    closePanel();
  }

  /** @param {string} next */
  function changeZone(next) {
    if (!next || next === draftZone) return;
    // The instants stay, and the fields show them in the new zone.
    if (draft.value) fillFields(draft.value, next);
    draftZone = next;
  }

  async function chooseZone() {
    choosingZone = true;
    await tick();
    zoneRef?.focus();
  }

  // "last 90 minutes" in the first box fills both.
  function expandRangeText() {
    fromVisited = true;
    if (parseTimeBound(withToday(draftFrom, draftZone))) return;
    const range = parseTimeRangeText(draftFrom);
    if (range) {
      draftFrom = range.from;
      draftTo = range.to;
    }
  }

  $: zoneLine = built ? zoneLineOf(draftZone, timeZoneText, fixedNow) : "";

  /**
   * @param {string} name
   * @param {typeof timeZoneText} text
   * @param {number} [now]
   */
  function zoneLineOf(name, text, now = Date.now()) {
    const city = name.slice(name.lastIndexOf("/") + 1).replace(/_/g, " ");
    return text(city, formatUtcOffset(offsetOf(now, name)));
  }

  // ---------------------------------------------------------------------
  // Opening and closing
  // ---------------------------------------------------------------------

  $: notifyOpenChange(open);

  let listenersEnabled = false;
  /** @type {number} */
  let enableFrame;

  // The window listeners start a frame after opening, so the click that
  // opened the panel from outside does not close it again.
  $: if (typeof requestAnimationFrame !== "undefined") {
    cancelAnimationFrame(enableFrame);
    if (open) {
      enableFrame = requestAnimationFrame(() => {
        if (open) listenersEnabled = true;
      });
    } else {
      listenersEnabled = false;
    }
  }

  $: insideElements = [rootRef, popoverRef];

  function toggle() {
    if (disabled) return;
    if (open) closePanel();
    else openPanel();
  }

  // The popover draws the panel again when it moves out of a box that clips
  // it, and the new one has no focus.
  let panelTakesFocus = false;
  $: if (!open) panelTakesFocus = false;
  $: if (panelTakesFocus && panelRef) tick().then(focusPanel);

  function openPanel() {
    open = true;
    panelTakesFocus = true;
  }

  function closePanel() {
    const hadFocus = !!panelRef?.contains(document.activeElement);
    open = false;
    if (hadFocus) ref?.focus();
  }

  function focusPanel() {
    const current = panelRef?.querySelector('[data-range-id][tabindex="0"]');
    /** @type {HTMLElement | null | undefined} */ (current ?? fromRef)?.focus();
  }

  /** @param {Event} event */
  function handleOutsideClick(event) {
    if (open && isOutsideClick(event, insideElements)) open = false;
  }

  /** @param {FocusEvent} event */
  function handleFocusout(event) {
    const next = /** @type {Node | null} */ (event.relatedTarget);
    // Clicking text, or a day the calendar redraws, leaves no target.
    if (!open || next === null) return;
    if (!insideElements.some((node) => node?.contains(next))) open = false;
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (!open || event.key !== "Escape" || isImeComposition(event)) return;
    event.stopPropagation();
    closePanel();
  }

  /** @param {KeyboardEvent} event */
  function handleTriggerKeydown(event) {
    if (event.key === "ArrowDown" && !open && !disabled) {
      event.preventDefault();
      openPanel();
    }
  }

  // ---------------------------------------------------------------------
  // Quick ranges
  // ---------------------------------------------------------------------

  $: groups = groupRanges(ranges);
  $: currentPresetId = ranges.find((range) => sameTimeRange(range, value))?.id;
  let quickStop = "";
  $: quickStopId =
    quickStop && ranges.some((range) => range.id === quickStop)
      ? quickStop
      : (currentPresetId ?? ranges[0]?.id);

  /** @param {TimeRangePreset[]} list */
  function groupRanges(list) {
    /** @type {{ name: string | undefined, items: TimeRangePreset[] }[]} */
    const result = [];
    for (const range of list) {
      const last = result[result.length - 1];
      if (last && last.name === range.group) last.items.push(range);
      else result.push({ name: range.group, items: [range] });
    }
    return result;
  }

  function quickItems() {
    return /** @type {HTMLElement[]} */ (
      Array.from(panelRef?.querySelectorAll("[data-range-id]") ?? [])
    );
  }

  /** @param {FocusEvent} event */
  function handleQuickFocus(event) {
    const item = /** @type {HTMLElement} */ (event.target).closest(
      "[data-range-id]",
    );
    if (item instanceof HTMLElement && item.dataset.rangeId) {
      quickStop = item.dataset.rangeId;
    }
  }
</script>

<div
  bind:this={rootRef}
  class:bx--time-range-picker={true}
  class:bx--time-range-picker--sm={size === "sm"}
  class:bx--time-range-picker--lg={size === "lg"}
  class:bx--time-range-picker--fluid={isFluid}
  class:bx--time-range-picker--disabled={disabled}
  role={grouped ? "group" : undefined}
  aria-label={grouped ? labelText : undefined}
  use:dismiss={{
    enabled: listenersEnabled,
    listeners: [{ type: "click", handler: handleOutsideClick }],
  }}
  on:keydown={handleKeydown}
  on:focusout={handleFocusout}
  {...wrapperProps}
>
  {#if stepping}
    <Button
      kind="ghost"
      class="bx--time-range-picker__part bx--time-range-picker__step{disabled ||
      !backTarget
        ? ' bx--btn--disabled'
        : ''}"
      icon={ChevronLeft}
      iconDescription={t(translationIds.previous)}
      tooltipAlign="bottom-start"
      {disabled}
      aria-disabled={backTarget ? undefined : "true"}
      on:click={stepBack}
    />
  {/if}
  <button
    bind:this={ref}
    type="button"
    class:bx--time-range-picker__part={true}
    class:bx--time-range-picker__trigger={true}
    aria-haspopup="dialog"
    aria-label={ariaLabel}
    aria-labelledby={ariaLabelledBy}
    aria-describedby={ariaDescribedBy}
    aria-expanded={open ? "true" : "false"}
    aria-controls={built ? panelId : undefined}
    {disabled}
    {id}
    on:click={toggle}
    on:keydown={handleTriggerKeydown}
  >
    <span
      class:bx--time-range-picker__label={isFluid}
      class:bx--visually-hidden={!isFluid}>{labelText}{" "}</span
    >
    <Time class="bx--time-range-picker__clock" />
    <span class:bx--time-range-picker__text={true} use:titleWhenTruncated>
      <bdi>{triggerText}</bdi>
      {#if timesText}
        <span class:bx--time-range-picker__times={true}
          ><bdi>{timesText}</bdi></span
        >
      {/if}
    </span>
    <ChevronDown class="bx--time-range-picker__chevron" />
  </button>
  <Popover
    bind:ref={popoverRef}
    {open}
    {align}
    class="bx--time-range-picker__popover"
  >
    {#if built}
      <div
        bind:this={panelRef}
        id={panelId}
        class:bx--time-range-picker__panel={true}
        role="dialog"
        tabindex="-1"
        aria-label={labelText}
        on:keydown={handleKeydown}
        on:focusout={handleFocusout}
      >
        <div
          class:bx--time-range-picker__quick={true}
          use:rovingFocus={{
            selector: "[data-range-id]",
            orientation: "vertical",
            wrap: false,
            focusOnMove: true,
            getActiveIndex: () =>
              quickItems().indexOf(
                /** @type {HTMLElement} */ (document.activeElement),
              ),
          }}
          on:focusin={handleQuickFocus}
        >
          {#each groups as group, groupIndex (group.name ?? "")}
            <div
              role="group"
              aria-labelledby="{id}-quick-{groupIndex}"
              class:bx--time-range-picker__group={true}
            >
              <h2
                id="{id}-quick-{groupIndex}"
                class:bx--time-range-picker__heading={true}
              >
                {group.name || t(translationIds.quickRanges)}
              </h2>
              {#each group.items as range (range.id)}
                <button
                  type="button"
                  class:bx--time-range-picker__range={true}
                  aria-pressed={currentPresetId === range.id ? "true" : "false"}
                  tabindex={quickStopId === range.id ? 0 : -1}
                  data-range-id={range.id}
                  on:click={() => pickPreset(range)}
                >
                  {range.text}
                </button>
              {/each}
            </div>
          {/each}
        </div>
        <form
          use:holdDuringPress={(isHeld) => (held = isHeld)}
          class:bx--time-range-picker__form={true}
          novalidate
          aria-labelledby="{id}-custom"
          on:submit|preventDefault|stopPropagation={apply}
        >
          <h2 id="{id}-custom" class:bx--time-range-picker__heading={true}>
            {t(translationIds.customRange)}
          </h2>
          <Layer class="bx--time-range-picker__fields">
            <TextInput
              id="{id}-from"
              bind:value={draftFrom}
              bind:ref={fromRef}
              labelText={t(translationIds.from)}
              invalid={!!shownProblems.from}
              invalidText={shownProblems.from}
              autocomplete="off"
              spellcheck="false"
              on:blur={expandRangeText}
            />
            <TextInput
              id="{id}-to"
              bind:value={draftTo}
              bind:ref={toRef}
              labelText={t(translationIds.to)}
              helperText={t(translationIds.boundHelp)}
              invalid={!!shownProblems.to}
              invalidText={shownProblems.to}
              autocomplete="off"
              spellcheck="false"
              on:blur={() => (toVisited = true)}
            />
            {#if choosingZone}
              <!-- In place: a click on a row of a portal is outside the panel. -->
              <TimezonePicker
                id="{id}-zone"
                labelText={t(translationIds.timeZone)}
                locale={effectiveLocale}
                values={timeZones}
                value={draftZone}
                portalMenu={false}
                bind:ref={zoneRef}
                on:change={({ detail }) => changeZone(detail.value)}
              />
            {:else}
              <p class:bx--time-range-picker__zone={true}>
                <bdi>{zoneLine}</bdi>
                <button
                  type="button"
                  class:bx--link={true}
                  class:bx--time-range-picker__change={true}
                  on:click={chooseZone}
                  >{t(translationIds.changeTimeZone)}</button
                >
              </p>
            {/if}
          </Layer>
          <Button type="submit" size="field">{t(translationIds.apply)}</Button>
        </form>
      </div>
    {/if}
  </Popover>
  {#if stepping}
    <Button
      kind="ghost"
      class="bx--time-range-picker__part bx--time-range-picker__step{disabled ||
      !forwardTarget
        ? ' bx--btn--disabled'
        : ''}"
      icon={ChevronRight}
      iconDescription={t(translationIds.next)}
      tooltipAlign="bottom"
      {disabled}
      aria-disabled={forwardTarget ? undefined : "true"}
      on:click={stepForward}
    />
    <Button
      kind="ghost"
      class="bx--time-range-picker__part{disabled || !zoomTarget
        ? ' bx--btn--disabled'
        : ''}"
      icon={ZoomOut}
      iconDescription={t(translationIds.zoomOut)}
      tooltipAlign="bottom"
      {disabled}
      aria-disabled={zoomTarget ? undefined : "true"}
      on:click={zoomOut}
    />
  {/if}
  {#if refresh === "button"}
    <Button
      kind="ghost"
      class="bx--time-range-picker__part"
      icon={Renew}
      iconDescription={t(translationIds.refresh)}
      tooltipAlign="bottom-end"
      {disabled}
      on:click={() => emitRefresh("button")}
    />
  {:else if refresh === "auto"}
    <button
      bind:this={refreshRef}
      type="button"
      class:bx--time-range-picker__part={true}
      class:bx--time-range-picker__trigger={true}
      class:bx--time-range-picker__refresh={true}
      aria-haspopup="menu"
      aria-expanded={menuOpen ? "true" : "false"}
      {disabled}
      on:mousedown|preventDefault
      on:click={toggleMenu}
    >
      <span
        class:bx--time-range-picker__label={isFluid}
        class:bx--visually-hidden={!isFluid}
        >{t(translationIds.refresh)}{" "}</span
      >
      <Renew />
      <bdi class:bx--time-range-picker__every={true}
        >{paused ? t(translationIds.paused) : everyText}</bdi
      >
      <ChevronDown class="bx--time-range-picker__chevron" />
    </button>
    <Menu
      anchor={refreshRef}
      bind:open={menuOpen}
      labelText={t(translationIds.refresh)}
      size="md"
      intrinsicWidth
      intrinsicAlign="end"
      style="min-inline-size: {menuMinWidth}px"
    >
      <MenuItem
        labelText={t(translationIds.refreshNow)}
        on:click={() => emitRefresh("button")}
      />
      <MenuDivider />
      <MenuItemRadioGroup
        labelText={t(translationIds.refresh)}
        selectedId="{id}-every-{refreshInterval}"
      >
        {#each [0, ...refreshIntervals] as choice (choice)}
          <MenuItem
            id="{id}-every-{choice}"
            labelText={choice === 0
              ? t(translationIds.refreshOff)
              : intervalText(choice, { short: false, locale: effectiveLocale })}
            on:click={() => {
              if (choice !== refreshInterval) refreshInterval = choice;
            }}
          />
        {/each}
      </MenuItemRadioGroup>
    </Menu>
  {/if}
</div>
