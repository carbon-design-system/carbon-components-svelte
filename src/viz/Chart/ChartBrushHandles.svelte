<script>
  /** @type {string} */
  export let startLabel;

  /** @type {string} */
  export let endLabel;

  import { getContext } from "svelte";
  import {
    brushEdges,
    clampBrush,
    edgeValue,
    nextStop,
  } from "./brush-geometry.js";
  import { CHART_CONTEXT } from "./context.js";
  import { fromSpace, toSpace } from "./x-space.js";

  /** Shares of the visible axis that an arrow key and Page Up move at least. */
  const STEP = 0.01;
  const LARGE_STEP = 0.1;

  /** @type {import("./context.js").ChartContext<any>} */
  const { groups, scales, size, zoom, fullX, brush, setBrush, state } =
    getContext(CHART_CONTEXT);

  /** @typedef {"start" | "end"} End */

  /** @type {{ kind: End; range: [number, number]; grab: number; moved: boolean } | null} */
  let drag = null;
  /** @type {End | null} */
  let focused = null;

  $: if ($state !== "ready") {
    drag = null;
    focused = null;
  }
  $: full = $fullX.domain;
  $: band = $fullX.kind === "category";
  $: log = $fullX.log;
  $: visible = $zoom ?? full;
  $: current = $brush ?? (band ? wholeSlots(visible) : visible);
  $: edges = brushEdges(current, $scales);
  $: plot = $scales.plot;
  $: axis = $scales.horizontal ? [plot.y0, plot.y1] : [plot.x0, plot.x1];
  /** @type {{ kind: End; label: string; edge: number; value: number }[]} */
  let ends;
  $: ends = [
    { kind: "start", label: startLabel, edge: edges[0], value: current[0] },
    { kind: "end", label: endLabel, edge: edges[1], value: current[1] },
  ];
  // Outside a zoomed plot, a handle in use waits at the edge. Without it the
  // focus and the drag would be lost.
  $: handles = ends
    .filter(
      ({ kind, edge }) =>
        (edge >= axis[0] - 1 && edge <= axis[1] + 1) ||
        kind === focused ||
        kind === drag?.kind,
    )
    .map((end) => ({
      ...end,
      at: Math.min(Math.max(end.edge, axis[0]), axis[1]),
    }));

  /**
   * The zoom bar can stop inside a slot, but a range holds whole ones.
   * @param {readonly [number, number]} range
   * @returns {[number, number]}
   */
  function wholeSlots([start, end]) {
    const first = Math.ceil(start);
    const last = Math.floor(end);
    return first <= last ? [first, last] : [last, last];
  }

  /**
   * @param {readonly [number, number]} range
   * @param {"start" | "end" | "both"} moving
   */
  function clamp(range, moving) {
    const known = [...range, ...full];
    /** @param {number} value */
    const placeOf = (value) => toSpace(log, value);
    const [start, end] = clampBrush(
      [placeOf(range[0]), placeOf(range[1])],
      moving,
      [placeOf(full[0]), placeOf(full[1])],
      band,
    );
    /** @type {[number, number]} */
    const next = [fromSpace(log, start, known), fromSpace(log, end, known)];
    return next[0] <= full[0] && next[1] >= full[1] ? null : next;
  }

  /** @param {PointerEvent & { currentTarget: HTMLElement }} event */
  function along({ currentTarget, clientX, clientY }) {
    const box = currentTarget.parentElement?.getBoundingClientRect();
    if (!box) return 0;
    return $scales.horizontal
      ? clientY - box.top
      : ((clientX - box.left) / box.width) * $size.width;
  }

  /**
   * @param {PointerEvent & { currentTarget: HTMLElement }} event
   * @param {{ kind: End; at: number }} handle
   */
  function onPointerDown(event, { kind, at }) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag = {
      kind,
      range: [current[0], current[1]],
      grab: along(event) - at,
      moved: false,
    };
  }

  /** @param {PointerEvent & { currentTarget: HTMLElement }} event */
  function onPointerMove(event) {
    if (!drag) return;
    drag.moved = true;
    const { kind, range, grab } = drag;
    const value = edgeValue(along(event) - grab, kind, $scales);
    setBrush(
      clamp(kind === "start" ? [value, range[1]] : [range[0], value], kind),
      true,
    );
  }

  function onPointerUp() {
    if (drag?.moved) setBrush($brush && [$brush[0], $brush[1]]);
    drag = null;
  }

  /**
   * @param {KeyboardEvent} event
   * @param {End} kind
   */
  function onKeydown(event, kind) {
    if (event.key === "Escape") {
      if (!$brush) return;
      event.stopPropagation();
      setBrush(null);
      return;
    }
    // On a horizontal chart the axis runs down the page.
    const down = $scales.horizontal ? STEP : -STEP;
    const by = {
      ArrowRight: STEP,
      ArrowLeft: -STEP,
      ArrowDown: down,
      ArrowUp: -down,
      PageUp: LARGE_STEP,
      PageDown: -LARGE_STEP,
      Home: -1,
      End: 1,
    }[event.key];
    if (by === undefined) return;
    event.preventDefault();
    const [start, end] = current;
    const from = kind === "start" ? start : end;
    const far = Math.abs(by) === 1;
    const [low, high] = far ? full : visible;
    const reach = by * (toSpace(log, high) - toSpace(log, low));
    const least =
      band && Math.abs(by) === STEP
        ? Math.sign(by)
        : log
          ? from * 10 ** reach - from
          : reach;
    const to = nextStop($groups, from, least, full);
    /** @type {ReturnType<typeof clamp>} */
    let next;
    if (event.shiftKey) {
      next = clamp(
        log
          ? [(start * to) / from, (end * to) / from]
          : [start + to - from, end + to - from],
        "both",
      );
    } else if (far) {
      // Home and End stop at the other handle, and don't push it.
      next =
        kind === "start"
          ? clamp([Math.min(to, end), end], "end")
          : clamp([start, Math.max(to, start)], "start");
    } else {
      next = clamp(kind === "start" ? [to, end] : [start, to], kind);
    }
    if (next?.[0] !== $brush?.[0] || next?.[1] !== $brush?.[1]) setBrush(next);
  }
