<script>
  /**
   * @event {{ index: number }} step Fires when a key moves to another stop, and with `-1` when the focus leaves.
   * @event {{ key: string | number; isolate: boolean }} toggle Fires when a name in the legend is pressed. `isolate` is `true` with the Alt key, which hides the others.
   * @event {{ index: number; originalEvent: Event }} select Fires when Enter or Space is pressed on a stop.
   * @event {{ width: number; height: number }} resize Fires with the width of the plot, and with the height a fullscreen chart leaves for it, or 0.
   */

  /** @restProps {figure} */

  export let title = "";

  export let subtitle = "";

  /** @type {boolean | Partial<import("./ChartToolbar.svelte").ChartToolbarProps>} */
  export let toolbar = false;

  /** @type {"chart" | "table"} */
  export let view = "chart";

  /** The width of the drawing, which the plot scales until it is measured. */
  export let width = 640;

  /** The height of the plot in pixels, or 0 to follow its content. */
  export let height = 0;

  /**
   * The width over the height, for a plot whose height follows its width. It
   * holds the place until the plot is measured. `height` still says how tall
   * the drawing is.
   */
  export let ratio = 0;

  /**
   * The widest a round chart gets, in pixels. It is as tall as it is wide.
   * The place beside it stays free.
   */
  export let diameter = 0;

  /**
   * Set to `true` for a drawing that keeps its size, whatever the width of the
   * plot. One that is wider scrolls.
   */
  export let scrolls = false;

  /**
   * Handles a key before the chart does, and returns whether it did.
   * @type {(event: KeyboardEvent) => boolean}
   */
  export let onKey = () => false;

  /** Set to `false` when the slot is HTML, which no image can be made of. */
  export let drawn = true;

  export let loading = false;

  export let error = false;

  export let empty = false;

  export let errorText = "Could not load this chart";

  export let emptyText = "No data";

  /**
   * What a screen reader hears at each stop of the arrow keys.
   * @type {ReadonlyArray<string>}
   */
  export let stops = [];

  /** The stop the keys are at, or -1. */
  export let active = -1;

  /** What the chart shows, in a sentence or two. */
  export let summary = "";

  /** What the slider says before the first key. */
  export let size = "";

  /**
   * The table view, written as the chart writes its values. The toolbar has
   * no button for it without one.
   * @type {(() => { columns: ReadonlyArray<string>; rows: ReadonlyArray<{ key: string; name: string; cells: ReadonlyArray<string> }>; textColumns?: number | ReadonlyArray<boolean> }) | null}
   */
  export let table = null;

  /**
   * The same rows for the downloads, unformatted.
   * @type {() => import("../utils/to-csv.js").ChartTable}
   */
  export let read = () => ({ columns: [], rows: [] });

  /** @type {ReadonlyArray<{ label: string; color: string; shape?: import("../utils/state-shape.js").StateShape; symbol?: import("./shapes.js").Symbol; count?: string }>} */
  export let legend = [];

  /**
   * The names of a legend that shows and hides them, in place of `legend`.
   * @type {ReadonlyArray<{ key: string; label: string; color: string; hidden: boolean; value?: string }> | null}
   */
  export let groups = null;

  /**
   * Set to `true` to list the names beside a round chart, each with its
   * `value`. They go below it where there is no room.
   */
  export let beside = false;

  /**
   * The name under the pointer or the focus.
   * @bindable readonly
   * @type {string | number | null}
   */
  export let pointed = null;

  /** The accessible name of that legend. */
  export let groupsLabel = "Groups";

  /**
   * What the tooltip says, and where in the plot.
   * @type {import("./context.js").ChartTip | null}
   */
  export let tip = null;

  /**
   * A key from low to high, for a chart that shows amounts as colors. The
   * label of a step is for the image, which has no room for a ramp. `to` is
   * empty where all amounts are the same, and `none` is the name of what has
   * no amount.
   * @type {{ from: string; to: string; steps: ReadonlyArray<{ label: string; color: string }>; none?: string } | null}
   */
  export let ramp = null;

  /**
   * A key with circles in the size they are drawn, for a chart that shows
   * amounts as circles too. Without `steps`, it is one circle of the radius
   * `r` for all of them.
   * @type {{ label: string; r: number; steps: ReadonlyArray<{ label: string; r: number }> } | null}
   */
  export let sizes = null;

  /** @type {null | HTMLElement} */
  export let ref = null;

  import { createEventDispatcher, onMount, setContext, tick } from "svelte";
  import { readable, writable } from "svelte/store";
  import { useId } from "../../utils/id-scope.js";
  import { overflowTitle } from "../../utils/overflow-title.js";
  import { exportPlot } from "../utils/export-svg.js";
  import { heightLeft, toggleFullscreen } from "../utils/fullscreen.js";
  import { observeResize } from "../utils/resize-pool.js";
  import { createTooltipTiming } from "../utils/tooltip-timing.js";
  import ChartLegend from "./ChartLegend.svelte";
  import ChartTableView from "./ChartTableView.svelte";
  import ChartTipBox from "./ChartTipBox.svelte";
  import ChartToolbar from "./ChartToolbar.svelte";
  import { CHART_CONTEXT } from "./context.js";
  import { symbolPath } from "./shapes.js";

  const dispatch = createEventDispatcher();
  const summaryId = useId("ccs-viz-summary");
  const viewStore = writable(view);
  const isFullscreen = writable(false);
  /** @type {import("svelte/store").Writable<any[]>} */
  const groupStore = writable([]);
  /** @type {import("svelte/store").Writable<string | number | null>} */
  const emphasis = writable(null);
  const stateStore = writable(
    /** @type {"ready" | "loading" | "empty" | "error"} */ ("ready"),
  );
  const timing = createTooltipTiming();
  const { shown: tipShown } = timing;

  /** Room for a sentence where the content has no height of its own. */
  const STATE_HEIGHT = 160;
  const TABLE_ROW = 32;
  /** The table of a low chart gets this much. */
  const LEAST_TABLE = 240;
  /** Around a drawing that scrolls, for what stands out of it. */
  const AROUND = 4;
  /** How much taller than the chart a table may be before it scrolls. */
  const TABLE_SLACK = 16;

  /** @type {HTMLDivElement | null} */
  let plot = null;
  /** @type {SVGSVGElement | null} */
  let svg = null;
  let measured = 0;
  /** What a plot without a height had before the table took its place. */
  let contentHeight = 0;
  /** What the rest of a fullscreen chart leaves, or 0. */
  let screenHeight = 0;
  /** Whether the keys are in the slider, and not in what is over the plot. */
  let isFocused = false;

  $: viewStore.set(view);
  $: pointed = $emphasis;
  $: ready = !loading && !error && !empty;
  $: groupStore.set([...(groups ?? [])]);
  $: stateStore.set(
    loading ? "loading" : error ? "error" : empty ? "empty" : "ready",
  );
  $: shape = diameter > 0 ? 1 : ratio;
  $: isScaled = shape > 0 && measured === 0;
  // A scrollbar needs a height of its own.
  $: plotHeight =
    isScaled || (scrolls && ready) ? 0 : height || (ready ? 0 : STATE_HEIGHT);
  $: names = groups ? groups.filter((group) => !group.hidden) : legend;
  $: name = title || $$restProps["aria-label"] || undefined;
  $: timing.settle(tip);
  // A new `table` isn't always seen as one, but what it reads is in `stops`.
  // The plot says why there is nothing to show, so it stays until there is.
  $: isTable = view === "table" && ready && table !== null;
  $: tableRows = stops && isTable && table ? table() : null;
  // A hidden plot has no height, so this keeps the last one.
  $: if (isTable && height === 0 && plot?.clientHeight)
    contentHeight = plot.clientHeight;
  // Cutting only a few pixels off the last row would look like a fault.
  $: tableHeight =
    screenHeight || Math.max(height || contentHeight, LEAST_TABLE);
  $: isTableScrolled =
    tableRows !== null &&
    (height > 0 || !drawn) &&
    (tableRows.rows.length + 1) * TABLE_ROW > tableHeight + TABLE_SLACK;

  /** @type {import("./context.js").ChartToolbarContext & import("./context.js").ChartLegendContext} */
  const context = {
    groups: groupStore,
    state: stateStore,
    toggleSeries: (key) => dispatch("toggle", { key, isolate: false }),
    isolateSeries: (key) => dispatch("toggle", { key, isolate: true }),
    emphasis,
    named: writable(false),
    shapes: readable(new Map()),
    ranges: readable(new Map()),
    scales: readable(/** @type {any} */ ({})),
    zoom: readable(null),
    highlight: readable([]),
    showAt() {},
    view: viewStore,
    setView(next) {
      view = next;
    },
    fullscreen: isFullscreen,
    toggleFullscreen: () => toggleFullscreen(ref),
    exportImage: (format) =>
      svg && ref
        ? exportPlot(svg, ref, format, {
            title,
            legend: [
              ...names,
              ...(ramp?.steps ?? []),
              ...(sizes ? [sizeEntry(sizes)] : []),
            ],
          })
        : Promise.reject(new Error("The chart is not mounted")),
    readTable: () => read(),
  };
  setContext(CHART_CONTEXT, context);

  // The image has no room for the circles themselves.
  /** @param {NonNullable<typeof sizes>} key */
  function sizeEntry({ label, steps }) {
    const range = steps.map((step) => step.label).join("\u2013");
    return {
      label: range ? `${label}: ${range}` : label,
      color: "currentColor",
    };
  }

  function announceSize() {
    screenHeight = $isFullscreen && ref && plot ? heightLeft(ref, plot) : 0;
    dispatch("resize", { width: measured, height: screenHeight });
  }

  async function onFullscreenChange() {
    isFullscreen.set(ref !== null && document.fullscreenElement === ref);
    // The padding of a fullscreen figure comes with its class.
    await tick();
    announceSize();
  }

  /** @param {number} next */
  function step(next) {
    const index = Math.max(0, Math.min(stops.length - 1, next));
    if (stops.length > 0) dispatch("step", { index });
  }

  /** @param {KeyboardEvent} event */
  function onKeydown(event) {
    if (onKey(event)) {
      event.preventDefault();
      return;
    }
    switch (event.key) {
      case "ArrowDown":
      case "ArrowRight":
        step(active + 1);
        break;
      case "ArrowUp":
      case "ArrowLeft":
        step(active - 1);
        break;
      case "Home":
        step(0);
        break;
      case "End":
        step(stops.length - 1);
        break;
      case "Enter":
      case " ":
        if (active >= 0)
          dispatch("select", { index: active, originalEvent: event });
        break;
      case "Escape":
        // Leaves a dialog around the chart open while a stop is lit.
        if (active < 0) return;
        event.stopPropagation();
        dispatch("step", { index: -1 });
        return;
      default:
        return;
    }
    event.preventDefault();
  }

  // Keys are handled above. What arrives here is a swipe or a screen reader's
  // own command to raise or lower the value.
  /** @param {Event & { currentTarget: HTMLInputElement }} event */
  function onInput(event) {
    step(active < 0 ? 0 : Number(event.currentTarget.value));
  }

  onMount(() => {
    if (!plot || typeof ResizeObserver === "undefined") return;
    /** @param {number} next */
    const measure = (next) => {
      const rounded = Math.round(next);
      if (rounded <= 0 || rounded === measured) return;
      measured = rounded;
      announceSize();
    };
    // Now, so the first paint is at the container's width.
    measure(plot.clientWidth);
    return observeResize(plot, measure);
  });
