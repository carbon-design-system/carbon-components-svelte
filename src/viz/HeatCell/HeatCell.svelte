<script context="module">
  /**
   * The step of a value on a scale: 1 to 5, or 0 for no fill. A "change"
   * counts its edges away from zero, so 3 is its middle.
   * @param {number | null | undefined} value
   * @param {ReadonlyArray<number>} edges
   * @param {"blue" | "teal" | "change" | "warning"} scale
   */
  function getStep(value, edges, scale) {
    if (value == null || Number.isNaN(value) || edges.length === 0) return 0;
    const amount = scale === "change" ? Math.abs(value) : value;
    const passed = edges.filter((edge) => amount >= edge).length;
    if (scale === "warning") return Math.min(passed, 1);
    if (scale !== "change") return Math.min(passed + 1, 5);
    if (passed === 0) return 0;
    return 3 + Math.sign(value) * Math.min(passed, 2);
  }

  /**
   * @param {number | null | undefined} value
   * @param {"blue" | "teal" | "change" | "warning"} scale
   */
  function formatValue(value, scale) {
    if (value == null || scale !== "change" || value === 0) return `${value}`;
    return `${value > 0 ? "+" : "\u2212"}${Math.abs(value)}`;
  }
</script>

<script>
  /**
   * @restProps {span}
   * @slot {{}} - The formatted value. Shows `value` by default.
   */

  /**
   * Specify the value that picks the step.
   * `null` and `undefined` show a dash without a fill.
   * @type {number | null | undefined}
   */
  export let value = undefined;

  /**
   * Specify where the steps start, from low to high.
   * A value on an edge belongs to the higher step.
   * Four edges give the five steps of "blue" and "teal". "change" takes two,
   * counted away from zero in both directions, and "warning" takes one.
   * Without edges, the cell has no fill.
   * @type {ReadonlyArray<number>}
   */
  export let edges = [];

  /**
   * Specify the colors.
   * "blue" and "teal" go from little to much.
   * "change" is red below zero and cyan above it, with no color in between.
   * "warning" marks only the values at or over its edge, with an icon.
   * @type {"blue" | "teal" | "change" | "warning"}
   */
  export let scale = "blue";

  /** Specify the assistive text for a cell without a value */
  export let noValueText = "No data";

  /** Specify the assistive text for the icon of a "warning" */
  export let iconDescription = "Warning";

  import BuiltinWarningAltFilled from "../../icons/WarningAltFilled.svelte";
  import { getIconContext } from "../../utils/icon-context.js";

  const { WarningAltFilled = BuiltinWarningAltFilled } = getIconContext();

  $: empty = value == null || Number.isNaN(value);
  $: step = getStep(value, edges, scale);
</script>

<span
  class:bx--heat-cell={true}
  class:bx--heat-cell--filled={step > 0}
  data-scale={step > 0 ? scale : undefined}
  data-step={step > 0 ? step : undefined}
  {...$$restProps}
>
  {#if empty}
    <span aria-hidden="true">–</span>
    <span class:bx--visually-hidden={true}>{noValueText}</span>
  {:else}
    {#if scale === "warning" && step > 0}
      <WarningAltFilled class="bx--heat-cell__icon" title={iconDescription} />
    {/if}
    <bdi dir="ltr"><slot>{formatValue(value, scale)}</slot></bdi>
  {/if}
</span>
