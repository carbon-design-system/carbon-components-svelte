<script>
  /**
   * @event {{ threshold: { value: number; kind: "target" | "band" }; direction: "above" | "below"; value: number }} threshold Fires when an update moves the value across the target or a band boundary. Never fires on mount.
   */

  /** @restProps {div} */

  /** Specify the measured value */
  export let value = 0;

  /**
   * Specify the target, drawn as a tick across the bar.
   * @type {number | null | undefined}
   */
  export let target = undefined;

  /** Specify the start of the scale */
  export let min = 0;

  /**
   * Specify the end of the scale.
   * Defaults to the largest of the value, the target, and the last band.
   * @type {number | undefined}
   */
  export let max = undefined;

  /**
   * Specify the upper bounds of the qualitative bands, ascending.
   * The last band runs to the end of the scale.
   * @type {ReadonlyArray<number>}
   */
  export let bands = [];

  /**
   * Specify the accessible name. The value and the target are appended to it.
   * Leave empty to mark the graphic as decorative.
   */
  export let label = "";

  /** Specify the word written before the target in the accessible name */
  export let targetLabel = "target";

  /**
   * Specify the color of the measure. Defaults to a high contrast neutral.
   * @type {import("../utils/tokens.js").VizColor | undefined}
   */
  export let color = undefined;

  /**
   * Specify the size.
   * @type {"sm" | "md" | "lg"}
   */
  export let size = "md";

  /** Set to `true` to write the value next to the bar */
  export let showValue = false;

  /**
   * Specify the room for the written value, as a CSS length. Give every chart
   * in a column the same one, so their bars line up.
   */
  export let numberWidth = "6ch";

  /**
   * Specify how values are written: `Intl.NumberFormat` options or a function.
   * @type {import("../utils/format-compact.js").NumberFormat | undefined}
   */
  export let format = undefined;

  /**
   * Specify the locale.
   * @type {string | undefined}
   */
  export let locale = undefined;

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { createEventDispatcher, tick } from "svelte";
  import { getLocaleContext } from "../../utils/locale-context.js";
  import { getBulletGeometry } from "../utils/bullet.js";
  import { resolveFormat } from "../utils/format-compact.js";
  import { crossings } from "../utils/thresholds.js";
  import { vizColor } from "../utils/tokens.js";

  const localeContext = getLocaleContext();

  const dispatch = createEventDispatcher();

  /** @type {number | undefined} */
  let previous;

  $: effectiveLocale = locale ?? $localeContext.locale;
  $: geometry = getBulletGeometry({ value, target, min, max, bands });
  $: formatValue = resolveFormat(format, effectiveLocale);
  $: text = Number.isFinite(value) ? formatValue(value) : "";
  $: name = [
    label,
    [
      text,
      geometry.targetPct === null
        ? ""
        : `${targetLabel} ${formatValue(Number(target))}`,
    ]
      .filter(Boolean)
      .join(", "),
  ]
    .filter(Boolean)
    .join(": ");
  $: announce(value, target, bands);

  /**
   * @param {number} next
   * @param {number | null | undefined} goal
   * @param {ReadonlyArray<number>} bounds
   */
  function announce(next, goal, bounds) {
    const prev = previous;
    previous = next;
    if (prev === undefined) return;

    /** @type {Array<{ value: number; kind: "target" | "band" }>} */
    const marks = bounds.map((value) => ({ value, kind: "band" }));
    if (goal !== undefined && goal !== null) {
      marks.push({ value: goal, kind: "target" });
    }

    const crossed = crossings(
      prev,
      next,
      marks.sort((a, b) => a.value - b.value),
    );
    if (crossed.length === 0) return;

    tick().then(() => {
      for (const crossing of crossed) {
        dispatch("threshold", { ...crossing, value: next });
      }
    });
  }
</script>

<div
  bind:this={ref}
  class:bx--viz-bullet={true}
  class:bx--viz-bullet--sm={size === "sm"}
  class:bx--viz-bullet--lg={size === "lg"}
  role={label ? "img" : undefined}
  aria-label={label ? name : undefined}
  aria-hidden={label || showValue ? undefined : "true"}
  style:--bx-viz-color={vizColor(color)}
  style:--bx-viz-number={showValue ? numberWidth : undefined}
  {...$$restProps}
>
  <span class:bx--viz-bullet__track={true}>
    <span class:bx--viz-bullet__bands={true}>
      {#each geometry.bands as band (band.index)}
        <span
          class:bx--viz-bullet__band={true}
          style:--bx-viz-pct={band.pct}
          style:--bx-viz-step={geometry.bands.length - band.index}
        ></span>
      {/each}
    </span>
    <span
      class:bx--viz-bullet__measure={true}
      style:--bx-viz-pct={geometry.valuePct}
    ></span>
    {#if geometry.targetPct !== null}
      <span
        class:bx--viz-bullet__target={true}
        style:--bx-viz-pct={geometry.targetPct}
      ></span>
    {/if}
  </span>
  {#if showValue && text}
    <span class:bx--viz-bullet__value={true}><bdi>{text}</bdi></span>
  {/if}
</div>
