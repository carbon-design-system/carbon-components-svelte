<script>
  /**
   * @template [T=any]
   */

  /**
   * @restProps {div}
   * @event {{ period: string; datum: T; originalEvent: Event }} select Fires when a period is activated by click, Enter, or Space.
   * @event {{ period: string; datum: T } | null} hover Fires when the pointer or keyboard focus moves to another period, and with `null` when it leaves.
   * @slot {{}} - Marks over the prices, such as a `ChartThreshold`.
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
   * Specify how to read how much was traded in a period: a key or a function.
   * It is drawn as bars under the prices, on a scale of its own.
   * @type {import("../utils/accessor.js").Accessor<T, number | null | undefined> | undefined}
   */
  export let volume = undefined;

  /**
   * Specify how to draw the price: a candle for each period, or a line through
   * the last prices.
   * @type {"candles" | "line"}
   */
  export let mode = "candles";

  /**
   * Specify the averages to draw over the prices, computed from the last
   * price of each period.
   * @type {ReadonlyArray<import("./stock-lines.js").StockOverlay>}
   */
  export let overlays = [];

  /**
   * Specify the indicators to draw under the prices, each in a pane of its
   * own with the same periods.
   * @type {ReadonlyArray<import("./stock-lines.js").StockIndicator>}
   */
  export let indicators = [];

  /** Specify an id, set on the group and used as the prefix of every id in it */
  export let id = useId("stock-chart");

  /** Specify the title over the prices, and the name of the group */
  export let title = "";

  /** Specify a longer description, for a screen reader */
  export let description = "";

  /** Specify the height of the price pane, in pixels */
  export let height = 288;

  /** Specify the height of the pane of an indicator, in pixels */
  export let indicatorHeight = 120;

  /**
   * Specify the width in pixels, or `"auto"` to fill the container.
   * @type {number | "auto"}
   */
  export let width = "auto";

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

  /**
   * Specify how prices are written: `Intl.NumberFormat` options or a function.
   * By default they are never shortened: 2,400, not 2.4K.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let yFormat = undefined;

  /**
   * Specify how the volume is written: `Intl.NumberFormat` options or a
   * function.
   * @type {import("../utils/format-compact.js").NumberFormat}
   */
  export let volumeFormat = { notation: "compact" };

  /**
   * Specify how a period is written on the axis.
   * @type {((x: number | Date | string) => string) | undefined}
   */
  export let xFormat = undefined;

  /**
   * Specify how a period is written in the tooltip and for a screen reader.
   * @type {((x: number | Date | string) => string) | undefined}
   */
  export let xLabelFormat = undefined;

  /**
   * Override the names of the prices, the volume, and the lines beside an
   * average.
   * @type {import("../utils/prices.js").PriceLabels & Partial<import("./stock-lines.js").StockWords> & { volume?: string }}
   */
  export let priceLabels = {};

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the prices do, or pass your own words for them.
   * @type {boolean | Partial<typeof import("../utils/describe.js").SUMMARY_WORDS>}
   */
  export let summary = true;

  /** Set to `false` to hide the grid */
  export let grid = true;

  /** Set to `false` to hide the legends of the averages and the indicators */
  export let legend = true;

  /**
   * Set to `false` to hide the tooltip and the ruler, or pass options:
   * `delay` for how long a pointer rests before it shows.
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
   * Specify whether to show the prices as a chart or as a table.
   * @type {"chart" | "table"}
   */
  export let view = "chart";

  /**
   * Specify the range of periods in view, as indexes. All panes share it.
   * `null` shows all.
   * @type {[number | Date, number | Date] | null}
   */
  export let zoom = null;

  /** Set to `true` to show a bar under the last pane to zoom with */
  export let zoomBar = false;

  /**
   * Specify an id to share the cursor with other charts. The panes always
   * share theirs.
   * @type {string | undefined}
   */
  export let syncId = undefined;

  /** Specify the title of the x (period) axis */
  export let xTitle = "";

  /** Specify the header of the periods in the table view */
  export let xHeader = "Period";

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /** Set to `true` to show the loading state */
  export let loading = false;

  /** Specify the text shown in place of the plot when there is no data */
  export let emptyText = "No data";

  /** Set to `true` to show the error state instead of the data */
  export let error = false;

  /** Specify the text shown in the error state */
  export let errorText = "Could not load this chart";

  /**
   * Obtain a reference to the root element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { createEventDispatcher } from "svelte";
  import { useId } from "../../utils/id-scope.js";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import Chart from "../Chart/Chart.svelte";
  import ChartAxis from "../Chart/ChartAxis.svelte";
  import ChartBars from "../Chart/ChartBars.svelte";
  import ChartCandles from "../Chart/ChartCandles.svelte";
  import ChartGrid from "../Chart/ChartGrid.svelte";
  import ChartLegend from "../Chart/ChartLegend.svelte";
  import ChartLine from "../Chart/ChartLine.svelte";
  import ChartPriceRows from "../Chart/ChartPriceRows.svelte";
  import ChartRuler from "../Chart/ChartRuler.svelte";
  import ChartThreshold from "../Chart/ChartThreshold.svelte";
  import ChartToolbar from "../Chart/ChartToolbar.svelte";
  import ChartTooltip from "../Chart/ChartTooltip.svelte";
  import ChartZoomBar from "../Chart/ChartZoomBar.svelte";
  import { extentOf } from "../Chart/extent.js";
  import { labelWidth } from "../Chart/label-layout.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { describePrices, pickPeriod, readPeriods } from "../utils/prices.js";
  import { niceDomain, ticks } from "../utils/ticks.js";
  import { hiddenLines, indicatorPanes, overlayLines } from "./stock-lines.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();

  const WORDS = {
    volume: "Volume",
    upper: "upper",
    lower: "lower",
    signal: "Signal",
    histogram: "Histogram",
  };
  /** The part of the plot the tallest volume takes, and the room it needs. */
  const VOLUME_SHARE = 0.25;
  const VOLUME_ROOM = 0.38;
  /** From the widest number on an axis to the ends of its room. */
  const AXIS_GAP = 16;
  /** Under a plot without an axis of periods, half a line of text. */
  const NO_AXIS = 8;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: words = { ...WORDS, ...priceLabels };
  $: periods = readPeriods(data, { x, open, high, low, close, volume });
  $: prices = describePrices(periods, {
    priceLabels,
    yFormat,
    locale: effectiveLocale,
    summary: typeof summary === "object" ? summary : undefined,
  });
  $: lines = overlayLines(
    periods.map((period) => period.close),
    overlays,
    words,
  );
  $: solid = lines.filter((line) => line.around === undefined).map(keyOf);
  $: dashed = lines.filter((line) => line.around !== undefined).map(keyOf);
  /** @type {ReadonlyArray<string | number>} */
  let hidden = [];
  $: hidden = hiddenLines(hidden, lines);
  $: volumes = extentOf(periods.map((period) => period.volume));
  $: rows = [
    ...prices.rows,
    ...lines.flatMap(({ key, values }) => rowsOf(key, values, periods)),
    ...(volumes
      ? rowsOf(
          words.volume,
          periods.map((period) => period.volume),
          periods,
        )
      : []),
  ];
  $: colors = {
    ...prices.colors,
    ...(mode === "line" && { [prices.labels.close]: "interactive" }),
    ...Object.fromEntries(lines.map(({ key, color }) => [key, color])),
    [words.volume]: "neutral",
  };
  $: span = extentOf([
    ...periods.flatMap((period) => [period.low, period.high]),
    ...lines.flatMap((line) => line.values),
  ]);
  /** @type {[number, number] | "nice"} */
  let yDomain = "nice";
  $: yDomain = span && volumes ? withRoom(span) : "nice";
  $: panes =
    error || !(loading || periods.length > 0)
      ? []
      : indicatorPanes(periods, indicators, words);
  $: margin = { left: axisRoom(span, panes, writePrice), right: 16 };
  $: tight = { ...margin, bottom: NO_AXIS };
  $: writePrice = resolveFormat(prices.format, effectiveLocale);
  $: overview = periods.map((period, i) => ({ x: i, y: period.close }));

  /** @param {{ key: string }} line */
  function keyOf(line) {
    return line.key;
  }

  /**
   * @param {string} series
   * @param {ReadonlyArray<number | null>} values
   * @param {typeof periods} list
   */
  function rowsOf(series, values, list) {
    return list.map((period, i) => ({
      x: period.x,
      series,
      value: values[i],
      datum: period.datum,
    }));
  }

  /**
   * The prices, and room under them for the volume. A price above zero keeps
   * the axis above it too.
   * @param {[number, number]} extent
   */
  function withRoom([lowest, highest]) {
    const from = lowest - (highest - lowest) * VOLUME_ROOM;
    return niceDomain(lowest >= 0 ? Math.max(0, from) : from, highest, 5);
  }

  /**
   * One margin for all panes, so the periods stand under each other.
   * @param {typeof span} extent
   * @param {typeof panes} list
   * @param {typeof writePrice} write
   */
  function axisRoom(extent, list, write) {
    const texts = [
      ...(extent ? ticks(...niceDomain(...extent, 5), 5) : []).map(write),
      ...list.flatMap(({ yDomain: domain, rows: values }) =>
        (typeof domain === "string"
          ? (extentOf(values.map((row) => row.value)) ?? [])
          : domain
        ).map((value) => value.toFixed(1)),
      ),
    ];
    return (
      Math.ceil(Math.max(0, ...texts.map((text) => labelWidth(text)))) +
      AXIS_GAP
    );
  }

  /** @param {CustomEvent<{ datum: import("../utils/prices.js").PriceRow<T>; originalEvent: Event }>} event */
  function onSelect({ detail: { datum, originalEvent } }) {
    dispatch("select", { ...pickPeriod(datum), originalEvent });
  }

  $: priceAria = title
    ? {}
    : {
        "aria-label": $$restProps["aria-label"],
        "aria-labelledby": $$restProps["aria-labelledby"],
      };
