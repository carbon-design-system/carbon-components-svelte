<script>
  /**
   * @restProps {time}
   * @slot {{ formatted: string }}
   */

  /**
   * Target instant. Invalid or missing renders an empty `<time>` with no `datetime`.
   * @type {Date | number | string | undefined}
   */
  export let date = undefined;

  /**
   * Fixed reference instant. When set, live updates are off (deterministic docs and tests).
   * @type {Date | number | undefined}
   */
  export let now = undefined;

  /**
   * Runtime locale when unset.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * IANA time zone for the absolute time in `title`, and for the calendar
   * that words such as "tomorrow" go by. Runtime time zone when unset. Set a
   * fixed value so the server and the client print the same text. Overrides
   * `titleFormatOptions.timeZone` when both are set.
   * @type {string | undefined}
   */
  export let timeZone = undefined;

  /**
   * `"auto"` uses the locale's word where one names the right day, week,
   * month or year, such as "yesterday" or "next week", and counts days from
   * midnight to midnight. `"always"` counts the time that is between.
   * @type {"always" | "auto"}
   */
  export let numeric = "auto";

  /**
   * How much of each word is written, as in `Intl.RelativeTimeFormat`:
   * "3 minutes ago", "3 min. ago" or "3m ago" in English.
   * @type {"long" | "short" | "narrow"}
   */
  export let style = "long";

  /**
   * Set the smallest unit shown. `"minute"` shows the locale's word for
   * the present, such as "now", for any time under a minute, then counts
   * minutes. `"second"` counts seconds.
   * @type {"second" | "minute"}
   */
  export let minUnit = "second";

  /**
   * Set how the distance from now rounds in the shown unit. `"floor"`
   * never overstates it, as a countdown wants: 4 days 13 hours reads
   * "in 4 days". `"ceil"` never understates it. Rounding applies to the
   * distance, so the past reads the same count: "4 days ago" under
   * `"floor"`.
   * @type {"nearest" | "floor" | "ceil"}
   */
  export let round = "nearest";

  /**
   * Show the absolute time once `date` is at least this many milliseconds
   * in the past, such as `3_600_000` for one hour. The timer then stops.
   * Leave unset to always show relative time.
   * @type {number | undefined}
   */
  export let absoluteAfter = undefined;

  /**
   * Format for the absolute time shown after `absoluteAfter`. Honors
   * `timeZone` the same way `titleFormatOptions` does.
   * @type {Intl.DateTimeFormatOptions}
   */
  export let absoluteFormatOptions = { timeStyle: "short" };

  /**
   * Set to `false` to stop refreshing the text. Otherwise it refreshes at
   * the moment it changes, on one timer that every instance shares.
   * @type {boolean}
   */
  export let live = true;

  /**
   * Absolute time shown in `title`.
   * @type {Intl.DateTimeFormatOptions}
   */
  export let titleFormatOptions = { dateStyle: "medium", timeStyle: "short" };

  import { onMount } from "svelte";
  import { getDateTimeFormatter } from "../utils/intl-formatter-cache.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { localeDirection } from "../utils/locale-direction.js";
  import { subscribeRelativeTimeTick } from "../utils/relative-time-timer-pool.js";
  import {
    formatRelativeTime,
    getRelativeTimeNextChange,
    toTimestamp,
  } from "../utils/relative-time.js";

  const localeContext = getLocaleContext();

  let tickNow = Date.now();
  /** @type {(() => void) | undefined} */
  let unsubscribe;

  // Called with the inputs it should re-run on, which it ignores.
  /** @type {(...deps: unknown[]) => void} */
  function handleTick() {
    tickNow = Date.now();
  }

  /**
   * The epoch milliseconds at which the text can next change: a new count
   * or unit, or the switch to the absolute time.
   * @param {number} at
   */
  function getNextChangeAt(at) {
    const next =
      at +
      getRelativeTimeNextChange(timestamp - at, {
        round,
        minUnit,
        numeric,
        now: at,
        timeZone: effectiveTimeZone,
      });
    const absoluteAt =
      absoluteAfter == null ? Number.NaN : timestamp + absoluteAfter;
    return absoluteAt > at ? Math.min(next, Math.ceil(absoluteAt)) : next;
  }

  /**
   * Format options with a time zone: the prop, then the one they name, then
   * the one of the app.
   * @param {Intl.DateTimeFormatOptions | undefined} options
   * @param {string | undefined} own
   * @param {string | undefined} outer
   */
  function inZone(options, own, outer) {
    const zone = own || options?.timeZone || outer;
    return zone ? { ...options, timeZone: zone } : options;
  }

  // Called with the inputs that move the next change. It reads only the
  // first; `getNextChangeAt` reads the others when the pool calls it.
  /** @type {(on: boolean, ...deps: unknown[]) => void} */
  function resubscribe(on) {
    unsubscribe?.();
    unsubscribe = on
      ? subscribeRelativeTimeTick(getNextChangeAt, handleTick)
      : undefined;
  }

  // Re-read the clock whenever the inputs change. Otherwise `tickNow` is
  // stale (the timer is off, or nothing has changed for a while) and the new
  // text is wrong.
  $: handleTick(
    date,
    live,
    now,
    absoluteAfter,
    round,
    minUnit,
    numeric,
    effectiveTimeZone,
  );
  $: effectiveLocale = locale ?? $localeContext.locale;
  $: effectiveTimeZone = timeZone ?? $localeContext.timeZone;
  $: timestamp = toTimestamp(date);
  $: valid = !Number.isNaN(timestamp);
  $: referenceNow = now == null ? tickNow : toTimestamp(now);
  $: absolute =
    valid && absoluteAfter != null && referenceNow - timestamp >= absoluteAfter;
  $: formatted = valid
    ? absolute
      ? getDateTimeFormatter(
          effectiveLocale,
          inZone(absoluteFormatOptions, timeZone, $localeContext.timeZone),
        ).format(timestamp)
      : formatRelativeTime(timestamp, {
          now: referenceNow,
          locale: effectiveLocale,
          numeric,
          style,
          minUnit,
          round,
          timeZone: effectiveTimeZone,
        })
    : "";
  // Intl writes the text for its own locale. Lay it out in that direction,
  // isolated from the page, so "1 hr. ago" does not read "hr. ago 1" on an
  // RTL page. A custom slot has no known locale, so its text picks its own.
  /** @type {"auto" | "ltr" | "rtl"} */
  $: dir = $$slots.default ? "auto" : localeDirection(effectiveLocale);
  $: isoString = valid ? new Date(timestamp).toISOString() : undefined;
  $: absoluteTitle = valid
    ? getDateTimeFormatter(
        effectiveLocale,
        inZone(titleFormatOptions, timeZone, $localeContext.timeZone),
      ).format(timestamp)
    : undefined;
  // Absolute text never changes, so it needs no timer.
  $: ticking =
    live && now == null && valid && !absolute && typeof window !== "undefined";
  // Subscribe again when an input that moves the next change does.
  $: resubscribe(
    ticking,
    timestamp,
    round,
    minUnit,
    absoluteAfter,
    numeric,
    effectiveTimeZone,
  );

  onMount(() => {
    return () => unsubscribe?.();
  });
</script>

<time
  class:bx--relative-time={true}
  datetime={isoString}
  title={absoluteTitle}
  {dir}
  {...$$restProps}
>
  <slot {formatted}>{formatted}</slot>
</time>
