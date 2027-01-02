<script>
  /**
   * @template {string | number} [Id=string]
   */

  /** @restProps {span} */

  /**
   * Specify the stages, in order.
   * @type {ReadonlyArray<import("../utils/funnel.js").FunnelStage<Id>>}
   */
  export let stages = [];

  /**
   * Specify the accessible name. The overall conversion is appended to it.
   * Leave empty to mark the funnel as decorative.
   */
  export let label = "";

  /**
   * Specify the variant.
   * `"steps"` draws one segment per stage, stepping down in height.
   * `"completion"` reduces the funnel to one bar filled to the overall conversion.
   * @type {"steps" | "completion"}
   */
  export let variant = "steps";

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

  /** Set to `true` to hide the percentage next to the `"completion"` bar */
  export let hideValue = false;

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Override the words used in the accessible name.
   * @type {{ conversion?: string }}
   */
  export let translations = {};

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLSpanElement}
   */
  export let ref = null;

  import { getLocaleContext } from "../../utils/locale-context.js";
  import { formatPercent } from "../utils/format-compact.js";
  import { getFunnelStats } from "../utils/funnel.js";
  import { vizColor } from "../utils/tokens.js";

  const localeContext = getLocaleContext();

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: funnel = getFunnelStats(stages);
  $: overall =
    funnel.overallRate === null
      ? ""
      : formatPercent(funnel.overallRate, {
          locale: effectiveLocale,
          digits: 1,
        });
  $: words = { conversion: "overall conversion", ...translations };
  $: name = [label, overall ? `${words.conversion} ${overall}` : ""]
    .filter(Boolean)
    .join(": ");
  $: showValue = variant === "completion" && !hideValue && overall !== "";
</script>

<span
  bind:this={ref}
  class:bx--viz-micro-funnel={true}
  class:bx--viz-micro-funnel--sm={size === "sm"}
  class:bx--viz-micro-funnel--lg={size === "lg"}
  class:bx--viz-micro-funnel--completion={variant === "completion"}
  role={label ? "img" : undefined}
  aria-label={label ? name : undefined}
  aria-hidden={label || showValue ? undefined : "true"}
  style:--bx-viz-color={vizColor(color)}
  {...$$restProps}
>
  {#if variant === "completion"}
    <span
      class:bx--viz-micro-funnel__track={true}
      style:--bx-viz-pct={(funnel.overallRate ?? 0) * 100}
    >
      <span class:bx--viz-micro-funnel__fill={true}></span>
    </span>
    {#if showValue}
      <span class:bx--viz-micro-funnel__value={true}><bdi>{overall}</bdi></span>
    {/if}
  {:else}
    {#each funnel.rows as row (row.stage.id)}
      <span
        class:bx--viz-micro-funnel__step={true}
        style:--bx-viz-pct={row.stats.pct}
      ></span>
    {/each}
  {/if}
</span>
