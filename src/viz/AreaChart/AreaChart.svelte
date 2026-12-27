<script>
  /**
   * @template [T=any]
   */

  /**
   * @extendProps {"../Chart/Chart.svelte"} ChartProps<T>
   * @event {{ datum: T; series: string | number; index: number; originalEvent: Event }} select Fires when the focused datum is activated by click, Enter, or Space.
   * @event {{ x: number; points: Array<{ datum: T; series: string | number; index: number; y: number }> } | null} hover Fires when the pointer or keyboard focus moves to another x, and with `null` when it leaves.
   * @event {{ series: string | number; hidden: boolean }} legend:toggle Fires when a series is shown or hidden.
   * @event {{ xDomain: [number, number]; yDomain: [number, number]; count: number }} update Fires after the data or its domain changes. Requires `emitUpdate`.
   */

  /**
   * Specify the x accessor: a property name or a function.
   * Dates make a time axis and strings a categorical one.
   * @type {(keyof T & string) | ((row: T, index: number) => number | Date | string)}
   */
  export let x;

  /**
   * Specify the y accessor: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let y;

  /**
   * Specify how series share the plot.
   * `"stacked"` piles them up, `"normalized"` shows each as a share from 0% to
   * 100%, and `"stream"` centers the stack on a middle line.
   * @type {"none" | "stacked" | "normalized" | "stream"}
   */
  export let stack = "none";

  /**
   * Specify the curve. `"monotone"` is smooth and never overshoots the data.
   * @type {"linear" | "step" | "step-before" | "step-after" | "monotone"}
   */
  export let curve = "linear";

  /**
   * Specify the fill opacity.
   * @type {number | undefined}
   */
  export let opacity = undefined;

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
   * Specify a fill pattern per series, so series tell apart in print and
   * under forced colors: `"auto"` cycles the patterns in series order, or
   * a map names one per series.
   * @type {"auto" | Partial<Record<string, import("../Chart/shapes.js").Pattern>> | undefined}
   */
  export let patterns = undefined;

  /** Set to `false` to hide the grid */
  export let grid = true;

  /**
   * Specify where the names go: at the end of each layer, or nowhere.
   * `"auto"` puts up to four at the ends, in place of the legend, where they
   * take less than a third.
   * @type {"none" | "auto" | "end"}
   */
  export let labels = "auto";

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

  /** Specify the x axis title */
  export let xTitle = "";

  /** Specify the y axis title */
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

  import ChartArea from "../Chart/ChartArea.svelte";
  import ChartAxis from "../Chart/ChartAxis.svelte";
  import ChartBrush from "../Chart/ChartBrush.svelte";
  import ChartGrid from "../Chart/ChartGrid.svelte";
  import ChartLegend from "../Chart/ChartLegend.svelte";
  import ChartRuler from "../Chart/ChartRuler.svelte";
  import ChartToolbar from "../Chart/ChartToolbar.svelte";
  import ChartTooltip from "../Chart/ChartTooltip.svelte";
  import ChartZoomBar from "../Chart/ChartZoomBar.svelte";

  /** @type {Intl.NumberFormatOptions} */
  const PERCENT = { style: "percent", maximumFractionDigits: 0 };

  // Shares only make sense from 0 to 1, written as percentages. A stream has
  // no baseline, so its y values mean nothing and the axis labels go.
  /** @type {{ yDomain?: [number, number]; yFormat?: Intl.NumberFormatOptions }} */
  let normalized;
  $: normalized =
    stack === "normalized" ? { yDomain: [0, 1], yFormat: PERCENT } : {};
  // On a log axis the height of a stacked part depends on where it starts.
  /** @type {{ yScale?: "linear" }} */
  let linear;
  $: linear = stack === "none" ? {} : { yScale: "linear" };
</script>

<Chart
  bind:this={chart}
  {x}
  {y}
  {error}
  bind:zoom
  bind:hidden
  bind:selected
  bind:view
  bind:ref
  bind:brush
  bind:selection
  on:brush
  {...$$restProps}
  {...normalized}
  {...linear}
  zero={stack !== "stream"}
  on:select
  on:hover
  on:update
  on:legend:toggle
>
  {#if grid}
    <ChartGrid />
  {/if}
  <ChartAxis position="bottom" title={xTitle} />
  <ChartAxis position="left" title={yTitle} hideLabels={stack === "stream"} />
  {#if brushProps}
    <ChartBrush {...brushProps} />
  {/if}
  <slot />
  <ChartArea {labels} pattern={patterns} {stack} {curve} {opacity} />
  {#if tooltipProps}
    <ChartRuler />
  {/if}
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
      <slot name="tooltip"
        ><ChartTooltip
          sort={stack === "none" ? "series" : "stack"}
          {...tooltipProps}
        /></slot
      >
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="zoom">
    {#if zoomBar}
      <ChartZoomBar />
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="legend">
    {#if legend}
      <ChartLegend auto={labels === "auto"} maxItems={maxLegendItems} />
    {/if}
  </svelte:fragment>
</Chart>
