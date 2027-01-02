<script>
  /** @restProps {div} */

  /**
   * Specify the variance: actual minus plan, or any signed difference.
   * @type {undefined | number | null}
   */
  export let value = undefined;

  /**
   * Specify the variance that fills a whole side. Give every indicator in
   * a table the same one so their bars compare. Defaults to the value's own
   * magnitude, which fills the bar.
   * @type {undefined | number}
   */
  export let max = undefined;

  /**
   * Specify which direction is good. `"down"` suits cost and latency.
   * @type {"up" | "down"}
   */
  export let positive = "up";

  /**
   * Specify how the variance is written: `Intl.NumberFormat` options or a
   * function. A sign is always added.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify one color for both directions, for a change that is neither good
   * nor bad. Leave unset to color by `positive`.
   * @type {undefined | import("../utils/tokens.js").VizColor}
   */
  export let color = undefined;

  /** Set to `false` to hide the written variance */
  export let showValue = true;

  /**
   * Specify the room for the written variance, as a CSS length. Give every
   * indicator in a column the same one, so their zero lines and bars line up.
   */
  export let numberWidth = "7ch";

  /**
   * Specify the accessible name, such as the metric. The variance is
   * appended to it. Leave empty when the text around the bar says enough.
   */
  export let label = "";

  /**
   * Specify the size.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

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
  import { formatChange } from "../utils/format-change.js";
  import { vizColor } from "../utils/tokens.js";

  const localeContext = getLocaleContext();

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: plain = vizColor(color);
  $: amount =
    typeof value === "number" && Number.isFinite(value) ? value : null;
  $: bound =
    typeof max === "number" && Number.isFinite(max) && max > 0
      ? max
      : Math.abs(amount ?? 0);
  $: pct =
    amount === null || bound === 0
      ? 0
      : Math.min(100, (Math.abs(amount) / bound) * 100);
  $: text =
    amount === null
      ? "–"
      : ((typeof format === "function"
          ? formatChange(amount, { format })
          : formatChange(amount, {
              locale: effectiveLocale,
              compact: format === undefined,
              formatOptions: format,
            })) ?? "–");
  $: tone =
    plain || amount === null || amount === 0
      ? "neutral"
      : amount > 0 === (positive === "up")
        ? "favorable"
        : "unfavorable";
</script>

<div
  bind:this={ref}
  class:bx--viz-variance={true}
  class:bx--viz-variance--sm={size === "sm"}
  class:bx--viz-variance--lg={size === "lg"}
  class:bx--viz-variance--favorable={tone === "favorable"}
  class:bx--viz-variance--unfavorable={tone === "unfavorable"}
  style:--bx-viz-color={plain}
  style:--bx-viz-number={showValue ? numberWidth : undefined}
  role={label ? "img" : undefined}
  aria-label={label ? `${label}, ${text}` : undefined}
  aria-hidden={label || showValue ? undefined : "true"}
  {...$$restProps}
>
  <!-- Two halves around the zero line. A bar grows from it toward its sign. -->
  <div class:bx--viz-variance__track={true}>
    <div class:bx--viz-variance__half={true}>
      {#if amount !== null && amount < 0}
        <div class:bx--viz-variance__bar={true} style:--bx-viz-pct={pct}></div>
      {/if}
    </div>
    <div
      class:bx--viz-variance__half={true}
      class:bx--viz-variance__half--positive={true}
    >
      {#if amount !== null && amount > 0}
        <div class:bx--viz-variance__bar={true} style:--bx-viz-pct={pct}></div>
      {/if}
    </div>
  </div>
  {#if showValue}
    <!-- In a right-to-left page, `bdi` keeps "+18K" from reading "18K+". -->
    <span class:bx--viz-variance__value={true}><bdi>{text}</bdi></span>
  {/if}
</div>