</script>

<div
  bind:this={ref}
  {id}
  class:bx--viz-stock={true}
  role="group"
  aria-label={title || undefined}
  {...$$restProps}
>
  <!-- Prices move far from zero, which would squash them. -->
  <Chart
    bind:zoom
    bind:view
    bind:hidden
    data={rows}
    x="x"
    y="value"
    series="series"
    secondary={volumes ? [words.volume] : []}
    id="{id}-prices"
    syncId={syncId ?? id}
    yFormat={prices.format}
    y2Format={volumeFormat}
    y2Domain={[0, (volumes?.[1] ?? 0) / VOLUME_SHARE || 1]}
    zero={false}
    summary={summary && prices.summary}
    {title}
    {...priceAria}
    {description}
    {height}
    {width}
    {colors}
    margin={panes.length > 0 ? tight : margin}
    {yDomain}
    {xFormat}
    {xLabelFormat}
    {xHeader}
    locale={effectiveLocale}
    {loading}
    {error}
    on:select={onSelect}
    on:hover={({ detail }) =>
      dispatch(
        "hover",
        detail?.points[0] ? pickPeriod(detail.points[0].datum) : null,
      )}
  >
    {#if grid}
      <ChartGrid />
    {/if}
    {#if panes.length === 0}
      <ChartAxis position="bottom" title={xTitle} />
    {/if}
    <ChartAxis position="left" />
    {#if volumes}
      <ChartBars series={[words.volume]} class="bx--viz-stock__volume" />
    {/if}
    {#if mode === "candles"}
      <ChartCandles candles={periods} {hollow} {upColor} {downColor} />
    {:else}
      <ChartLine series={[prices.labels.close]} points="hover" />
    {/if}
    {#if dashed.length > 0}
      <ChartLine series={dashed} points="none" dashed />
    {/if}
    {#if solid.length > 0}
      <ChartLine series={solid} points="none" />
    {/if}
    {#if tooltipProps}
      <ChartRuler />
    {/if}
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
            <ChartPriceRows {points} {prices} colored={lines.map(keyOf)} />
          </ChartTooltip>
        </slot>
      {/if}
    </svelte:fragment>
    <svelte:fragment slot="legend">
      {#if legend && solid.length > 0}
        <ChartLegend series={solid} showSingle />
      {/if}
    </svelte:fragment>
    <svelte:fragment slot="zoom">
      {#if zoomBar && panes.length === 0}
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
  {#each panes as pane (pane.index)}
    <Chart
      bind:zoom
      data={pane.rows}
      x="x"
      y="value"
      series="series"
      title={pane.title}
      colors={pane.colors}
      yDomain={pane.yDomain}
      zero={pane.type === "macd"}
      height={indicatorHeight}
      id="{id}-{pane.index}"
      syncId={syncId ?? id}
      reset={false}
      class="bx--viz-stock__pane"
      margin={pane.index < panes.length - 1 ? tight : margin}
      {width}
      {xFormat}
      {xLabelFormat}
      {xHeader}
      locale={effectiveLocale}
      {loading}
      {emptyText}
      on:select={onSelect}
    >
      {#if grid}
        <ChartGrid />
      {/if}
      {#if pane.index === panes.length - 1}
        <ChartAxis position="bottom" title={xTitle} />
      {/if}
      <ChartAxis position="left" />
      {#if pane.type === "rsi"}
        <ChartThreshold y={70} />
        <ChartThreshold y={30} />
      {/if}
      {#if pane.bars.length > 0}
        <ChartBars series={pane.bars} class="bx--viz-stock__volume" />
      {/if}
      <ChartLine series={pane.lines} points="hover" />
      {#if tooltipProps}
        <ChartRuler />
      {/if}
      <svelte:fragment slot="tooltip">
        {#if tooltipProps}
          <ChartTooltip {...tooltipProps} />
        {/if}
      </svelte:fragment>
      <svelte:fragment slot="legend">
        {#if legend && pane.lines.length > 1}
          <ChartLegend series={pane.lines} />
        {/if}
      </svelte:fragment>
      <svelte:fragment slot="zoom">
        {#if zoomBar && pane.index === panes.length - 1}
          <ChartZoomBar {overview} />
        {/if}
      </svelte:fragment>
    </Chart>
  {/each}
</div>
