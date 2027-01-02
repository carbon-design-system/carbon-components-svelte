<script>
  /**
   * @restProps {span}
   * @slot {{}} - The name of the column.
   */

  /**
   * Specify what the cells of the column show.
   * @type {"trend" | "share" | "target" | "change"}
   */
  export let kind = "share";

  /** Specify the end of the scale, the same as in the cells */
  export let max = 1;

  /** Specify the limit. Only applies when `kind` is `"target"`. */
  export let target = 1;

  /** Specify the start of the time shown, such as `"Jan"`. Only applies when `kind` is `"trend"`. */
  export let start = "";

  /** Specify the end of the time shown, such as `"Dec"`. Only applies when `kind` is `"trend"`. */
  export let end = "";

  /**
   * Specify how the ends of the scale are written: `Intl.NumberFormat`
   * options or a function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the locale of the numbers.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /** Specify the room for the number, the same as in the cells */
  export let numberWidth = "3rem";

  /**
   * Set to `true` to show only the name of the column. Below 672px, the scale
   * is always hidden.
   */
  export let hideGraphic = false;

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLSpanElement}
   */
  export let ref = null;

  import { getLocaleContext } from "../../utils/locale-context.js";
  import { formatCellChange, formatCellNumber } from "../utils/format-cell.js";

  const localeContext = getLocaleContext();

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: zero = formatCellNumber(0, { maximumFractionDigits: 0 }, effectiveLocale);
  $: first =
    kind === "trend"
      ? start
      : kind === "change"
        ? formatCellChange(-max, format, effectiveLocale)
        : zero;
  $: last =
    kind === "trend"
      ? end
      : kind === "change"
        ? formatCellChange(max, format, effectiveLocale)
        : kind === "target"
          ? ""
          : formatCellNumber(max, format, effectiveLocale);
  $: mark =
    kind === "change"
      ? { text: zero, at: 0.5 }
      : kind === "target" && max > 0
        ? {
            text: formatCellNumber(target, format, effectiveLocale),
            at: Math.min(Math.max(target / max, 0), 1),
          }
        : undefined;
</script>

<span
  bind:this={ref}
  class:bx--scale-header={true}
  style:--bx-cell-number={numberWidth}
  {...$$restProps}
>
  <span class:bx--scale-header__name={true}><slot /></span>
  {#if !hideGraphic}
    <span class:bx--scale-header__scale={true} aria-hidden="true">
      <!-- Time runs left to right in every language, as the lines do. -->
      <span
        class:bx--scale-header__ends={true}
        dir={kind === "trend" ? "ltr" : undefined}
      >
        <bdi>{first}</bdi>
        {#if mark}
          <!-- A bdi has a direction of its own, so its parent has the place. -->
          <span
            class:bx--scale-header__mark={true}
            style:--bx-viz-pct={mark.at * 100}><bdi>{mark.text}</bdi></span
          >
        {/if}
        <bdi>{last}</bdi>
      </span>
    </span>
  {/if}
</span>
