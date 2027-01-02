<script>
  /**
   * @typedef {"today" | "quarter"} TimelineAxisTranslationId
   */

  /** @restProps {div} */

  /**
   * Specify the days that all bars and the axis share, from `timelineSpan`.
   * @type {import("./timeline.js").TimelineSpan}
   */
  export let span;

  /**
   * Specify a BCP 47 locale for the dates.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /** Default translation ids */
  export const translationIds = /** @type {const} */ ({
    today: "today",
    quarter: "quarter",
  });

  /**
   * Override the texts. Unset, it uses `setTranslateContext`, which receives
   * the same id and `params`, then English.
   * @type {(id: TimelineAxisTranslationId, params: { quarter?: string }) => string}
   */
  export let translateWithId = function translateWithId(id, params) {
    return (
      translate?.(id, params) ??
      defaultTranslations[id].replace("{quarter}", params.quarter ?? "")
    );
  };

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  /**
   * Scroll the table so that today is in the middle of the timeline.
   * @type {() => void}
   */
  export function scrollToToday() {
    scrollToDay(
      span.today,
      matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    );
  }

  import { onMount, tick } from "svelte";
  import { getScrollableAncestors } from "../../utils/get-scrollable-ancestors.js";
  import { resolveLayoutDirection } from "../../utils/inline-direction.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { getTranslateContext } from "../../utils/translate-context.js";
  import { dayPercent, timelineTicks } from "./timeline.js";

  const localeContext = getLocaleContext();

  const translate = getTranslateContext();

  /** @type {Record<TimelineAxisTranslationId, string>} */
  const defaultTranslations = {
    [translationIds.today]: "Today",
    [translationIds.quarter]: "Q{quarter}",
  };

  /** Room for the text next to a bar that ends today, in pixels. */
  const TEXT_WIDTH = 160;

  let mounted = false;
  let middle = Number.NaN;
  let shownSpan = span;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: ticks = timelineTicks(span, effectiveLocale);
  $: todayText = translateWithId("today", {});
  $: unitText = (/** @type {string} */ text) =>
    span.zoom === "quarters"
      ? translateWithId("quarter", { quarter: text })
      : text;
  $: keepMiddle(span);

  /** Where things are, from the edge of the scroll area where a line starts. */
  function measure() {
    const scroller = ref && getScrollableAncestors(ref)[0];
    const row = ref?.closest("tr");
    if (!(scroller instanceof HTMLElement) || !row) return null;
    const isRtl = resolveLayoutDirection(undefined, scroller) === "rtl";
    const area = scroller.getBoundingClientRect();
    const axis = /** @type {HTMLElement} */ (ref).getBoundingClientRect();
    /** @param {"start" | "end"} side */
    const pinned = (side) =>
      [
        ...row.querySelectorAll(
          `.bx--data-table-pins--${side} .bx--table-column--pinned-${side}`,
        ),
      ].reduce((sum, cell) => sum + cell.getBoundingClientRect().width, 0);
    const from = pinned("start");
    const to = scroller.clientWidth - pinned("end");
    return {
      scroller,
      isRtl,
      axisStart: isRtl ? area.right - axis.right : axis.left - area.left,
      axisWidth: axis.width,
      from,
      to,
      middle: (from + to) / 2,
    };
  }

  /**
   * @param {number} day
   * @param {ScrollBehavior} [behavior]
   */
  function scrollToDay(day, behavior = "auto") {
    const view = measure();
    if (!view) return;
    const { scroller, isRtl, axisStart, axisWidth } = view;
    const at = Math.abs(scroller.scrollLeft);
    const x = axisStart + (dayPercent(span, day + 0.5) / 100) * axisWidth;
    // Never halfway through the columns before the timeline.
    const others = at + axisStart - view.from;
    let left = at + x - view.middle;
    if (left < others) left = left < others / 2 ? 0 : others;
    scroller.scrollTo({ left: isRtl ? -left : left, behavior });
  }

  function readMiddle() {
    const view = measure();
    if (!view || view.axisWidth === 0) return;
    const share = (view.middle - view.axisStart) / view.axisWidth;
    middle = span.from + share * (span.to - span.from);
  }

  /**
   * A zoom keeps the day in the middle of the view.
   * @param {import("./timeline.js").TimelineSpan} next
   */
  async function keepMiddle(next) {
    const before = shownSpan;
    shownSpan = next;
    if (!mounted || (next.from === before.from && next.width === before.width))
      return;
    const day = middle;
    await tick();
    if (!Number.isNaN(day)) scrollToDay(day - 0.5);
    readMiddle();
  }

  onMount(() => {
    const scroller = ref && getScrollableAncestors(ref)[0];
    const frame = requestAnimationFrame(() => {
      const view = measure();
      if (view) {
        const x =
          view.axisStart +
          (dayPercent(span, span.today) / 100) * view.axisWidth;
        if (x < view.from || x + TEXT_WIDTH > view.to) scrollToDay(span.today);
      }
      readMiddle();
      mounted = true;
    });
    scroller?.addEventListener("scroll", readMiddle, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      scroller?.removeEventListener("scroll", readMiddle);
    };
  });
</script>

<div
  bind:this={ref}
  aria-hidden="true"
  {...$$restProps}
  class:bx--viz-timeline-axis={true}
>
  {#each ticks.groups as { day, days, text } (day)}
    <span
      class:bx--viz-timeline-axis__group={true}
      style:inset-inline-start="{dayPercent(span, day)}%"
      style:inline-size="{dayPercent(span, span.from + days)}%"
    >
      <span class:bx--viz-timeline-axis__name={true}>{text}</span>
    </span>
  {/each}
  {#each ticks.units as { day, text } (day)}
    <span
      class:bx--viz-timeline-axis__unit={true}
      style:inset-inline-start="{dayPercent(span, day)}%">{unitText(text)}</span
    >
  {/each}
  <span
    class:bx--viz-timeline-axis__today={true}
    style:inset-inline-start="{dayPercent(span, span.today + 0.5)}%"
    >{todayText}</span
  >
</div>
