<script>
  /**
   * @template [T=any]
   */

  /**
   * @extendProps {"../Chart/Chart.svelte"} ChartProps<T>
   * @event {{ datum: T; series: string | number; index: number; originalEvent: Event }} select Fires when the focused datum is activated by click, Enter, or Space.
   * @event {{ x: number; points: Array<{ datum: T; series: string | number; index: number; y: number }> } | null} hover Fires when the pointer or keyboard focus moves to another category, and with `null` when it leaves.
   * @event {{ series: string | number; hidden: boolean }} legend:toggle Fires when a series is shown or hidden.
   * @event {{ xDomain: [number, number]; yDomain: [number, number]; count: number }} update Fires after the data or its domain changes. Requires `emitUpdate`.
   */

  /**
   * Specify the rows.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify the x accessor: a property name or a function.
   * Each distinct value, dates included, is a category.
   * @type {(keyof T & string) | ((row: T, index: number) => number | Date | string)}
   */
  export let x;

  /**
   * Specify the y accessor: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let y;

  /**
   * Specify the series accessor: a property name or a function. It names
   * the two values of a category, such as two years.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   * @sveld-ignore sveld/extend-props-override
   */
  export let series;

  /**
   * Specify the series the bar starts at, such as the earlier period.
   * Defaults to the first series.
   * @type {string | number | undefined}
   */
  export let from = undefined;

  /**
   * Specify the series the bar ends at. Defaults to the second series.
   * @type {string | number | undefined}
   */
  export let to = undefined;

  /** Specify the radius of the dots, in pixels */
  export let radius = 5;

  /**
   * Specify a fixed color per series key. By default the first value is gray
   * and the second blue.
   * @type {Record<string, import("../utils/tokens.js").VizColor> | undefined}
   */
  export let colors = undefined;

  /**
   * Specify the orientation. Categories read best down the left side.
   * @type {"vertical" | "horizontal"}
   */
  export let orientation = "horizontal";

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them. `highest` and `lowest`
   * say the largest rise and the largest fall.
   * @type {boolean | Partial<typeof import("../utils/describe.js").SUMMARY_WORDS>}
   */
  export let summary = true;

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
   * Specify whether to show the chart or its data as a table.
   * @type {"chart" | "table"}
   */
  export let view = "chart";

  /** Specify the title of the x (category) axis */
  export let xTitle = "";

  /** Specify the title of the y (value) axis */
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

  import { getLocaleContext } from "../../utils/locale-context.js";
  import Chart from "../Chart/Chart.svelte";
  import ChartAxis from "../Chart/ChartAxis.svelte";
  import ChartDumbbells from "../Chart/ChartDumbbells.svelte";
  import ChartGrid from "../Chart/ChartGrid.svelte";
  import ChartLegend from "../Chart/ChartLegend.svelte";
  import ChartToolbar from "../Chart/ChartToolbar.svelte";
  import ChartTooltip from "../Chart/ChartTooltip.svelte";
  import { changesOf } from "../Chart/dumbbell-geometry.js";
  import { groupRows } from "../Chart/model.js";
  import { toAccessor } from "../utils/accessor.js";
  import { changeWords } from "../utils/change-words.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { getPageColors } from "../utils/page-colors.js";

  const localeContext = getLocaleContext();
  const pageColors = getPageColors();

  $: effectiveLocale =
    /** @type {string | undefined} */ ($$restProps.locale) ??
    $localeContext.locale;
  $: seriesOf = toAccessor(series);
  $: names = [...new Set(data.map((row, i) => String(seriesOf(row, i))))];
  $: start = String(from ?? names.find((name) => name !== String(to)));
  $: end = String(to ?? names.find((name) => name !== start));
  $: ends = {
    [start]: "neutral",
    [end]: "interactive",
    ...$pageColors,
    ...colors,
  };
  $: changes = changesOf(
    groupRows(data, {
      x: toAccessor(x),
      y: toAccessor(y),
      series: seriesOf,
      band: true,
      locale: effectiveLocale,
    }),
    {
      from,
      to,
      hidden,
      label: $$restProps.xLabelFormat ?? $$restProps.xFormat,
    },
  );
  $: said = changeWords(changes, {
    write: resolveFormat($$restProps.yFormat, effectiveLocale),
    words: {
      size: (_series, _points, _from, _to, locale) =>
        `${changes.length.toLocaleString(locale)} ${changes.length === 1 ? "row" : "rows"}, ${start} to ${end}.`,
      ...(typeof summary === "object" && summary),
    },
  });
</script>

<!-- The bar is the gap between two values, not a length from zero. -->
<Chart
  band
  bind:hidden
  bind:selected
  bind:view
  bind:ref
  zero={false}
  {...$$restProps}
  {data}
  {x}
  {y}
  {series}
  {error}
  colors={ends}
  {orientation}
  summary={summary && changes.length > 0 ? said : summary}
  on:select
  on:hover
  on:update
  on:legend:toggle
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
  <ChartDumbbells {from} {to} {radius} />
  <slot />
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="toolbar">
    {#if toolbar}
      <ChartToolbar {...toolbarProps} />
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="tooltip">
    {#if tooltipProps}
      <slot name="tooltip"><ChartTooltip {...tooltipProps} /></slot>
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="legend">
    {#if legend}
      <ChartLegend maxItems={maxLegendItems} series={[start, end]} />
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</Chart>
