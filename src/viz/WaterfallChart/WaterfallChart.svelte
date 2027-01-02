<script>
  /**
   * @template [T=any]
   */

  /**
   * @extendProps {"../Chart/Chart.svelte"} ChartProps<T>
   * @event {{ datum: T; series: string | number; index: number; originalEvent: Event }} select Fires when the focused step is activated by click, Enter, or Space.
   * @event {{ x: number; points: Array<{ datum: T; series: string | number; index: number; y: number }> } | null} hover Fires when the pointer or keyboard focus moves to another step, and with `null` when it leaves.
   * @event {{ xDomain: [number, number]; yDomain: [number, number]; count: number }} update Fires after the data or its domain changes. Requires `emitUpdate`.
   */

  /**
   * Specify the rows.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify the x accessor: a property name or a function.
   * Each distinct value is a step.
   * @type {(keyof T & string) | ((row: T, index: number) => number | Date | string)}
   */
  export let x;

  /**
   * Specify the y accessor: a property name or a function. It reads how much
   * the step changes the total.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let y;

  /**
   * Specify the steps drawn as subtotals, from zero to the running total.
   * Their own value is ignored, except that of the first step.
   * @type {ReadonlyArray<string>}
   */
  export let totals = [];

  /**
   * Specify which direction is good. `"down"` suits cost and emissions.
   * @type {"up" | "down"}
   */
  export let positive = "up";

  /**
   * Set to `false` to start the axis near the changes, for changes that are
   * small beside the total. A gap then cuts the totals.
   */
  export let zero = true;

  /** Specify the gap between slots, as a fraction of the slot */
  export let padding = 0.3;

  /** Specify the widest a bar may grow, in pixels */
  export let maxBarWidth = 64;

  /** Set to `false` to hide the connectors between bars */
  export let connectors = true;

  /**
   * Specify whether each step has its value beside its bar. `"auto"` leaves
   * out a value with no room for it.
   * @type {"none" | "auto"}
   */
  export let labels = "auto";

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them. `highest` and `lowest`
   * say the largest rise and the largest fall.
   * @type {boolean | Partial<typeof import("../utils/describe.js").SUMMARY_WORDS>}
   */
  export let summary = true;

  /**
   * Specify the orientation. `"horizontal"` lists the steps down the left
   * side, which suits long names.
   * @type {"vertical" | "horizontal"}
   */
  export let orientation = "vertical";

  /** Set to `false` to hide the grid */
  export let grid = true;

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
   * Specify whether to show the chart or its data as a table.
   * @type {"chart" | "table"}
   */
  export let view = "chart";

  /** Specify the label of what a step changes, in the tooltip */
  export let changeLabel = "Change";

  /** Specify the label of the running total, in the tooltip */
  export let totalLabel = "Total";

  /** Specify the title of the x (step) axis */
  export let xTitle = "";

  /** Specify the title of the y (value) axis */
  export let yTitle = "";

  /**
   * Specify the selected step.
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
  import ChartAxis from "../Chart/ChartAxis.svelte";
  import ChartGrid from "../Chart/ChartGrid.svelte";
  import ChartToolbar from "../Chart/ChartToolbar.svelte";
  import ChartTooltip from "../Chart/ChartTooltip.svelte";
  import ChartWaterfall from "../Chart/ChartWaterfall.svelte";
  import ChartWaterfallRows from "../Chart/ChartWaterfallRows.svelte";
  import { CHART_SEED_CONTEXT } from "../Chart/context.js";
  import {
    runningTotals,
    waterfallExtent,
  } from "../Chart/waterfall-geometry.js";
  import { headingOf, toAccessor } from "../utils/accessor.js";
  import { changeWords } from "../utils/change-words.js";
  import { resolveFormat } from "../utils/format-compact.js";

  const localeContext = getLocaleContext();

  /** @param {number} _series @param {number} count @param {string} from @param {string} to @param {string} [locale] */
  const size = (_series, count, from, to, locale) =>
    `${count.toLocaleString(locale)} ${count === 1 ? "step" : "steps"}, ${from === to ? from : `${from} to ${to}`}.`;

  /** @type {() => import("../Chart/context.js").ChartSeed} */
  const seed = () => ({
    include:
      waterfallExtent(data, { x: xOf, y: yOf, totals, labels, zero }) ?? [],
    yHeading: () => headingOf(y),
  });
  setContext(CHART_SEED_CONTEXT, seed);

  $: effectiveLocale =
    /** @type {string | undefined} */ ($$restProps.locale) ??
    $localeContext.locale;
  $: xOf = toAccessor(x);
  $: yOf = toAccessor(y);
  // The tooltip, the table and the downloads say what a total adds up to.
  $: values = runningTotals(data, { x: xOf, y: yOf, totals });
  $: valueOf = (/** @type {T} */ _row, /** @type {number} */ i) => values[i];
  $: write = resolveFormat($$restProps.yFormat, effectiveLocale);
  $: said = changeWords(
    data
      .map((row, i) => ({ name: String(xOf(row, i)), change: values[i] ?? 0 }))
      .filter(({ name }) => !totals.includes(name)),
    { write, words: { size, ...(typeof summary === "object" && summary) } },
  );
</script>

<!-- A step's own size means nothing on the axis: only where the running total
     goes, which the mark registers. -->
<Chart
  band
  bind:selected
  bind:view
  bind:ref
  yDomain="marks"
  {...$$restProps}
  {data}
  {x}
  y={valueOf}
  {zero}
  {orientation}
  {error}
  summary={summary && said}
  on:select
  on:hover
  on:update
>
  {#if grid}
    <ChartGrid />
  {/if}
  <ChartAxis
    position="bottom"
    title={orientation === "horizontal" ? yTitle : xTitle}
  />
  <ChartAxis
    position="left"
    title={orientation === "horizontal" ? xTitle : yTitle}
  />
  <ChartWaterfall
    {totals}
    {padding}
    {maxBarWidth}
    {connectors}
    {labels}
    {positive}
    {zero}
  />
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
        <ChartTooltip {...tooltipProps} let:xLabel>
          <div class:bx--viz-chart-tooltip__title={true}>{xLabel}</div>
          <ChartWaterfallRows {totals} {positive} {changeLabel} {totalLabel} />
        </ChartTooltip>
      </slot>
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</Chart>
