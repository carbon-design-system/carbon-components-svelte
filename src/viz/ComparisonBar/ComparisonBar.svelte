<script>
  /** @restProps {div} */

  /** Specify the current value */
  export let value = 0;

  /**
   * Specify the value to compare against.
   * @type {number | null | undefined}
   */
  export let previous = undefined;

  /** Specify the label of the current row */
  export let valueLabel = "Current";

  /** Specify the label of the comparison row */
  export let previousLabel = "Previous";

  /** Specify the accessible name, used as the table caption */
  export let label = "";

  /** Set to `true` to show the relative change next to the bars */
  export let showDelta = false;

  /**
   * Specify which direction is good. Passed to the delta.
   * @type {"up" | "down"}
   */
  export let positive = "up";

  /**
   * Override the text announced for the change. Passed to the delta.
   * @type {string | ((change: { direction: "up" | "down" | "flat" | "none"; amount: string }) => string) | undefined}
   */
  export let deltaDescription = undefined;

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the color of the current bar. The comparison bar is always neutral.
   * @type {import("../utils/tokens.js").VizColor}
   */
  export let color = "interactive";

  /**
   * Specify the size.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Override the visually hidden column headers.
   * @type {{ period?: string; value?: string }}
   */
  export let headerLabels = {};

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { getLocaleContext } from "../../utils/locale-context.js";
  import DeltaIndicator from "../DeltaIndicator/DeltaIndicator.svelte";
  import { resolveFormat } from "../utils/format-compact.js";
  import { vizColor } from "../utils/tokens.js";

  const localeContext = getLocaleContext();

  /** @param {number | null | undefined} v */
  function clean(v) {
    return typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0;
  }

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: formatValue = resolveFormat(format, effectiveLocale);
  $: hasPrevious = typeof previous === "number" && Number.isFinite(previous);
  $: max = Math.max(clean(value), clean(previous));
  $: valuePct = max > 0 ? (clean(value) / max) * 100 : 0;
  $: previousPct = max > 0 ? (clean(previous) / max) * 100 : 0;
  // From zero or less there is no fair percent.
  $: change =
    hasPrevious && Number(previous) > 0 && Number.isFinite(value)
      ? value / Number(previous) - 1
      : null;
  $: headers = { period: "Period", value: "Value", ...headerLabels };
</script>

<div
  bind:this={ref}
  class:bx--viz-comparison-bar={true}
  class:bx--viz-comparison-bar--sm={size === "sm"}
  class:bx--viz-comparison-bar--lg={size === "lg"}
  style:--bx-viz-color={vizColor(color)}
  {...$$restProps}
>
  <table class:bx--viz-comparison-bar__table={true}>
    {#if label}
      <caption class:bx--visually-hidden={true}>
        {label}
      </caption>
    {/if}
    <thead class:bx--visually-hidden={true}>
      <tr>
        <th scope="col">{headers.period}</th>
        <td></td>
        <th scope="col">{headers.value}</th>
      </tr>
    </thead>
    <tbody>
      <tr style:--bx-viz-pct={valuePct}>
        <th scope="row" class:bx--viz-comparison-bar__label={true}>
          <span class:bx--viz-comparison-bar__name={true}>{valueLabel}</span>
        </th>
        <td class:bx--viz-comparison-bar__track-cell={true} aria-hidden="true">
          <div class:bx--viz-comparison-bar__bar={true}></div>
        </td>
        <td class:bx--viz-comparison-bar__value={true}>
          <bdi>{Number.isFinite(value) ? formatValue(value) : "–"}</bdi>
        </td>
      </tr>
      <tr
        class:bx--viz-comparison-bar__row--previous={true}
        class:bx--viz-comparison-bar__row--empty={!hasPrevious}
        style:--bx-viz-pct={previousPct}
      >
        <th scope="row" class:bx--viz-comparison-bar__label={true}>
          <span class:bx--viz-comparison-bar__name={true}>{previousLabel}</span>
        </th>
        <td class:bx--viz-comparison-bar__track-cell={true} aria-hidden="true">
          <div class:bx--viz-comparison-bar__bar={true}></div>
        </td>
        <td class:bx--viz-comparison-bar__value={true}>
          <bdi>{hasPrevious ? formatValue(Number(previous)) : "–"}</bdi>
        </td>
      </tr>
    </tbody>
  </table>
  {#if showDelta}
    <DeltaIndicator
      value={change}
      format="percent"
      {positive}
      description={deltaDescription}
      {size}
      locale={effectiveLocale}
    />
  {/if}
</div>
