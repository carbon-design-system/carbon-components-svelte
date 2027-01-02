<script>
  /** @restProps {span} */

  /** Specify the part */
  export let value = 0;

  /** Specify the whole */
  export let total = 100;

  /**
   * Specify the accessible name. The share is appended to it.
   * Leave empty when the text beside the bar says enough.
   */
  export let label = "";

  /** Specify the text written after the percentage. Set to `""` for none. */
  export let suffix = "of total";

  /** Set to `true` to hide the percentage and the suffix */
  export let hideValue = false;

  /** Specify the maximum number of fraction digits */
  export let fractionDigits = 0;

  /**
   * Specify the color.
   * @type {import("../utils/tokens.js").VizColor}
   */
  export let color = "interactive";

  /**
   * Specify the size.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /**
   * Set to `true` to fill the parent's width instead of a fixed track.
   * Bars below each other keep one track length, whatever their text.
   */
  export let fullWidth = false;

  /**
   * Specify the locale.
   * @type {undefined | string}
   */
  export let locale = undefined;

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLSpanElement}
   */
  export let ref = null;

  import { getLocaleContext } from "../../utils/locale-context.js";
  import { formatPartialShare } from "../utils/format-compact.js";
  import { vizColor } from "../utils/tokens.js";

  const localeContext = getLocaleContext();

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: share =
    Number.isFinite(value) && Number.isFinite(total) && total > 0
      ? Math.min(Math.max(value / total, 0), 1)
      : null;
  $: write = (/** @type {number} */ ratio) =>
    [
      formatPartialShare(ratio, {
        locale: effectiveLocale,
        digits: fractionDigits,
      }),
      suffix,
    ]
      .filter(Boolean)
      .join(" ");
  $: text = share === null ? "" : write(share);
  $: widestText = `${fractionDigits > 0 ? ">" : ""}${write(fractionDigits > 0 ? 8 / 9 : 1)}`;
  $: name = [label, text].filter(Boolean).join(": ");
  $: showText = !hideValue && text !== "";
</script>

<span
  bind:this={ref}
  class:bx--viz-share={true}
  class:bx--viz-share--sm={size === "sm"}
  class:bx--viz-share--lg={size === "lg"}
  class:bx--viz-share--full-width={fullWidth}
  role={label ? "img" : undefined}
  aria-label={label ? name : undefined}
  aria-hidden={label || showText ? undefined : "true"}
  style:--bx-viz-color={vizColor(color)}
  {...$$restProps}
>
  <span
    class:bx--viz-share__track={true}
    style:--bx-viz-pct={(share ?? 0) * 100}
  >
    <span
      class:bx--viz-share__fill={true}
      class:bx--viz-share__fill--empty={!share}
    ></span>
  </span>
  {#if showText}
    <span
      class:bx--viz-share__value={true}
      data-widest={fullWidth ? widestText : undefined}><bdi>{text}</bdi></span
    >
  {/if}
</span>
