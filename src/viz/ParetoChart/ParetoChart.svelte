<script>
  /**
   * @template [T=any]
   */

  /**
   * @extendProps {"../Chart/Chart.svelte"} ChartProps<T>
   * @event {{ datum: T; series: string | number; index: number; originalEvent: Event }} select Fires when the focused bar is activated by click, Enter, or Space.
   * @event {{ x: number; points: Array<{ datum: T; series: string | number; index: number; y: number }> } | null} hover Fires when the pointer or keyboard focus moves to another category, and with `null` when it leaves.
   * @event {{ series: string | number; hidden: boolean }} legend:toggle Fires when a series is shown or hidden.
   * @event {{ xDomain: [number, number]; yDomain: [number, number]; count: number }} update Fires after the data or its domain changes. Requires `emitUpdate`.
   */

  /**
   * Specify the rows, in any order. Rows of one category are summed.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify the x accessor: a property name or a function.
   * Each distinct value is a category.
   * @type {(keyof T & string) | ((row: T, index: number) => number | Date | string)}
   */
  export let x;

  /**
   * Specify the y accessor: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let y;

  /**
   * Specify the share of the total that the highlighted bars make up, from
   * 0 to 1. A line marks it.
   */
  export let threshold = 0.8;

  /**
   * Specify the label of the line. Defaults to the share, as a percentage.
   * @type {string | undefined}
   */
  export let thresholdLabel = undefined;

  /** Specify the name of the bars in the legend, the tooltip and the table */
  export let valueLabel = "Count";

  /** Specify the name of the running share */
  export let cumulativeLabel = "Cumulative";

  /**
   * Specify the categories that matter. Defaults to the few that make up the
   * `threshold`.
   * @type {ReadonlyArray<string | number> | undefined}
   */
  export let highlight = undefined;

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them. `few` says what the
   * first groups make up.
   * @type {boolean | Partial<typeof import("./pareto.js").PARETO_WORDS>}
   * @sveld-ignore sveld/extend-props-override
   */
  export let summary = true;

  /**
   * Specify the color of the bars and of the line, by `valueLabel` and
   * `cumulativeLabel`.
   * @type {Record<string, import("../utils/tokens.js").VizColor> | undefined}
   */
  export let colors = undefined;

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
   * Specify the selected bar.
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

  import { createEventDispatcher, setContext } from "svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import Chart from "../Chart/Chart.svelte";
  import ChartAxis from "../Chart/ChartAxis.svelte";
  import ChartBars from "../Chart/ChartBars.svelte";
  import ChartGrid from "../Chart/ChartGrid.svelte";
  import ChartLegend from "../Chart/ChartLegend.svelte";
  import ChartLine from "../Chart/ChartLine.svelte";
  import ChartThreshold from "../Chart/ChartThreshold.svelte";
  import ChartToolbar from "../Chart/ChartToolbar.svelte";
  import ChartTooltip from "../Chart/ChartTooltip.svelte";
  import { CHART_SEED_CONTEXT } from "../Chart/context.js";
  import { headingOf, toAccessor } from "../utils/accessor.js";
  import { formatPercent, resolveFormat } from "../utils/format-compact.js";
  import { getPageColors } from "../utils/page-colors.js";
  import { buildPareto, PARETO_WORDS, paretoWords } from "./pareto.js";

  const SHARE = /** @type {const} */ ({
    style: "percent",
    maximumFractionDigits: 0,
  });

  const dispatch = createEventDispatcher();
  const pageColors = getPageColors();
  const localeContext = getLocaleContext();

  $: effectiveLocale =
    /** @type {string | undefined} */ ($$restProps.locale) ??
    $localeContext.locale;
  $: limitLabel =
    thresholdLabel ??
    formatPercent(threshold, { locale: effectiveLocale, digits: 0 });
  /** @type {() => import("../Chart/context.js").ChartSeed} */
  const seed = () => ({
    limits: limitLabel
      ? [{ label: limitLabel, from: threshold, axis: "y2" }]
      : [],
  });
  setContext(CHART_SEED_CONTEXT, seed);

  $: pareto = buildPareto(data, {
    x: toAccessor(x),
    y: toAccessor(y),
    threshold,
  });
  $: said = {
    ...paretoWords(pareto, {
      write: resolveFormat($$restProps.yFormat, effectiveLocale),
      words: { ...PARETO_WORDS, ...(typeof summary === "object" && summary) },
      locale: effectiveLocale,
    }),
    // `few` says more than the bare share.
    ...(thresholdLabel === undefined && { limit: () => "" }),
  };
  $: rows = pareto.causes.flatMap(({ category, value, share, datum }) => [
    { category, series: valueLabel, value, datum },
    { category, series: cumulativeLabel, value: share, datum },
  ]);
  $: seriesColors = {
    [valueLabel]: "interactive",
    [cumulativeLabel]: "neutral",
    ...$pageColors,
    ...colors,
  };
</script>

<Chart
  band
  bind:hidden
  bind:selected
  bind:view
  bind:ref
  xHeader={headingOf(x)}
  {...$$restProps}
  data={rows}
  x="category"
  y="value"
  series="series"
  secondary={[cumulativeLabel]}
  y2Domain={[0, 1]}
  y2Format={SHARE}
  colors={seriesColors}
  highlight={highlight ?? pareto.few}
  summary={summary && said}
  {error}
  zero
  on:select={({ detail }) =>
    dispatch("select", { ...detail, datum: detail.datum.datum })}
  on:hover={({ detail }) =>
    dispatch(
      "hover",
      detail && {
        ...detail,
        points: detail.points.map((point) => ({
          ...point,
          datum: point.datum.datum,
        })),
      },
    )}
  on:update
  on:legend:toggle
>
  {#if grid}
    <ChartGrid />
  {/if}
  <ChartAxis position="bottom" title={xTitle} />
  <ChartAxis position="left" title={yTitle} />
  <ChartAxis position="right" />
  <ChartThreshold y={threshold} axis="y2" kind="info" label={limitLabel} />
  <ChartBars series={[valueLabel]} />
  <ChartLine series={[cumulativeLabel]} points="all" />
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
      <ChartLegend maxItems={maxLegendItems} />
    {/if}
  </svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</Chart>
