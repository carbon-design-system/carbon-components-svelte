<script>
  /**
   * @template [T=any]
   */

  /**
   * @restProps {figure}
   * @slot {{ facet: string; rows: T[]; index: number; yDomain: [number, number] | undefined; xDomain: [number, number] | undefined; syncId: string | undefined }}
   * @slot {{ x: number | null }} actions - The end of the title's row. `x` is where the shared cursor is, or `null` without one: a time in milliseconds, a number, or the index of a category.
   */

  /**
   * Specify the rows of all the charts, in long format.
   * @type {ReadonlyArray<T>}
   */
  export let data = [];

  /**
   * Specify what splits the rows into charts: a property name or a function.
   * The charts are in the order their first rows come in.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let facet;

  /**
   * Specify the x accessor, for the shared `xDomain`: a property name or a
   * function. Categories have no shared domain.
   * @type {(keyof T & string) | ((row: T, index: number) => number | Date | string) | undefined}
   */
  export let x = undefined;

  /**
   * Specify the y accessor, for the shared `yDomain`: a property name or a
   * function.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined) | undefined}
   */
  export let y = undefined;

  /** Specify the most charts to put side by side */
  export let columns = 3;

  /**
   * Specify how narrow a chart may get, as a CSS length. In a place too
   * narrow for all `columns`, fewer charts stand side by side.
   */
  export let minColumnWidth = "16rem";

  /** Set to `false` to let each chart pick its own x domain */
  export let sharedX = true;

  /** Set to `false` to let each chart pick its own y domain */
  export let sharedY = true;

  /** Set to `false` to let the shared y domain exclude zero */
  export let zero = true;

  /** Set to `false` to keep the cursor in the chart it is over */
  export let syncHover = true;

  /**
   * Specify where the tooltip of each chart sits: in a corner of the plot
   * that the data leaves free, or beside the hovered point. A chart with no
   * free corner puts it beside the point.
   * @type {"fixed" | "follow"}
   */
  export let tooltipAlign = "fixed";

  /** Specify the title over the charts */
  export let title = "";

  /**
   * Obtain a reference to the figure element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import { onMount, setContext } from "svelte";
  import { writable } from "svelte/store";
  import { overflowTitle } from "../../utils/overflow-title.js";
  import { uniqueId } from "../../utils/unique-id.js";
  import { FACETS_CONTEXT } from "../Chart/context.js";
  import { joinSync } from "../Chart/sync.js";
  import { groupBy, toAccessor } from "../utils/accessor.js";
  import { niceDomain } from "../utils/ticks.js";

  const syncId = uniqueId("small-multiples-");
  const tooltipAlignStore = writable(tooltipAlign);
  $: tooltipAlignStore.set(tooltipAlign);
  setContext(FACETS_CONTEXT, { tooltipAlign: tooltipAlignStore });

  /** @type {number | null} */
  let cursor = null;
  onMount(() => {
    const { leave } = joinSync(syncId, (message) => {
      if (message.kind === "hover") cursor = message.x;
    });
    return leave;
  });

  $: facetOf = toAccessor(facet);
  $: groups = [...groupBy(data, (row, i) => String(facetOf(row, i)))];
  $: xDomain = sharedX && x !== undefined ? extent(data, x) : undefined;
  $: yExtent = sharedY && y !== undefined ? extent(data, y) : undefined;
  $: yDomain =
    yExtent &&
    niceDomain(
      zero ? Math.min(0, yExtent[0]) : yExtent[0],
      zero ? Math.max(0, yExtent[1]) : yExtent[1],
    );

  /**
   * The smallest and the largest value. Nothing for categories: a chart reads
   * the domain of those as indexes.
   * @param {ReadonlyArray<T>} rows
   * @param {(keyof T & string) | ((row: T, index: number) => unknown)} accessor
   * @returns {[number, number] | undefined}
   */
  function extent(rows, accessor) {
    const read = toAccessor(accessor);
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    for (let i = 0; i < rows.length; i++) {
      const value = read(rows[i], i);
      if (typeof value !== "number" && !(value instanceof Date)) continue;
      const number = Number(value);
      if (!Number.isFinite(number)) continue;
      if (number < min) min = number;
      if (number > max) max = number;
    }
    return min <= max ? [min, max] : undefined;
  }
</script>

<figure bind:this={ref} class:bx--viz-facets={true} {...$$restProps}>
  {#if title}
    <figcaption
      dir={$$slots.actions ? "auto" : undefined}
      class:bx--viz-chart__title={true}
      class:bx--viz-facets__title={$$slots.actions}
      use:overflowTitle={{ lazy: true }}
    >
      {title}
    </figcaption>
  {/if}
  {#if $$slots.actions}
    <!-- Beside the caption: in it, the time would be in the figure's name. -->
    <div dir="auto" class:bx--viz-facets__actions={true}>
      <slot name="actions" x={cursor} />
    </div>
  {/if}
  <div
    class:bx--viz-facets__grid={true}
    style:--bx-viz-columns={columns}
    style:--bx-viz-column={minColumnWidth}
  >
    {#each groups as [key, rows], index (key)}
      <div class:bx--viz-facets__cell={true}>
        <slot
          facet={key}
          {rows}
          {index}
          {yDomain}
          {xDomain}
          syncId={syncHover ? syncId : undefined}
        />
      </div>
    {/each}
  </div>
</figure>
