<script>
  /**
   * @template [T=any]
   */

  /**
   * @extendProps {"../LineChart/LineChart.svelte"} LineChartProps<T>
   * @event {{ datum: T; series: string | number; index: number; originalEvent: Event }} select Fires when the focused datum is activated by click, Enter, or Space.
   * @event {{ x: number; points: Array<{ datum: T; series: string | number; index: number; y: number }> } | null} hover Fires when the pointer or keyboard focus moves to another x, and with `null` when it leaves.
   * @event {{ series: string | number; hidden: boolean }} legend:toggle Fires when a group is shown or hidden.
   * @event {{ xDomain: [number, number]; yDomain: [number, number]; count: number }} update Fires after the data or its domain changes. Requires `emitUpdate`.
   */

  /**
   * Specify how to read the time since the start from a row: a key or a
   * function.
   * @type {(keyof T & string) | ((row: T, index: number) => number | Date | string)}
   */
  export let x;

  /**
   * Specify how to read the share that came back, from 0 to 1: a key or a
   * function.
   * @type {(keyof T & string) | ((row: T, index: number) => number | null | undefined)}
   */
  export let y;

  /**
   * Specify a share to compare with, from 0 to 1, such as a target or the
   * average of the groups.
   * @type {number | undefined}
   */
  export let baseline = undefined;

  /** Specify the label of the baseline */
  export let baselineLabel = "Baseline";

  /**
   * Specify when to draw a point on each datum. Each one was measured, so by
   * default all are drawn.
   * @type {"none" | "hover" | "all" | "auto"}
   */
  export let points = "all";

  /**
   * Set to `false` to hide the tooltip and the ruler, or pass options:
   * `sort` for the order of its rows, `maxRows` to fold the rest into one
   * line, `delay` for how long a pointer rests before it shows.
   * @type {boolean | import("../Chart/model.js").TooltipOptions<T>}
   */
  export let tooltip = true;
  $: tooltipProps = typeof tooltip === "object" ? tooltip : {};

  /**
   * Specify whether to show the chart or its data as a table.
   * @type {"chart" | "table"}
   */
  export let view = "chart";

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

  /**
   * Obtain a reference to the figure element.
   * @bindable readonly
   * @type {null | HTMLElement}
   */
  export let ref = null;

  import ChartThreshold from "../Chart/ChartThreshold.svelte";
  import ChartTooltip from "../Chart/ChartTooltip.svelte";
  import LineChart from "../LineChart/LineChart.svelte";
</script>

<!-- A share of a group: the axis runs from none of it to all of it. -->
<LineChart
  yDomain={[0, 1]}
  yFormat={{ style: "percent", maximumFractionDigits: 0 }}
  {x}
  {y}
  {points}
  {tooltip}
  bind:view
  bind:hidden
  bind:selected
  bind:ref
  {...$$restProps}
  on:select
  on:hover
  on:update
  on:legend:toggle
>
  {#if baseline !== undefined}
    <!-- Every group starts at the top left, so the label is clear there. -->
    <ChartThreshold
      y={baseline}
      label={baselineLabel}
      kind="info"
      labelAlign="start"
    />
  {/if}
  <slot />
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="tooltip">
    <slot name="tooltip"><ChartTooltip {...tooltipProps} /></slot>
  </svelte:fragment>
</LineChart>
