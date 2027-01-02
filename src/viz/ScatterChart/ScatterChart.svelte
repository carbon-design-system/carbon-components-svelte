<script>
  /**
   * @template [T=any]
   */

  /**
   * @extendProps {"../Chart/Chart.svelte"} ChartProps<T>
   * @event {{ datum: T; series: string | number; index: number; originalEvent: Event }} select Fires when the focused point is activated by click, Enter, or Space.
   * @event {{ x: number; points: Array<{ datum: T; series: string | number; index: number; y: number }> } | null} hover Fires when the pointer or keyboard focus moves to another point, and with `null` when it leaves.
   * @event {{ series: string | number; hidden: boolean }} legend:toggle Fires when a series is shown or hidden.
   * @event {{ xDomain: [number, number]; yDomain: [number, number]; count: number }} update Fires after the data or its domain changes. Requires `emitUpdate`.
   */

  /**
   * Specify the rows, one per point.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify the x accessor: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => number | Date | string)}
   */
  export let x;

  /**
   * Specify the y accessor: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let y;

  /**
   * Specify the series accessor: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number) | undefined}
   */
  export let series = undefined;

  /**
   * Specify how to read a size from a row, which makes this a bubble chart:
   * a key or a function. The circle's area follows the value.
   * @type {import("../utils/accessor.js").Accessor<T, number | null | undefined> | undefined}
   */
  export let size = undefined;

  /**
   * Specify the smallest and largest radius, in pixels, when `size` is set.
   * @type {readonly [number, number]}
   */
  export let sizeRange = [4, 24];

  /** Specify the radius, in pixels, when there is no `size` */
  export let radius = 4;

  /**
   * Specify how the points are drawn: as SVG elements, as pixels on a
   * canvas, or whichever suits the count. Hover, the keyboard, and the
   * tooltip work the same either way.
   * @type {"auto" | "svg" | "canvas"}
   */
  export let renderer = "auto";

  /** Specify the point count above which `renderer="auto"` paints on a canvas */
  export let canvasThreshold = 5000;

  /** Specify the label of the size in the tooltip */
  export let sizeLabel = "Size";

  /**
   * Specify how sizes are written: `Intl.NumberFormat` options or a function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let sizeFormat = undefined;

  /**
   * Specify whether to label the points: `"auto"` keeps the labels that
   * do not collide, `"all"` draws every one.
   * @type {"none" | "auto" | "all"}
   */
  export let labels = "none";

  /**
   * Specify how to read a point's label from its row. Defaults to the
   * formatted y value.
   * @type {import("../utils/accessor.js").Accessor<T, string | number> | undefined}
   */
  export let label = undefined;

  /**
   * Set to `true` to pick an x range with a drag across the plot or with two
   * handles, or pass `startLabel` and `endLabel` to name the handles.
   * @type {boolean | { startLabel?: string; endLabel?: string }}
   */
  export let brushable = false;
  $: brushProps = brushable === true ? {} : brushable || null;

  /**
   * Specify the brushed x range. Bind it; `null` for none.
   * @type {[number | Date, number | Date] | null}
   */
  export let brush = null;

  /**
   * Specify every selected datum: Shift-click adds to it, a plain click
   * replaces it. Bind it.
   * @type {ReadonlyArray<{ series: string | number; index: number; key?: string | number }>}
   */
  export let selection = [];

  /**
   * Specify a symbol per series, so series tell apart without color:
   * `"auto"` cycles the symbols in series order, or a map names one per series.
   * @type {"auto" | Partial<Record<string, import("../Chart/shapes.js").Symbol>> | undefined}
   */
  export let symbols = undefined;

  /** Set to `false` to hide the grid */
  export let grid = true;

  /** Set to `false` to hide the legend */
  export let legend = true;

  /** Specify how many legend items show before the rest fold behind a "more" button */
  export let maxLegendItems = 8;

  /**
   * Set to `false` to hide the tooltip and the ruler, or pass options:
   * `sort` for the order of its rows, `maxRows` to fold the rest into one
   * line, `delay` for how long a pointer rests before it shows.
   * @type {boolean | import("../Chart/model.js").TooltipOptions<T>}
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
   * Set to `true` to show a zoom bar under the plot, for a time or numeric x.
   */
  export let zoomBar = false;

  /**
   * Specify the visible x range. `null` shows everything.
   * @type {[number | Date, number | Date] | null}
   */
  export let zoom = null;

  /**
   * Specify whether to show the chart or its data as a table.
   * @type {"chart" | "table"}
   */
  export let view = "chart";

  /** Specify the x axis title, also used for x in the tooltip */
  export let xTitle = "";

  /** Specify the y axis title, also used for y in the tooltip */
  export let yTitle = "";

  /**
   * Specify the hidden series keys.
   * @type {ReadonlyArray<string | number>}
   */
  export let hidden = [];

  /**
   * Specify the selected datum.
   * @type {{ series: string | number; index: number; key?: string | number } | null}
   */
  export let selected = null;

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

  import { setContext } from "svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import Chart from "../Chart/Chart.svelte";

  /** @type {Chart<T> | undefined} */
  let chart;

  /**
   * Append rows, or one row, after `data`. Rows pushed in one frame draw
   * once, on the next; with `maxRows`, the oldest fall off the front.
   * @param {T | ReadonlyArray<T>} rows
   * @returns {void}
   */
  export function push(rows) {
    chart?.push(rows);
  }

  import ChartAxis from "../Chart/ChartAxis.svelte";
  import ChartBrush from "../Chart/ChartBrush.svelte";
  import ChartGrid from "../Chart/ChartGrid.svelte";
  import ChartLegend from "../Chart/ChartLegend.svelte";
  import ChartPoints from "../Chart/ChartPoints.svelte";
  import ChartToolbar from "../Chart/ChartToolbar.svelte";
  import ChartTooltip from "../Chart/ChartTooltip.svelte";
  import ChartTooltipRow from "../Chart/ChartTooltipRow.svelte";
  import ChartZoomBar from "../Chart/ChartZoomBar.svelte";
  import { CHART_SEED_CONTEXT } from "../Chart/context.js";
  import { toAccessor } from "../utils/accessor.js";
  import { resolveFormat } from "../utils/format-compact.js";

  const localeContext = getLocaleContext();

  /** @type {() => import("../Chart/context.js").ChartSeed} */
  const seed = () => ({ yName: () => nameOf(yTitle, y, "y") });
  setContext(CHART_SEED_CONTEXT, seed);

  $: effectiveLocale =
    /** @type {string | undefined} */ ($$restProps.locale) ??
    $localeContext.locale;
  $: sizeOf = size === undefined ? undefined : toAccessor(size);
  $: painting =
    renderer === "canvas" ||
    (renderer === "auto" && data.length > canvasThreshold);
  $: writeSize = resolveFormat(sizeFormat, effectiveLocale);

  /**
   * The name of a measure in the tooltip: its title, or its field.
   * @param {string} title
   * @param {unknown} accessor
   * @param {string} fallback
   */
  function nameOf(title, accessor, fallback) {
    if (title) return title;
    if (typeof accessor !== "string") return fallback;
    return accessor.charAt(0).toUpperCase() + accessor.slice(1);
  }
