<script>
  /** @typedef {import("./timeline.js").TimelineDate} TimelineDate */

  /**
   * @typedef {"range" | "late" | "lateOneDay" | "noEnd" | "noDates"} TimelineBarTranslationId
   */

  /** @restProps {div} */

  /**
   * Specify the days that all bars and the axis share, from `timelineSpan`.
   * @type {import("./timeline.js").TimelineSpan}
   */
  export let span;

  /**
   * Specify the first day: a `Date`, or an ISO date such as `"2026-06-17"`.
   * @type {TimelineDate | null | undefined}
   */
  export let start = undefined;

  /**
   * Specify the last day. Without it, the bar fades out at today.
   * @type {TimelineDate | null | undefined}
   */
  export let end = undefined;

  /** Set to `true` once the work is done. Before that, a bar whose `end` has passed is late. */
  export let done = false;

  /**
   * Specify a BCP 47 locale for the dates.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    range: "range",
    late: "late",
    lateOneDay: "lateOneDay",
    noEnd: "noEnd",
    noDates: "noDates",
  });

  /**
   * Override the texts. `dates` is the text of the range, for a late bar.
   * Unset, it uses `setTranslateContext`, which receives the same id and
   * `params`, then English.
   * @type {(id: TimelineBarTranslationId, params: { from?: string; to?: string; dates?: string; days?: number }) => string}
   */
  export let translateWithId = function translateWithId(id, params) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id].replace(/\{(\w+)\}/g, (_, key) =>
        String(params[/** @type {keyof typeof params} */ (key)] ?? ""),
      )
    );
  };

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import BuiltinWarningFilled from "../../icons/WarningFilled.svelte";
  import { getIconContext } from "../../utils/icon-context.js";
  import { getDateTimeFormatter } from "../../utils/intl-formatter-cache.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { getTranslateContext } from "../../utils/translate-context.js";
  import { dayPercent, timelineLines, timelineParts } from "./timeline.js";

  const localeContext = getLocaleContext();

  const { WarningFilled = BuiltinWarningFilled } = getIconContext();

  const translate = getTranslateContext();

  /** @type {Record<TimelineBarTranslationId, string>} */
  const defaultTranslations = {
    [translationIds.range]: "{from} to {to}",
    [translationIds.late]: "{dates}, {days} days late",
    [translationIds.lateOneDay]: "{dates}, 1 day late",
    [translationIds.noEnd]: "From {from}, no end date",
    [translationIds.noDates]: "No dates",
  };

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: parts = timelineParts({ start, end, done, today: span.today });
  $: lines = timelineLines(span);
  // The diamond has its middle at the middle of the day.
  $: from = dayPercent(span, parts.from + (parts.kind === "point" ? 0.5 : 0));
  $: to = dayPercent(span, parts.to);
  $: until = dayPercent(span, parts.to + (parts.late ?? 0));
  $: text = textOf(parts, effectiveLocale, translateWithId);

  /**
   * @param {number} day
   * @param {string | undefined} locale
   * @param {boolean} [hasYear]
   */
  function dayText(day, locale, hasYear = false) {
    return getDateTimeFormatter(locale, {
      month: "short",
      day: "numeric",
      year: hasYear ? "numeric" : undefined,
      timeZone: "UTC",
    }).format(new Date(day * 86_400_000));
  }

  /** @param {number} day */
  const yearOf = (day) => new Date(day * 86_400_000).getUTCFullYear();

  /**
   * @param {import("./timeline.js").TimelineParts} parts
   * @param {string | undefined} locale
   * @param {typeof translateWithId} translate
   */
  function textOf({ kind, from, to, late }, locale, translate) {
    if (kind === "none") return translate("noDates", {});
    const first = dayText(from, locale);
    if (kind === "open") return translate("noEnd", { from: first });
    const last = to - 1;
    const dates =
      last === from
        ? first
        : translate("range", {
            from: first,
            to: dayText(last, locale, yearOf(from) !== yearOf(last)),
          });
    if (!late) return dates;
    return translate(late === 1 ? "lateOneDay" : "late", { dates, days: late });
  }
</script>

<div
  bind:this={ref}
  {...$$restProps}
  class:bx--viz-timeline-bar={true}
  style:background-image={lines.image}
  style:background-position={lines.position}
>
  {#if parts.kind !== "none"}
    <span
      class:bx--viz-timeline-bar__bar={true}
      class:bx--viz-timeline-bar__bar--planned={parts.kind === "planned"}
      class:bx--viz-timeline-bar__bar--done={parts.kind === "done"}
      class:bx--viz-timeline-bar__bar--late={parts.kind === "late"}
      class:bx--viz-timeline-bar__bar--open={parts.kind === "open"}
      class:bx--viz-timeline-bar__bar--point={parts.kind === "point"}
      style:inset-inline-start="{from}%"
      style:inline-size="{to - from}%"
    ></span>
    {#if parts.late}
      <span
        class:bx--viz-timeline-bar__over={true}
        style:inset-inline-start="{to}%"
        style:inline-size="{until - to}%"
      ></span>
    {/if}
  {/if}
  <span class:bx--viz-timeline-bar__gap={true} style:inline-size="{until}%"
  ></span>
  <span class:bx--viz-timeline-bar__dates={true}>
    {#if parts.late}
      <WarningFilled />
    {/if}
    <bdi>{text}</bdi>
  </span>
</div>