</script>

{#if $state === "ready" && full[1] > full[0]}
  {#each handles as handle (handle.kind)}
    <button
      type="button"
      class:bx--viz-brush__handle={true}
      class:bx--viz-brush__handle--start={!$scales.horizontal &&
        handle.kind === "start"}
      class:bx--viz-brush__handle--horizontal={$scales.horizontal}
      class:bx--viz-brush__handle--top={$scales.horizontal &&
        handle.kind === "start"}
      role="slider"
      aria-label={handle.label}
      aria-orientation={$scales.horizontal ? "vertical" : "horizontal"}
      aria-valuemin={full[0]}
      aria-valuemax={full[1]}
      aria-valuenow={handle.value}
      aria-valuetext={$scales.xLabel(handle.value)}
      style:left={$scales.horizontal
        ? `${(plot.x0 / $size.width) * 100}%`
        : `${(handle.at / $size.width) * 100}%`}
      style:max-inline-size={$scales.horizontal
        ? undefined
        : `calc(${(handle.kind === "start" ? handle.at / $size.width : 1 - handle.at / $size.width) * 100}% + 4px)`}
      style:top="{$scales.horizontal ? handle.at : plot.y0}px"
      style:inline-size={$scales.horizontal
        ? `${((plot.x1 - plot.x0) / $size.width) * 100}%`
        : undefined}
      style:block-size={$scales.horizontal
        ? undefined
        : `${plot.y1 - plot.y0}px`}
      on:focus={() => (focused = handle.kind)}
      on:blur={() => (focused = null)}
      on:pointerdown={(event) => onPointerDown(event, handle)}
      on:pointermove={onPointerMove}
      on:pointerup={onPointerUp}
      on:pointercancel={onPointerUp}
      on:keydown={(event) => onKeydown(event, handle.kind)}
    ></button>
  {/each}
{/if}