</script>

<!-- Both axes are measures, so neither is forced to zero and x rounds out. -->
<Chart
  bind:this={chart}
  bind:zoom
  bind:hidden
  bind:selected
  bind:view
  bind:ref
  bind:brush
  bind:selection
  on:brush
  xDomain="nice"
  xHeader={nameOf(xTitle, x, "x")}
  zero={false}
  {data}
  {x}
  {y}
  {series}
  {error}
  {...$$restProps}
  on:select
  on:hover
  on:update
  on:legend:toggle
>
  {#if grid}
    <ChartGrid x />
  {/if}
  <ChartAxis position="bottom" title={xTitle} />
  <ChartAxis position="left" title={yTitle} />
  <slot name="below" />
  <ChartPoints
    symbol={symbols}
    {labels}
    {label}
    {radius}
    {size}
    {sizeRange}
    renderer={painting ? "canvas" : "svg"}
  />
  {#if brushProps}
    <ChartBrush {...brushProps} />
  {/if}
  <slot />
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="toolbar">
    {#if toolbar}
      <ChartToolbar {...toolbarProps} />
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="tooltip">
    {#if tooltipProps}
      <slot name="tooltip">
        <ChartTooltip {...tooltipProps} let:xLabel let:points>
          {#each points as point (point.series)}
            {#if series !== undefined}
              <div class:bx--viz-chart-tooltip__title={true}>
                <ChartTooltipRow
                  color={point.color}
                  label={String(point.series)}
                />
              </div>
            {/if}
            <ChartTooltipRow label={nameOf(xTitle, x, "x")} value={xLabel} />
            <ChartTooltipRow
              label={nameOf(yTitle, y, "y")}
              value={point.value}
            />
            {#if sizeOf}
              <ChartTooltipRow
                label={sizeLabel}
                value={writeSize(Number(sizeOf(point.datum, point.index)))}
              />
            {/if}
          {/each}
        </ChartTooltip>
      </slot>
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="zoom">
    {#if zoomBar}
      <ChartZoomBar />
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="legend">
    {#if legend}
      <ChartLegend maxItems={maxLegendItems} />
    {/if}
  </svelte:fragment>
</Chart>
