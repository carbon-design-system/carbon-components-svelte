<script>
  /** @restProps {div} */

  /**
   * Specify the value so far.
   * @type {undefined | number | null}
   */
  export let value = undefined;

  /** Specify the target, which is the end of the track */
  export let target = 100;

  /**
   * Specify where the value should be by now, drawn as a tick. Leave unset
   * to show only the target.
   * @type {undefined | number | null}
   */
  export let expected = undefined;

  /**
   * Specify the end of the track, instead of the target. Give every
   * indicator in a table the same one so their bars compare.
   * @type {undefined | number}
   */
  export let max = undefined;

  /**
   * Specify which side of the target is good. `"down"` suits a budget or a
   * limit: past it, the bar takes the error color.
   * @type {"up" | "down"}
   */
  export let positive = "up";

  /** Specify the start of the track */
  export let min = 0;

  /**
   * Specify the accessible name, such as the metric. The attainment and
   * the pace are appended to it. Leave empty when the text around the bar
   * says enough.
   */
  export let label = "";

  /** Set to `true` to write the attainment next to the track */
  export let showValue = false;

  /**
   * Specify the room for the written attainment, as a CSS length. Give every
   * indicator in a column the same one, so their bars line up. Without it,
   * the text takes the width it needs.
   * @type {string | undefined}
   */
  export let numberWidth = undefined;

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a
   * function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the size.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /**
   * Override the words used for the target and the pace.
   * @type {{ of?: string; ahead?: string; behind?: string; onPace?: string; met?: string; over?: string }}
   */
  export let translations = {};

  /**
   * Specify the locale.
   * @type {undefined | string}
   */
  export let locale = undefined;

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { getLocaleContext } from "../../utils/locale-context.js";
  import { formatPercent, resolveFormat } from "../utils/format-compact.js";

  const localeContext = getLocaleContext();

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: words = {
    of: "of",
    ahead: "ahead of pace",
    behind: "behind pace",
    onPace: "on pace",
    met: "target met",
    over: "over the limit",
    ...translations,
  };
  $: amount =
    typeof value === "number" && Number.isFinite(value) ? value : null;
  $: goal = Number.isFinite(target) ? target : min;
  // The track runs to the target, or on to the value once it passes it.
  $: end = max ?? Math.max(goal, amount ?? goal);
  $: span = end - min;
  $: pctOf = (/** @type {number} */ at) =>
    span > 0 ? Math.min(Math.max(((at - min) / span) * 100, 0), 100) : 0;
  $: valuePct = amount === null ? 0 : pctOf(amount);
  $: targetPct = pctOf(goal);
  $: expectedPct =
    typeof expected === "number" && Number.isFinite(expected)
      ? pctOf(expected)
      : null;
  $: attainment =
    goal - min > 0 && amount !== null ? (amount - min) / (goal - min) : null;
  $: formatValue = resolveFormat(format, effectiveLocale);
  $: pace =
    amount === null
      ? "none"
      : positive === "down"
        ? amount > goal
          ? "over"
          : "none"
        : amount >= goal
          ? "met"
          : expectedPct === null
            ? "none"
            : amount > /** @type {number} */ (expected)
              ? "ahead"
              : amount < /** @type {number} */ (expected)
                ? "behind"
                : "onPace";
  $: text =
    amount === null
      ? "–"
      : `${formatValue(amount)} ${words.of} ${formatValue(goal)}`;
  $: name = [
    label,
    [
      text,
      attainment === null
        ? ""
        : formatPercent(attainment, { locale: effectiveLocale, digits: 0 }),
      pace === "none" ? "" : words[/** @type {keyof typeof words} */ (pace)],
    ]
      .filter(Boolean)
      .join(", "),
  ]
    .filter(Boolean)
    .join(": ");
</script>

<div
  bind:this={ref}
  class:bx--viz-target={true}
  class:bx--viz-target--sm={size === "sm"}
  class:bx--viz-target--lg={size === "lg"}
  class:bx--viz-target--limit={positive === "down"}
  class:bx--viz-target--over={pace === "over"}
  class:bx--viz-target--behind={pace === "behind"}
  class:bx--viz-target--met={pace === "met"}
  class:bx--viz-target--ahead={pace === "ahead"}
  class:bx--viz-target--on-pace={pace === "onPace"}
  role={label ? "img" : undefined}
  aria-label={label ? name : undefined}
  aria-hidden={label || showValue ? undefined : "true"}
  style:--bx-viz-number={showValue ? numberWidth : undefined}
  {...$$restProps}
>
  <!-- Every layer shares one grid cell, so the graphic mirrors in RTL. -->
  <span class:bx--viz-target__track={true}>
    <span class:bx--viz-target__measure={true} style:--bx-viz-pct={valuePct}
    ></span>
    {#if expectedPct !== null}
      <span
        class:bx--viz-target__expected={true}
        style:--bx-viz-pct={expectedPct}
      ></span>
    {/if}
    <span class:bx--viz-target__goal={true} style:--bx-viz-pct={targetPct}
    ></span>
  </span>
  {#if showValue}
    <span class:bx--viz-target__value={true}><bdi>{text}</bdi></span>
  {/if}
</div>
