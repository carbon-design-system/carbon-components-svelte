<script>
  /**
   * @template [T=any]
   */

  /**
   * @extendProps {"../Chart/Chart.svelte"} ChartProps<T>
   * @event {{ group: string; rows: ReadonlyArray<T>; originalEvent: Event }} select Fires when a group is activated by click, Enter, or Space.
   * @event {{ group: string; rows: ReadonlyArray<T> } | null} hover Fires when the pointer or keyboard focus moves to another group, and with `null` when it leaves.
   * @event {{ xDomain: [number, number]; yDomain: [number, number]; count: number }} update Fires after the data or its domain changes. Requires `emitUpdate`.
   */

  /**
   * Specify the rows, one for each value.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the group from a row: a key or a function. Each
   * group is a violin, in the order they come up in the data.
   * @sveld-ignore sveld/extend-props-override
   * @type {import("../utils/accessor.js").Accessor<T, string | number>}
   */
  export let x;

  /**
   * Specify how to read the value from a row: a key or a function.
   * @sveld-ignore sveld/extend-props-override
   * @type {import("../utils/accessor.js").Accessor<T, number | null | undefined>}
   */
  export let y;

  /**
   * Specify the color.
   * @type {import("../utils/tokens.js").VizColor | undefined}
   */
  export let color = undefined;

  /** Specify the gap around a violin, as a fraction of the slot */
  export let padding = 0.2;

  /** Specify the widest a violin may grow, in pixels */
  export let maxWidth = 96;

  /**
   * Specify how far one value reaches, in the unit of the data, or in
   * powers of ten on a log axis. A larger number draws a smoother shape,
   * and may hide a second peak. Defaults to what suits the spread and the
   * number of values.
   * @type {number | undefined}
   */
  export let bandwidth = undefined;

  /** Set to `false` to hide the quartiles and the median inside each violin */
  export let inner = true;

  /**
   * Override the names of the statistics in the tooltip, the table, and what
   * a screen reader hears.
   * @type {import("../utils/spread.js").StatLabels}
   */
  export let statLabels = {};

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them. `highest` and `lowest`
   * say the highest and the lowest median.
   * @type {boolean | Partial<typeof import("../utils/describe.js").SUMMARY_WORDS>}
   */
  export let summary = true;

  /**
   * Specify the orientation. `"horizontal"` lists the groups down the left
   * side, which suits long names.
   * @type {"vertical" | "horizontal"}
   */
  export let orientation = "vertical";

  /** Set to `false` to hide the grid */
  export let grid = true;

  /**
   * Set to `false` to hide the tooltip, or pass options: `delay` for how
   * long a pointer rests before it shows.
   * @type {boolean | import("../Chart/model.js").TooltipOptions<import("../utils/spread.js").SpreadRow<T>>}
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

  /** Specify the title of the x (group) axis */
  export let xTitle = "";

  /** Specify the title of the y (value) axis */
  export let yTitle = "";

  /**
   * Specify the selected group, by its name.
   * @sveld-ignore sveld/extend-props-override
   * @type {string | null}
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

  import { createEventDispatcher } from "svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import Chart from "../Chart/Chart.svelte";
  import ChartAxis from "../Chart/ChartAxis.svelte";
  import ChartGrid from "../Chart/ChartGrid.svelte";
  import ChartSpreadRows from "../Chart/ChartSpreadRows.svelte";
  import ChartToolbar from "../Chart/ChartToolbar.svelte";
  import ChartTooltip from "../Chart/ChartTooltip.svelte";
  import ChartViolins from "../Chart/ChartViolins.svelte";
  import { headingOf } from "../utils/accessor.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { describeSpread, pickOf, summarizeGroups } from "../utils/spread.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();

  $: effectiveLocale =
    /** @type {string | undefined} */ ($$restProps.locale) ??
    $localeContext.locale;
  $: groups = summarizeGroups(data, { x, y });
  $: spread = describeSpread(groups, {
    statLabels,
    color,
    summary: typeof summary === "object" ? summary : undefined,
    write: resolveFormat($$restProps.yFormat, effectiveLocale),
  });
  /** @type {ReturnType<typeof spread.pointOf>} */
  let point = null;
  /** @type {ReturnType<typeof spread.pointOf>} */
  let given = null;
  $: movePoint(point, spread.pointOf(selected));

  /**
   * The group leads. Only the reset button of the chart takes the point away
   * by itself, and then the group goes too.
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

<!-- Zero says nothing about a spread, and would squash it. -->
<Chart
  band
  bind:selected={point}
  bind:view
  bind:ref
  zero={false}
  xHeader={headingOf(x) ?? "Category"}
  {...$$restProps}
  data={spread.rows}
  x="x"
  y="value"
  series={spread.series}
  colors={spread.colors}
  {orientation}
  {error}
  summary={summary && spread.summary}
  on:select={({ detail: { datum, originalEvent } }) => {
    selected = datum.x;
    dispatch("select", { ...pickOf(datum), originalEvent });
  }}
  on:hover={({ detail }) =>
    dispatch("hover", detail && pickOf(detail.points[0].datum))}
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
  <ChartViolins violins={groups} {padding} {maxWidth} {bandwidth} {inner} />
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
          <ChartSpreadRows
            {points}
            count={spread.counts.get(xLabel)}
            countLabel={spread.countLabel}
            format={$$restProps.yFormat}
            locale={effectiveLocale}
          />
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
