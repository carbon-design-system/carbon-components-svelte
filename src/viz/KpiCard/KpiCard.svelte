<script>
  /**
   * @slot {{ formattedValue: string }} value
   * @slot {{}} chart
   * @slot {{}} footer
   * @slot {{}} error
   */

  /** @restProps {div | a} */

  /** Specify the name of the metric */
  export let label = "";

  /** Specify a line under the name: the unit, the definition, the period */
  export let subtitle = "";

  /**
   * Specify a status beside the name, as a shape indicator, for a metric
   * over a threshold or a source that is degraded.
   * @type {"failed" | "critical" | "high" | "medium" | "low" | "cautious" | "undefined" | "stable" | "informative" | "incomplete" | "draft" | undefined}
   */
  export let status = undefined;

  /** Specify the text beside the status shape. Defaults to the status. */
  export let statusLabel = "";

  /**
   * Specify when the value was fetched, written under the card so stale
   * data says so: a `Date`, a timestamp, or ready-made text.
   * @type {Date | number | string | undefined}
   */
  export let asOf = undefined;

  /** Specify the words before `asOf` */
  export let asOfLabel = "As of";

  /** Set to `true` to show the error state instead of the value */
  export let error = false;

  /**
   * Specify the text shown in the error state, above the `error` slot. Set
   * to `""` to leave the whole place to the slot.
   */
  export let errorText = "Could not load this metric";

  /** Specify the text shown under the dash of a missing `value` */
  export let emptyText = "No data";

  /**
   * Obtain a reference to the tile element.
   * @bindable readonly
   * @type {null | HTMLDivElement | HTMLAnchorElement}
   */
  export let ref = null;

  /**
   * Specify the value. A missing or non-finite value renders a dash.
   * @type {number | null | undefined}
   */
  export let value = undefined;

  /**
   * Specify how the value is written: `Intl.NumberFormat` options or a
   * function. Defaults to compact notation.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the change against a baseline. Leave unset for no delta.
   * @type {number | null | undefined}
   */
  export let delta = undefined;

  /**
   * Specify how the delta is written.
   * @type {"number" | "percent" | Intl.NumberFormatOptions | ((value: number) => string)}
   */
  export let deltaFormat = "percent";

  /** Specify what the delta is against, such as "vs last month" */
  export let deltaLabel = "";

  /**
   * Specify which direction is good.
   * Set to `"down"` for metrics where lower is better, such as churn.
   * @type {"up" | "down"}
   */
  export let positive = "up";

  /**
   * Override the text announced for the change, such as to translate it.
   * @type {string | ((change: { direction: "up" | "down" | "flat" | "none"; amount: string }) => string) | undefined}
   */
  export let deltaDescription = undefined;

  /**
   * Specify a link. The whole card becomes one.
   * @type {string | undefined}
   */
  export let href = undefined;

  /** Set to `true` while the value loads */
  export let loading = false;

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  import ShapeIndicator from "../../ShapeIndicator/ShapeIndicator.svelte";
  import SkeletonText from "../../SkeletonText/SkeletonText.svelte";
  import ClickableTile from "../../Tile/ClickableTile.svelte";
  import Tile from "../../Tile/Tile.svelte";
  import { getDateTimeFormatter } from "../../utils/intl-formatter-cache.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import DeltaIndicator from "../DeltaIndicator/DeltaIndicator.svelte";
  import { resolveFormat } from "../utils/format-compact.js";

  const localeContext = getLocaleContext();

  // Untyped, since `ref` is an anchor in one and a div in the other.
  const TILES = /** @type {any} */ ({ link: ClickableTile, plain: Tile });

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: formatValue = resolveFormat(format, effectiveLocale);
  $: formattedValue =
    typeof value === "number" && Number.isFinite(value)
      ? formatValue(value)
      : "";
  // A filled `value` slot may write something that isn't a number.
  $: empty = formattedValue === "" && !$$slots.value;
  $: hasDelta = delta !== undefined && !loading && !error;
  $: asOfText =
    typeof asOf === "string"
      ? asOf
      : asOf === undefined || asOf === null || Number.isNaN(Number(asOf))
        ? ""
        : getDateTimeFormatter(effectiveLocale, {
            dateStyle: "medium",
            timeStyle: "short",
          }).format(asOf instanceof Date ? asOf : new Date(asOf));
</script>

<svelte:component
  this={href ? TILES.link : TILES.plain}
  {href}
  bind:ref
  aria-busy={loading ? "true" : undefined}
  {...$$restProps}
  class={["bx--viz-kpi", $$restProps.class].filter(Boolean).join(" ")}
>
  <div class:bx--viz-kpi__head={true}>
    <div class:bx--viz-kpi__label={true}>{label}</div>
    {#if status}
      <ShapeIndicator kind={status} label={statusLabel || status} />
    {/if}
  </div>
  {#if subtitle}
    <div class:bx--viz-kpi__subtitle={true}>{subtitle}</div>
  {/if}
  {#if loading}
    <div class:bx--viz-kpi__skeleton={true}>
      <SkeletonText heading width="60%" />
    </div>
  {:else if error}
    <div class:bx--viz-kpi__error={true}>
      {#if errorText}
        <span>{errorText}</span>
      {/if}
      <slot name="error" />
    </div>
  {:else}
    <div class:bx--viz-kpi__row={true}>
      <span class:bx--viz-kpi__value={true}>
        {#if empty}
          <span aria-hidden="true">–</span>
        {:else}
          <bdi
            ><slot name="value" formattedValue={formattedValue || "–"}
              >{formattedValue}</slot
            ></bdi
          >
        {/if}
      </span>
      {#if empty}
        <span class:bx--viz-kpi__empty={true}>{emptyText}</span>
      {:else if hasDelta}
        <DeltaIndicator
          value={delta}
          format={deltaFormat}
          label={deltaLabel}
          description={deltaDescription}
          {positive}
          locale={effectiveLocale}
        />
      {/if}
    </div>
  {/if}
  {#if $$slots.chart}
    <!-- The value and the delta already say it, so the picture is decorative. -->
    <div class:bx--viz-kpi__chart={true} aria-hidden="true">
      <slot name="chart" />
    </div>
  {/if}
  {#if $$slots.footer}
    <div class:bx--viz-kpi__footer={true}>
      <slot name="footer" />
    </div>
  {/if}
  {#if asOfText}
    <div class:bx--viz-kpi__as-of={true}>{asOfLabel} {asOfText}</div>
  {/if}
</svelte:component>
