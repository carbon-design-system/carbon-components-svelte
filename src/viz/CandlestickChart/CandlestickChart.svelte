<script>
  /**
   * @template [T=any]
   */

  /**
   * @extendProps {"./price-chart-props.js"} PriceChartProps<T>
   * @restProps {figure}
   * @event {{ period: string; datum: T; originalEvent: Event }} select Fires when a period is activated by click, Enter, or Space.
   * @event {{ period: string; datum: T } | null} hover Fires when the pointer or keyboard focus moves to another period, and with `null` when it leaves.
   */

  /**
   * Specify the rows, one for each period. A row without all four prices is
   * left out.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the period from a row: a key or a function. The
   * periods stand side by side in the order of the data, so a day without
   * trade leaves no gap.
   * @type {import("../utils/accessor.js").Accessor<T, string | number>}
   */
  export let x;

  /**
   * Specify how to read the first price of a period: a key or a function.
   * @type {import("../utils/accessor.js").Accessor<T, number | null | undefined>}
   */
  export let open;

  /**
   * Specify how to read the highest price of a period: a key or a function.
   * @type {import("../utils/accessor.js").Accessor<T, number | null | undefined>}
   */
  export let high;

  /**
   * Specify how to read the lowest price of a period: a key or a function.
   * @type {import("../utils/accessor.js").Accessor<T, number | null | undefined>}
   */
  export let low;

  /**
   * Specify how to read the last price of a period: a key or a function.
   * @type {import("../utils/accessor.js").Accessor<T, number | null | undefined>}
   */
  export let close;

  /**
   * Specify the color of a rising candle.
   * @type {import("../utils/tokens.js").VizColor}
   */
  export let upColor = "success";

  /**
   * Specify the color of a falling candle.
   * @type {import("../utils/tokens.js").VizColor}
   */
  export let downColor = "error";

  /**
   * Set to `false` to fill a rising candle too. Then only the color tells a
   * rise from a fall.
   */
  export let hollow = true;

  /** Specify the gap around a candle, as a fraction of the slot */
  export let padding = 0.3;

  /**
   * Override the names of the prices in the tooltip, the table, and what a
   * screen reader hears.
   * @type {import("../utils/prices.js").PriceLabels}
   */
  export let priceLabels = {};

  /**
   * Specify how prices are written: `Intl.NumberFormat` options or a function.
   * By default they are never shortened: 2,400, not 2.4K.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let yFormat = undefined;

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them.
   * @type {boolean | Partial<typeof import("../utils/describe.js").SUMMARY_WORDS>}
   */
  export let summary = true;

  /** Set to `false` to hide the grid */
  export let grid = true;

  /**
   * Set to `false` to hide the tooltip, or pass options: `delay` for how
   * long a pointer rests before it shows.
   * @type {boolean | import("../Chart/model.js").TooltipOptions<import("../utils/prices.js").PriceRow<T>>}
   */
  export let tooltip = true;
  $: tooltipProps = tooltip === true ? {} : tooltip === false ? null : tooltip;

  /**
   * Set to `true` to show a toolbar with a data table view and downloads,
   * or pass the toolbar's own props, such as `filename` or `copy`.
   * @type {boolean | Partial<import("../Chart/ChartToolbar.svelte").ChartToolbarProps>}
   */
  export let toolbar = false;
  $: toolbarProps = toolbar === true ? {} : toolbar || {};

  /**
   * Specify whether to show the chart or its data as a table.
   * @type {"chart" | "table"}
   */
  export let view = "chart";

  /** Specify the title of the x (period) axis */
  export let xTitle = "";

  /** Specify the title of the y (price) axis */
  export let yTitle = "";

  /** Specify the header of the periods in the table view */
  export let xHeader = "Period";

  /**
   * Specify the selected period, by its name.
   * @type {string | null}
   */
  export let selected = null;

  /**
   * Specify the range of periods in view, as indexes. `null` shows all.
   * @type {[number | Date, number | Date] | null}
   */
  export let zoom = null;

  /** Set to `true` to show a bar under the chart to zoom with */
  export let zoomBar = false;

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /** Specify the text shown in place of the plot when there is no data */
  export let emptyText = "No data";

  /** Set to `true` to show the error state instead of the data */
  export let error = false;

  /** Specify the text shown in the error state */
  export let errorText = "Could not load this chart";

  /**
   * Obtain a reference to the figure element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import Chart from "../Chart/Chart.svelte";
  import ChartAxis from "../Chart/ChartAxis.svelte";
  import ChartCandles from "../Chart/ChartCandles.svelte";
  import ChartGrid from "../Chart/ChartGrid.svelte";
  import ChartPriceRows from "../Chart/ChartPriceRows.svelte";
  import ChartToolbar from "../Chart/ChartToolbar.svelte";
  import ChartTooltip from "../Chart/ChartTooltip.svelte";
  import ChartZoomBar from "../Chart/ChartZoomBar.svelte";
  import { describePrices, pickPeriod, readPeriods } from "../utils/prices.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: periods = readPeriods(data, { x, open, high, low, close });
  $: prices = describePrices(periods, {
    priceLabels,
    yFormat,
    locale: effectiveLocale,
    summary: typeof summary === "object" ? summary : undefined,
  });
  $: overview = periods.map((period, i) => ({ x: i, y: period.close }));
  /** @type {ReturnType<typeof prices.pointOf>} */
  let point = null;
  /** @type {ReturnType<typeof prices.pointOf>} */
  let given = null;
  $: movePoint(point, prices.pointOf(selected));

  /**
   * The period leads. Only the reset button of the chart takes the point away
   * by itself, and then the period goes too.
   * @param {typeof point} current
   * @param {typeof point} wanted
   */
  function movePoint(current, wanted) {
    if (current === null && given !== null) {
      given = null;
      selected = null;
    } else {
      given = wanted;
      point = wanted;
    }
  }
</script>

<!-- Prices move far from zero, which would squash them. -->
<Chart
  band
  bind:selected={point}
  bind:view
  bind:zoom
  bind:ref
  zero={false}
  {...$$restProps}
  data={prices.rows}
  x="x"
  y="value"
  series="series"
  colors={prices.colors}
  yFormat={prices.format}
  summary={summary && prices.summary}
  {xHeader}
  locale={effectiveLocale}
  {error}
  on:select={({ detail: { datum, originalEvent } }) => {
    selected = datum.x;
    dispatch("select", { ...pickPeriod(datum), originalEvent });
  }}
  on:hover={({ detail }) =>
    dispatch("hover", detail && pickPeriod(detail.points[0].datum))}
>
  {#if grid}
    <ChartGrid />
  {/if}
  <ChartAxis position="bottom" title={xTitle} />
  <ChartAxis position="left" title={yTitle} />
  <ChartCandles candles={periods} {padding} {hollow} {upColor} {downColor} />
  <slot />
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="toolbar">
    {#if toolbar}
      <ChartToolbar {...toolbarProps} />
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="tooltip">
    {#if tooltipProps}
      <slot name="tooltip">
        <ChartTooltip {...tooltipProps} let:xLabel let:points>
          <div class:bx--viz-chart-tooltip__title={true}>{xLabel}</div>
          <ChartPriceRows {points} {prices} />
        </ChartTooltip>
      </slot>
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="zoom">
    {#if zoomBar}
      <ChartZoomBar {overview} />
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</Chart>
