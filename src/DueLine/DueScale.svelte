<script>
  /**
   * @restProps {span}
   */

  /**
   * Specify the first time shown, the same as in the lines.
   * @type {Date | number}
   */
  export let from;

  /**
   * Specify the last time shown, the same as in the lines.
   * @type {Date | number}
   */
  export let to;

  /**
   * Specify the current time. Leave unset to follow the clock.
   * @type {Date | number | undefined}
   */
  export let now = undefined;

  /**
   * Specify the hours to show. Defaults to every full hour. An hour with no
   * room for its label is left out.
   * @type {ReadonlyArray<Date | number> | undefined}
   */
  export let hours = undefined;

  /** Specify the name of the column. Only screen readers read it. */
  export let labelText = "";

  /**
   * Specify the locale of the hours. Defaults to the runtime locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Specify the IANA time zone of the hours. Defaults to the runtime time
   * zone. Set it so the server and the client write the same hours.
   * @type {string | undefined}
   */
  export let timeZone = undefined;

  /**
   * Specify how an hour is written.
   * @type {Intl.DateTimeFormatOptions}
   */
  export let formatOptions = { timeStyle: "short" };

  import { tick } from "svelte";
  import {
    fitHours,
    getFullHours,
    minuteClock,
    timeShare,
  } from "../utils/due-line.js";
  import { getDateTimeFormatter } from "../utils/intl-formatter-cache.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { localeDirection } from "../utils/locale-direction.js";
  import { toTimestamp } from "../utils/relative-time.js";

  const localeContext = getLocaleContext();

  /** @type {null | HTMLSpanElement} */
  let scaleRef = null;
  let width = 0;
  let hourWidth = 0;
  let nowWidth = 0;

  // Called with what changes the labels. It reads them once they are drawn.
  /** @type {(...deps: unknown[]) => Promise<void>} */
  async function measure() {
    await tick();
    if (!scaleRef) return;
    // Svelte 3 and 4 add an iframe here for `bind:clientWidth`.
    const labels = [...scaleRef.querySelectorAll(":scope > span")].map(
      (label) => label.getBoundingClientRect().width,
    );
    nowWidth = labels.pop() ?? 0;
    hourWidth = Math.max(0, ...labels);
  }

  $: effectiveLocale = locale ?? $localeContext.locale;
  // A zone in `formatOptions` goes before the one of the app.
  $: effectiveTimeZone =
    timeZone ?? (formatOptions?.timeZone ? undefined : $localeContext.timeZone);
  $: start = toTimestamp(from);
  $: end = toTimestamp(to);
  $: current = now == null ? $minuteClock : toTimestamp(now);
  $: times = hours
    ? [...new Set(hours.map(toTimestamp))].filter((time) => !Number.isNaN(time))
    : getFullHours(start, end, effectiveTimeZone);
  $: formatter = getDateTimeFormatter(
    effectiveLocale,
    effectiveTimeZone
      ? { ...formatOptions, timeZone: effectiveTimeZone }
      : formatOptions,
  );
  $: labels = times.map((time) => ({
    time,
    text: formatter.format(time),
    share: timeShare(time, start, end),
  }));
  $: nowText = Number.isNaN(current) ? "" : formatter.format(current);
  $: measure(scaleRef, width, labels, nowText);
  $: fit = fitHours({
    width,
    hourWidth,
    nowWidth,
    hours: labels.map((label) => label.share),
    now: timeShare(current, start, end),
  });
  $: dir = localeDirection(effectiveLocale);
</script>

<span class:bx--due-scale={true} {...$$restProps}>
  {#if labelText}
    <span class:bx--visually-hidden={true}>{labelText}</span>
  {/if}
  <span
    bind:this={scaleRef}
    bind:clientWidth={width}
    aria-hidden="true"
    class:bx--due-scale__hours={true}
  >
    {#each labels as { time, text, share }, index (time)}
      <span
        class:bx--due-scale__hour={true}
        class:bx--due-scale__hour--hidden={!fit.shown.has(index)}
        style:inset-inline-start={fit.shown.has(index)
          ? `${share * 100}%`
          : undefined}><bdi {dir}>{text}</bdi></span
      >
    {/each}
    <span
      class:bx--due-scale__now={true}
      style:inset-inline-start="{fit.now * 100}%"
      ><bdi {dir}>{nowText}</bdi></span
    >
  </span>
</span>
