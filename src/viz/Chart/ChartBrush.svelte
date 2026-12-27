<script>
  /**
   * @restProps {g}
   */

  /** Specify the label of the handle where the range starts */
  export let startLabel = "Range start";

  /** Specify the label of the handle where the range ends */
  export let endLabel = "Range end";

  import { getContext, onMount } from "svelte";
  import ChartBrushHandles from "./ChartBrushHandles.svelte";
  import { brushEdges } from "./brush-geometry.js";
  import { CHART_CONTEXT } from "./context.js";

  /** @type {import("./context.js").ChartContext<any>} */
  const { scales, brush, setBrush, overlay } = getContext(CHART_CONTEXT);

  // A chart's drawing is hidden from screen readers, so its handles aren't
  // in it.
  $: overlay.set({
    component: ChartBrushHandles,
    props: { startLabel, endLabel },
  });
  onMount(() => () => overlay.set(null));

  /** @type {number | null} */
  let origin = null;
  let dragged = false;
  /** @type {[number, number] | null} */
  let before = null;

  /** @param {PointerEvent} event */
  function along(event) {
    const target = /** @type {SVGGraphicsElement} */ (event.currentTarget);
    const svg = target.ownerSVGElement;
    if (!svg) return 0;
    const rect = svg.getBoundingClientRect();
    const box = svg.viewBox.baseVal;
    const { plot } = $scales;
    if ($scales.horizontal) {
      const py = ((event.clientY - rect.top) / rect.height) * box.height;
      return Math.min(plot.y1, Math.max(plot.y0, py));
    }
    const px = ((event.clientX - rect.left) / rect.width) * box.width;
    return Math.min(plot.x1, Math.max(plot.x0, px));
  }

  /** @param {PointerEvent} event */
  function onPointerDown(event) {
    if (event.button !== 0) return;
    origin = along(event);
    dragged = false;
    before = $brush;
    /** @type {Element} */ (event.currentTarget).setPointerCapture(
      event.pointerId,
    );
  }

  /** @param {PointerEvent} event */
  function onPointerMove(event) {
    // The chart's own Shift-drag takes the pointer, and with it the release.
    if (event.buttons === 0) origin = null;
    if (origin === null) return;
    const now = along(event);
    if (Math.abs(now - origin) < 3 && !dragged) return;
    dragged = true;
    setBrush(toRange(origin, now), true);
  }

  /** @param {PointerEvent} event */
  function onPointerUp(event) {
    if (origin === null) return;
    const now = along(event);
    /** @type {Element} */ (event.currentTarget).releasePointerCapture(
      event.pointerId,
    );
    if (dragged) setBrush(toRange(origin, now));
    else if ($scales.step) toggleSlot($scales.x.invert(now));
    else if ($brush) setBrush(null);
    origin = null;
  }

  // The browser took the touch, to scroll the page.
  function onPointerCancel() {
    if (origin !== null && dragged) setBrush(before, true);
    origin = null;
    dragged = false;
  }

  /** @param {number} slot */
  function toggleSlot(slot) {
    const isOn = $brush?.[0] === slot && $brush[1] === slot;
    setBrush(isOn ? null : [slot, slot]);
  }

  /**
   * A click that set the range must not select the point under it.
   * @param {MouseEvent} event
   */
  function onClick(event) {
    if (dragged || $scales.step) {
      event.stopPropagation();
      dragged = false;
    }
  }

  /**
   * @param {number} a
   * @param {number} b
   * @returns {[number, number]}
   */
  function toRange(a, b) {
    const lo = $scales.x.invert(Math.min(a, b));
    const hi = $scales.x.invert(Math.max(a, b));
    return [Math.min(lo, hi), Math.max(lo, hi)];
  }

  $: edges = $brush && brushEdges($brush, $scales);
</script>

<!-- The handles are the keyboard's way in. A click here only keeps the end of
     a drag from selecting the point under it. -->
<!-- svelte-ignore a11y-no-static-element-interactions -->
<!-- svelte-ignore a11y-click-events-have-key-events -->
<g class:bx--viz-brush={true} {...$$restProps}>
  <rect
    class:bx--viz-brush__hit={true}
    x={$scales.plot.x0}
    y={$scales.plot.y0}
    width={Math.max(0, $scales.plot.x1 - $scales.plot.x0)}
    height={Math.max(0, $scales.plot.y1 - $scales.plot.y0)}
    on:pointerdown={onPointerDown}
    on:pointermove={onPointerMove}
    on:pointerup={onPointerUp}
    on:pointercancel={onPointerCancel}
    on:click={onClick}
  />
  {#if edges}
    {@const { plot, horizontal } = $scales}
    <rect
      class:bx--viz-brush__area={true}
      aria-hidden="true"
      x={horizontal ? plot.x0 : edges[0]}
      y={horizontal ? edges[0] : plot.y0}
      width={horizontal ? plot.x1 - plot.x0 : edges[1] - edges[0]}
      height={horizontal ? edges[1] - edges[0] : plot.y1 - plot.y0}
    />
  {/if}
</g>
