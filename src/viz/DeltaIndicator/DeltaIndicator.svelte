<script>
  /** @restProps {span} */

  /**
   * Specify the change. A missing or non-finite value renders a dash.
   * @type {number | null | undefined}
   */
  export let value = undefined;

  /**
   * Specify how to format the value.
   * `"percent"` treats it as a ratio, so `0.123` reads `+12.3%`.
   * Pass `Intl.NumberFormat` options or a function for anything else.
   * A sign is always added to non-zero values.
   * @type {"number" | "percent" | Intl.NumberFormatOptions | ((value: number) => string)}
   */
  export let format = "number";

  /**
   * Specify which direction is good.
   * Set to `"down"` for metrics where lower is better, such as churn or latency.
   * Only the color changes. The arrow always follows the sign.
   * @type {"up" | "down"}
   */
  export let positive = "up";

  /**
   * Treat an absolute change at or below this value as no change.
   */
  export let threshold = 0;

  /**
   * Specify the maximum number of fraction digits.
   * Defaults to `1`, or to the format's own default when `format` is an
   * options object, so a currency keeps its two decimals.
   * @type {number | undefined}
   */
  export let fractionDigits = undefined;

  /** Set to `false` to write large numbers in full instead of compact notation */
  export let compact = true;

  /** Specify trailing context, such as "vs last week" */
  export let label = "";

  /**
   * Set to `true` to hide the arrow.
   * The sign stays, so the direction never rests on color alone.
   */
  export let hideIcon = false;

  /**
   * Specify the size.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /**
   * Override the text announced to assistive technology, which is "Increased
   * by" or "Decreased by" and the amount, "No change", or "No change data".
   * A function gets the direction and the formatted amount without its sign,
   * to translate it.
   * @type {string | ((change: { direction: "up" | "down" | "flat" | "none"; amount: string }) => string) | undefined}
   */
  export let description = undefined;

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLSpanElement}
   */
  export let ref = null;

  import BuiltinArrowDown from "../../icons/ArrowDown.svelte";
  import BuiltinArrowUp from "../../icons/ArrowUp.svelte";
  import BuiltinSubtract from "../../icons/Subtract.svelte";
  import { getIconContext } from "../../utils/icon-context.js";
  import { formatChange } from "../utils/format-change.js";

  const {
    ArrowDown = BuiltinArrowDown,
    ArrowUp = BuiltinArrowUp,
    Subtract = BuiltinSubtract,
  } = getIconContext();

  const DASH = "–";
  const ICONS = { up: ArrowUp, down: ArrowDown, flat: Subtract };
  const ICON_SIZES = { sm: 12, md: 16, lg: 20 };

  /** @param {number} num */
  function formatValue(num) {
    if (typeof format === "function") return formatChange(num, { format });
    if (format && typeof format === "object") {
      return formatChange(num, {
        locale,
        digits: fractionDigits,
        compact,
        formatOptions: format,
      });
    }
    const shared = { locale, digits: fractionDigits ?? 1, compact };
    if (format === "percent") {
      return formatChange(num, { ...shared, percent: "ratio" });
    }
    return formatChange(num, shared);
  }

  $: change =
    typeof value === "number" && Number.isFinite(value) ? value : null;
  $: direction = getDirection(change, threshold);
  $: tone =
    direction === "flat" || direction === "none"
      ? "neutral"
      : direction === positive
        ? "success"
        : "error";
  $: formatted = change === null ? DASH : formatValue(change);
  $: amount =
    change === null
      ? ""
      : (formatValue(Math.abs(change)) ?? "").replace(/^\+/, "");
  $: announcement =
    typeof description === "function"
      ? description({ direction, amount })
      : (description ?? describe(direction, amount));

  /**
   * @param {number | null} num
   * @param {number} limit
   * @returns {"up" | "down" | "flat" | "none"}
   */
  function getDirection(num, limit) {
    if (num === null) return "none";
    if (Math.abs(num) <= limit) return "flat";
    return num > 0 ? "up" : "down";
  }

  /**
   * @param {"up" | "down" | "flat" | "none"} direction
   * @param {string} amount
   */
  function describe(direction, amount) {
    if (direction === "none") return "No change data";
    if (direction === "flat") return "No change";
    return `${direction === "up" ? "Increased" : "Decreased"} by ${amount}`;
  }
</script>

<span
  bind:this={ref}
  class:bx--viz-delta={true}
  class:bx--viz-delta--sm={size === "sm"}
  class:bx--viz-delta--lg={size === "lg"}
  class:bx--viz-delta--success={tone === "success"}
  class:bx--viz-delta--error={tone === "error"}
  class:bx--viz-delta--neutral={tone === "neutral"}
  {...$$restProps}
>
  {#if !hideIcon && direction !== "none"}
    <svelte:component
      this={ICONS[direction]}
      size={ICON_SIZES[size] ?? 16}
      class="bx--viz-delta__icon"
    />
  {/if}
  <!-- In a right-to-left page, `bdi` keeps "+18K" from reading "18K+". -->
  <span class:bx--viz-delta__value={true} aria-hidden="true"
    ><bdi>{formatted}</bdi></span
  >
  <span class:bx--visually-hidden={true}>{announcement}</span>
  {#if label}
    <span class:bx--viz-delta__label={true}>{label}</span>
  {/if}
</span>
