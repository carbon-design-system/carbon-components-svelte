<script>
  /**
   * @template [T=any]
   */

  /**
   * @extendProps {"../IcicleChart/IcicleChart.svelte"} IcicleChartProps<T>
   */

  /**
   * @event {import("../utils/partition.js").PartitionItem<T> | null} hover Fires when the pointer or a key moves to another frame, and with `null` when it leaves.
   * @event {import("../utils/partition.js").PartitionItem<T> & { originalEvent: Event }} select Fires when a frame is activated by click, Enter or Space. Requires `selectable`.
   * @event {{ series: string | number; hidden: boolean }} legend:toggle Fires when a branch is shown or hidden.
   */

  /**
   * @slot {{}} actions - Controls at the end of the title row, before the toolbar.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `data`.
   */

  /**
   * Specify how to read the id of a frame: a property name or a function.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number)}
   */
  export let id;

  /**
   * Specify how to read the id of the caller. A frame without one is at the
   * bottom.
   * @type {(keyof T & string) | ((row: T, index: number) => string | number | null | undefined)}
   */
  export let parent;

  /**
   * Specify how to read the time spent in a frame and in what it calls. What
   * it spends itself stays empty above it.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let value;

  /**
   * Specify the id of the frame to start from. Its callers stay below it at
   * full width, as steps back out. Set it from the `select` event to go into a
   * frame.
   * @type {string | number | null}
   */
  export let root = null;

  /**
   * Specify which way the calls grow.
   * @type {"down" | "up"}
   */
  export let direction = "up";

  /**
   * Specify the id of the selected frame.
   * @type {string | null}
   */
  export let selected = null;

  /**
   * Specify the ids of the hidden branches, or the hidden groups. The last
   * one that shows can't be hidden.
   * @type {ReadonlyArray<string | number>}
   */
  export let hidden = [];

  /**
   * Specify whether to show the chart or its data as a table.
   * @type {"chart" | "table"}
   */
  export let view = "chart";

  /** Specify the text shown in the error state */
  export let errorText = "Could not load this chart";

  /** Specify the text shown when there is no data */
  export let emptyText = "No data";

  /**
   * Obtain a reference to the figure element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import IcicleChart from "../IcicleChart/IcicleChart.svelte";
</script>

<IcicleChart
  bind:root
  bind:selected
  bind:hidden
  bind:view
  bind:ref
  {id}
  {parent}
  {value}
  {errorText}
  {emptyText}
  {direction}
  {...$$restProps}
  on:hover
  on:select
  on:legend:toggle
>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</IcicleChart>
