<script>
  /**
   * @template {string | number} [Id=string]
   */

  /**
   * @extendProps {"../FunnelBars/FunnelBars.svelte"} FunnelBarsProps<Id>
   * @event {{ stage: import("../utils/funnel.js").FunnelStage<Id>; stats: import("../utils/funnel.js").FunnelStageStats; index: number; originalEvent: Event }} select Fires when a stage is activated by click or keyboard. Requires `selectable`.
   * @event {{ stage: import("../utils/funnel.js").FunnelStage<Id>; stats: import("../utils/funnel.js").FunnelStageStats; index: number } | null} hover Fires when the pointer or focus enters a stage, and with `null` when it leaves. Requires `selectable`.
   * @slot {{}} error - What to show when `error` is `true`, such as a button to try again.
   * @slot {{}} empty - What to show without `stages`.
   */

  /**
   * Specify the stages, in order.
   * @type {ReadonlyArray<import("../utils/funnel.js").FunnelStage<Id>>}
   */
  export let stages = [];

  /** Specify the title, shown above the funnel and used as its accessible name */
  export let title = "";

  /**
   * Specify the shape. `"bars"` keeps centered bars with no slopes between them.
   * @type {"bars" | "tapered"}
   */
  export let shape = "tapered";

  /**
   * Specify which conversion rates to show.
   * @type {"none" | "step" | "overall" | "both"}
   */
  export let rate = "overall";

  /**
   * Specify the row size.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "lg";

  /**
   * Specify the selected stage id.
   * @type {Id | undefined}
   */
  export let selected = undefined;

  /** Set to `true` when the data could not load */
  export let error = false;

  /** Specify the text to show when `error` is `true` */
  export let errorText = "Could not load this chart";

  /** Specify the text to show without `stages` */
  export let emptyText = "No data";

  /**
   * Obtain a reference to the table element.
   * @bindable readonly
   * @type {null | HTMLTableElement}
   */
  export let ref = null;

  import FunnelBars from "../FunnelBars/FunnelBars.svelte";
</script>

<figure class:bx--viz-funnel-chart={true}>
  {#if title}
    <!-- The table caption carries the same title, with the overall conversion. -->
    <div class:bx--viz-chart__title={true} aria-hidden="true">{title}</div>
  {/if}
  <FunnelBars
    bind:selected
    bind:ref
    {...$$restProps}
    {stages}
    {shape}
    {rate}
    {size}
    {error}
    label={title}
    align="center"
    on:select
    on:hover
  >
    <slot name="error" slot="error">{errorText}</slot>
    <slot name="empty" slot="empty">{emptyText}</slot>
  </FunnelBars>
</figure>
