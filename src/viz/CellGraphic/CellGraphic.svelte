<script>
  /** @restProps {span} */

  /**
   * Specify what the graphic shows: a line for a trend, a bar for a share, a
   * bar with a limit, or a bar from zero for a change.
   * @type {"trend" | "share" | "target" | "change"}
   */
  export let kind = "share";

  /**
   * Specify the number. For a trend, it defaults to the last of `values`.
   * @type {number | null | undefined}
   */
  export let value = undefined;

  /**
   * Specify the values of the line. Only applies when `kind` is `"trend"`.
   * @type {ReadonlyArray<number | null | undefined>}
   */
  export let values = [];

  /**
   * Specify the end of the scale. Give every cell in a column the same one,
   * so their bars compare.
   */
  export let max = 1;

  /** Specify the limit. Only applies when `kind` is `"target"`. */
  export let target = 1;

  /**
   * Specify how the number is written: `Intl.NumberFormat` options or a
   * function. A change always has a sign.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the locale of the number.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Specify the room for the number, as a CSS length. Give every cell in a
   * column and its `ScaleHeader` the same one, so their graphics line up.
   */
  export let numberWidth = "3rem";

  /**
   * Set to `true` to show only the number. Below 672px, the graphic is
   * always hidden.
   */
  export let hideGraphic = false;

  /** Specify what a screen reader hears after a number over the limit */
  export let overText = "over budget";

  /**
   * Specify what a screen reader hears after the number, for what only the
   * graphic shows, such as the highest value of a trend.
   */
  export let description = "";

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLSpanElement}
   */
  export let ref = null;

  import { getLocaleContext } from "../../utils/locale-context.js";
  import ShareOfTotal from "../ShareOfTotal/ShareOfTotal.svelte";
  import Sparkline from "../Sparkline/Sparkline.svelte";
  import TargetIndicator from "../TargetIndicator/TargetIndicator.svelte";
  import VarianceIndicator from "../VarianceIndicator/VarianceIndicator.svelte";
  import { formatCellChange, formatCellNumber } from "../utils/format-cell.js";
  import {
    getTrendDomain,
    normalizeSparklineValues,
  } from "../utils/sparkline.js";

  const localeContext = getLocaleContext();

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: points = kind === "trend" ? normalizeSparklineValues(values) : [];
  $: domain = getTrendDomain(points);
  $: number =
    value === undefined && kind === "trend"
      ? [...points].reverse().find((point) => point !== null)
      : value;
  $: over = kind === "target" && typeof number === "number" && number > target;
  $: text =
    kind === "change"
      ? formatCellChange(number, format, effectiveLocale)
      : formatCellNumber(number, format, effectiveLocale);
  $: spoken = [over ? overText : "", description].filter(Boolean).join(", ");
</script>

<span
  bind:this={ref}
  class:bx--cell-graphic={true}
  class:bx--cell-graphic--over={over}
  style:--bx-cell-number={numberWidth}
  {...$$restProps}
>
  <span class:bx--cell-graphic__number={true}>
    <bdi>{text}</bdi>{#if spoken}<span class:bx--visually-hidden={true}
        >, {spoken}</span
      >{/if}
  </span>
  {#if !hideGraphic}
    <span class:bx--cell-graphic__graphic={true}>
      {#if kind === "trend"}
        <Sparkline
          values={points}
          min={domain.min}
          max={domain.max}
          strokeWidth={1.5}
          endPoint
        />
      {:else if kind === "target"}
        <TargetIndicator
          size="sm"
          positive="down"
          value={number}
          {target}
          {max}
        />
      {:else if kind === "change"}
        <VarianceIndicator
          showValue={false}
          color="interactive"
          value={number}
          {max}
        />
      {:else}
        <ShareOfTotal hideValue value={number ?? 0} total={max} />
      {/if}
    </span>
  {/if}
</span>