</script>

<figure
  bind:this={ref}
  class:bx--viz-chart={true}
  class:bx--viz-chart--beside={beside}
  class:bx--viz-chart--fullscreen={$isFullscreen}
  aria-busy={loading ? "true" : undefined}
  aria-label={title || undefined}
  on:fullscreenchange={onFullscreenChange}
  {...$$restProps}
>
  <div class:bx--viz-chart__header={true}>
    {#if title || subtitle}
      <div class:bx--viz-chart__heading={true}>
        {#if title}
          <div class:bx--viz-chart__title={true}>{title}</div>
        {/if}
        {#if subtitle}
          <div class:bx--viz-chart__subtitle={true}>{subtitle}</div>
        {/if}
      </div>
    {/if}
    {#if toolbar || $$slots.actions}
      <div class:bx--viz-chart__end={true}>
        <slot name="actions" />
        {#if toolbar}
          <ChartToolbar
            image={drawn ? "png" : false}
            table={table !== null}
            {...toolbar === true ? {} : toolbar}
          />
        {/if}
      </div>
    {/if}
  </div>
  <slot name="above" />
  <div
    bind:this={plot}
    class:bx--viz-chart__plot={true}
    style:height={plotHeight ? `${plotHeight}px` : undefined}
    style:aspect-ratio={isScaled ? shape : undefined}
    style:max-inline-size={diameter > 0 ? `${diameter}px` : undefined}
    hidden={isTable}
    use:timing.track
    on:focusout={() => {
      if (active >= 0) dispatch("step", { index: -1 });
    }}
  >
    <div
      class:bx--viz-chart__drawing={true}
      class:bx--viz-chart__drawing--scrolls={scrolls && ready}
      class:bx--viz-chart__drawing--focused={isFocused}
      style:max-inline-size={scrolls && ready
        ? `${width + 2 * AROUND}px`
        : undefined}
    >
      {#if ready && stops.length > 0}
        <input
          type="range"
          dir="ltr"
          class:bx--viz-chart__slider={true}
          min="0"
          max={stops.length - 1}
          value={Math.max(0, active)}
          aria-label={name}
          aria-labelledby={name ? undefined : $$restProps["aria-labelledby"]}
          aria-valuetext={stops[active] ?? size}
          aria-describedby={summary ? summaryId : undefined}
          on:keydown={onKeydown}
          on:input={onInput}
          on:focus={() => (isFocused = true)}
          on:blur={() => (isFocused = false)}
        />
      {/if}
      {#if !ready}
        {#if loading}
          <div
            class:bx--viz-chart__skeleton={true}
            class:bx--viz-chart__skeleton--round={diameter > 0}
            class:bx--skeleton__placeholder={true}
            style:inset="0"
          ></div>
        {:else if error}
          <div class:bx--viz-chart__error={true}>
            <slot name="error">{errorText}</slot>
          </div>
        {:else}
          <div class:bx--viz-chart__empty={true}>
            <slot name="empty">{emptyText}</slot>
          </div>
        {/if}
      {:else if drawn}
        <!-- The slider is the chart for a keyboard and a screen reader. -->
        <svg
          bind:this={svg}
          class:bx--viz-chart__svg={true}
          viewBox="0 0 {width} {height}"
          height={isScaled ? "100%" : height}
          style:inline-size={scrolls ? `${width}px` : undefined}
          aria-hidden="true"
        >
          <slot />
        </svg>
        <slot name="over" />
      {:else}
        <slot />
      {/if}
    </div>
    {#if tip && $tipShown}
      <ChartTipBox {tip} {plot} figure={ref} width={measured || width} />
    {/if}
  </div>
  {#if ready && view === "chart"}
    <slot name="below" />
  {/if}
  {#if tableRows}
    <div
      class:bx--viz-chart__table={true}
      style:max-height={isTableScrolled ? `${tableHeight}px` : undefined}
    >
      <ChartTableView
        label={title ? `${title}, data table` : "data table"}
        columns={tableRows.columns}
        rows={tableRows.rows}
        textColumns={tableRows.textColumns ?? 1}
      />
    </div>
  {/if}
  {#if summary && ready}
    <p id={summaryId} class:bx--visually-hidden={true}>{summary}</p>
  {/if}
  {#if groups}
    <ChartLegend label={groupsLabel} let:series>
      {@const group = groups.find(({ key }) => key === series)}
      {#if beside}
        <span class:bx--viz-legend__label={true} use:overflowTitle
          >{group?.label ?? series}</span
        >
        {#if group?.value}
          <span class:bx--viz-legend__value={true}
            ><bdi>{group.value}</bdi></span
          >
        {/if}
      {:else}
        <bdi>{group?.label ?? series}</bdi>
      {/if}
    </ChartLegend>
  {:else if legend.length > 0}
    <div class:bx--viz-legend={true} aria-hidden="true">
      {#each legend as { label, color, shape, symbol, count } (label)}
        <span class:bx--viz-legend__name={true} style:--bx-viz-color={color}>
          {#if symbol}
            <svg
              class:bx--viz-legend__swatch={true}
              class:bx--viz-legend__swatch--shape={true}
              viewBox="-6 -6 12 12"
            >
              <path
                class:bx--viz-legend__symbol={true}
                d={symbolPath(symbol, 5)}
              />
            </svg>
          {:else}
            <span
              class:bx--viz-legend__swatch={true}
              class:bx--viz-shape--thin={shape === "thin"}
              class:bx--viz-shape--small={shape === "small"}
              class:bx--viz-shape--half={shape === "half"}
              class:bx--viz-shape--striped={shape === "striped"}
              class:bx--viz-shape--hollow={shape === "hollow"}
              class:bx--viz-shape--outline={shape === "outline"}
              class:bx--viz-shape--none={shape === "none"}
              class:bx--viz-shape--closed={shape === "closed"}
            ></span>
          {/if}
          <bdi>{label}</bdi>
          {#if count}
            <span class:bx--viz-legend__count={true}><bdi>{count}</bdi></span>
          {/if}
        </span>
      {/each}
    </div>
  {/if}
  {#if (ramp || sizes) && ready}
    <div
      class:bx--viz-heatmap__legend={true}
      class:bx--viz-heatmap__legend--sizes={sizes}
      aria-hidden="true"
    >
      {#if ramp}
        <bdi>{ramp.from}</bdi>
        <span class:bx--viz-heatmap__ramp={true}>
          {#each ramp.steps as { label, color } (`${label} ${color}`)}
            <span style:--bx-viz-color={color}></span>
          {/each}
        </span>
        {#if ramp.to}
          <bdi>{ramp.to}</bdi>
        {/if}
        {#if ramp.none}
          <span class:bx--viz-chart__none={true}><bdi>{ramp.none}</bdi></span>
        {/if}
      {/if}
      {#if sizes}
        <span class:bx--viz-chart__sizes={true}>
          {#if sizes.steps.length === 0}
            <svg width={2 * sizes.r} height={2 * sizes.r}>
              <circle
                class:bx--viz-map__point={true}
                cx={sizes.r}
                cy={sizes.r}
                r={sizes.r}
              />
            </svg>
          {/if}
          <bdi>{sizes.label}</bdi>
          {#each sizes.steps as { label, r } (r)}
            <svg width={2 * r} height={2 * r}>
              <circle class:bx--viz-map__point={true} cx={r} cy={r} {r} />
            </svg>
            <bdi>{label}</bdi>
          {/each}
        </span>
      {/if}
    </div>
  {/if}
</figure>
