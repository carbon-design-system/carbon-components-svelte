<script>
  /**
   * @template [T=any]
   */

  /**
   * @extendProps {"./histogram-props.js"} HistogramChartProps
   * @restProps {figure}
   * @event {{ datum: import("./histogram-props.js").HistogramRow; series: string | number; index: number; originalEvent: Event }} select Fires when the focused bin is activated by click, Enter, or Space.
   * @event {{ x: number; points: Array<{ datum: import("./histogram-props.js").HistogramRow; series: string | number; index: number; y: number }> } | null} hover Fires when the pointer or keyboard focus moves to another bin, and with `null` when it leaves.
   */

  /**
   * Specify the rows to count into bins.
   * Ignored when `bins` is a list of bins.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify how to read the value from a row: a key or a function.
   * @type {import("../utils/accessor.js").Accessor<T, number | null | undefined> | undefined}
   */
  export let x = undefined;

  /**
   * Specify a target bin count, a rule that derives one, or bins counted
   * elsewhere, which should all be as wide.
   * @type {number | "sturges" | "freedman-diaconis" | ReadonlyArray<import("../utils/bin.js").Bin>}
   */
  export let bins = "sturges";

  /**
   * Specify the range to bin over. Defaults to the extent of the values.
   * @type {readonly [number, number] | undefined}
   */
  export let domain = undefined;

  /**
   * Specify the scale of the x axis. `"log"` suits values that span orders of
   * magnitude: each bin is as many times wider than the last. Zero and less
   * have no place on it, so the data table alone counts them.
   * @type {"linear" | "log"}
   */
  export let xScale = "linear";

  /**
   * Specify values to mark with a labeled rule, such as percentiles.
   * One outside the bins is not drawn.
   * @type {ReadonlyArray<{ x: number; label?: string }>}
   */
  export let markers = [];

  /**
   * Specify the bar color.
   * @type {import("../utils/tokens.js").VizColor | undefined}
   */
  export let color = undefined;

  /** Specify what is counted, written in the tooltip and the data table */
  export let seriesLabel = "Count";

  /**
   * Specify how a bin's range is written in the tooltip, the data table, and
   * to a screen reader.
   * @type {((x0: number, x1: number) => string) | undefined}
   */
  export let rangeFormat = undefined;

  /**
   * Set to `false` to leave out the sentences that tell a screen reader what
   * the chart shows, or pass your own words for them.
   * @type {boolean | Partial<typeof import("../utils/describe.js").SUMMARY_WORDS>}
   */
  export let summary = true;

  /** Set to `false` to hide the grid */
  export let grid = true;

  /**
   * Set to `false` to hide the tooltip and the ruler, or pass options, such
   * as `delay` for how long a pointer rests before it shows.
   * @type {boolean | import("../Chart/model.js").TooltipOptions<import("./histogram-props.js").HistogramRow>}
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

  /** Specify the x axis title, also the header of the bins in the data table */
  export let xTitle = "";

  /** Specify the y axis title */
  export let yTitle = "";

  /**
   * Specify the selected bin.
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
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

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
  import ChartBins from "../Chart/ChartBins.svelte";
  import ChartGrid from "../Chart/ChartGrid.svelte";
  import ChartMarker from "../Chart/ChartMarker.svelte";
  import ChartToolbar from "../Chart/ChartToolbar.svelte";
  import ChartTooltip from "../Chart/ChartTooltip.svelte";
  import { CHART_SEED_CONTEXT } from "../Chart/context.js";
  import { toAccessor } from "../utils/accessor.js";
  import { bin } from "../utils/bin.js";
  import { formatCompact } from "../utils/format-compact.js";
  import { bisectNearest } from "../utils/nearest-point.js";

  const localeContext = getLocaleContext();

  // The change from the first bin to the last says nothing here.
  const WORDS = {
    /** @param {number} _series @param {number} count @param {string} from @param {string} to @param {string} [locale] */
    size: (_series, count, from, to, locale) =>
      `${count.toLocaleString(locale)} ${count === 1 ? "bin" : "bins"}, ${from === to ? from : `${from} to ${to}`}.`,
    change: () => "",
  };

  /** @type {() => import("../Chart/context.js").ChartSeed} */
  const seed = () => ({
    syncHoverSampleX: (at) => binMiddleAt(at, starts, ordered),
  });
  setContext(CHART_SEED_CONTEXT, seed);

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: counted = count(data, x, bins, domain, xScale);
  $: isLog = xScale === "log" && counted.some(({ x0 }) => x0 > 0);
  $: listed = counted.map(({ x0, x1, count }) => ({
    x0,
    x1,
    x: middleOf(x0, x1, isLog),
    count,
  }));
  $: rows = isLog ? listed.filter(({ x0 }) => x0 > 0) : listed;
  $: span = spanOf(rows);
  // Hoisted: an inline accessor is a new function on every render.
  $: seriesOf = () => seriesLabel;
  $: colors = color === undefined ? undefined : { [seriesLabel]: color };
  $: words = typeof summary === "object" ? { ...WORDS, ...summary } : WORDS;
  $: header =
    xTitle ||
    (typeof x === "string" ? x.charAt(0).toUpperCase() + x.slice(1) : "Range");
  // A local hover lands on a midpoint and a shared hover can be anywhere in it.
  $: ordered = rows.slice().sort((a, b) => a.x0 - b.x0);
  $: starts = ordered.map((row) => row.x0);
  $: ranges = new Map(
    listed.map((row) => [row.x, writeRange(row, rangeFormat, effectiveLocale)]),
  );
  $: writeBin = (/** @type {number} */ at) => {
    const range = ranges.get(at);
    if (range !== undefined) return range;
    const middle = binMiddleAt(at, starts, ordered);
    return middle === undefined ? "" : (ranges.get(middle) ?? "");
  };

  /**
   * @param {number} at
   * @param {readonly number[]} edges
   * @param {typeof rows} binsByStart
   */
  function binMiddleAt(at, edges, binsByStart) {
    const nearest = bisectNearest(edges, at);
    const index = edges[nearest] > at ? nearest - 1 : nearest;
    const row = binsByStart[index];
    // Bins are half-open, except that the last one includes its upper edge.
    if (
      row &&
      (at < row.x1 || (at === row.x1 && index === binsByStart.length - 1))
    ) {
      return row.x;
    }
  }

  /**
   * Where a bin stands on the axis. One that starts at zero or less has no
   * place on a log axis, and its start tells it from the others there.
   * @param {number} x0
   * @param {number} x1
   * @param {boolean} log
   */
  function middleOf(x0, x1, log) {
    if (!log) return (x0 + x1) / 2;
    return x0 > 0 ? Math.sqrt(x0 * x1) : x0;
  }

  /** @param {typeof rows} list */
  function spanOf(list) {
    const last = list.at(-1);
    return last === undefined
      ? undefined
      : /** @type {[number, number]} */ ([list[0].x0, last.x1]);
  }

  /**
   * @param {{ x0: number; x1: number }} row
   * @param {typeof rangeFormat} write
   * @param {typeof locale} language
   */
  function writeRange({ x0, x1 }, write, language) {
    if (write) return write(x0, x1);
    return (x0 === x1 ? [x0] : [x0, x1])
      .map((edge) => formatCompact(edge, { locale: language }))
      .join("–");
  }

  /**
   * @param {ReadonlyArray<T>} list
   * @param {typeof x} accessor
   * @param {typeof bins} spec
   * @param {typeof domain} range
   * @param {typeof xScale} scale
   */
  function count(list, accessor, spec, range, scale) {
    if (typeof spec === "object") return spec;
    if (accessor === undefined) return [];
    const values = list.map(toAccessor(accessor));
    const made = bin(values, { bins: spec, domain: range, scale });
    if (scale !== "log" || range || !(made[0]?.x0 > 0)) return made;
    /** @type {number[]} */
    const low = [];
    for (const value of values) {
      if (typeof value === "number" && value <= 0) low.push(value);
    }
    if (low.length === 0) return made;
    const least = low.reduce((a, b) => Math.min(a, b));
    return [{ x0: least, x1: 0, count: low.length }, ...made];
  }
</script>

<Chart
  bind:selected
  bind:view
  bind:ref
  xHeader={header}
  {...$$restProps}
  data={listed}
  x="x"
  y="count"
  series={seriesOf}
  xDomain={span}
  {xScale}
  xLabelFormat={writeBin}
  summary={summary && words}
  {colors}
  locale={effectiveLocale}
  {error}
  on:select
  on:hover
>
  {#if grid}
    <ChartGrid />
  {/if}
  <ChartAxis position="bottom" title={xTitle} />
  <ChartAxis position="left" title={yTitle} />
  <ChartBins />
  {#each markers.filter(({ x }) => Number.isFinite(x)) as marker (marker.x)}
    <ChartMarker x={marker.x} label={marker.label ?? ""} />
  {/each}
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
      <slot name="tooltip"><ChartTooltip {...tooltipProps} /></slot>
    {/if}
  </svelte:fragment>
</Chart>
