<script>
  /**
   * @event {import("./parallel-geometry.js").ParallelBrushes} change Fires with all ranges when one changes.
   */

  /** @type {ReadonlyArray<import("./parallel-geometry.js").ParallelMeasure>} */
  export let measures = [];

  /** @type {ReadonlyArray<import("./parallel-geometry.js").ParallelAxis>} */
  export let axes = [];

  /** @type {import("./parallel-geometry.js").ParallelBrushes} */
  export let brushes = {};

  /** @type {import("./describe-parallel.js").ParallelWords} */
  export let words;

  /** @type {(axis: number, value: number) => string} */
  export let write;

  /** The width of the drawing. */
  export let width = 0;

  /** The height of the drawing below this. */
  export let height = 0;

  /** The top of the axes. */
  export let top = 0;

  /** The bottom of the axes. */
  export let bottom = 0;

  /** How many rows are in every range. */
  export let count = 0;

  /** How many rows there are. */
  export let total = 0;

  /** @type {string | undefined} */
  export let locale = undefined;

  import { createEventDispatcher } from "svelte";
  import { brushStep, moveEnd } from "./parallel-geometry.js";

  const dispatch = createEventDispatcher();
  /** What the pointer can press of an axis, and the width of a range on it. */
  const TARGET = 24;
  const WIDTH = 12;
  /** From a range to the value of its end. */
  const GAP = 4;
  /** How far the pointer goes before it is a drag. */
  const SLOP = 3;
  /** How near the pointer is to an end that it takes. */
  const NEAR = 8;
  /** Steps of the page keys. */
  const LARGE = 10;

  /**
   * What the pointer drags: an end of the range, or both from where it went
   * down.
   * @type {{ axis: number; end: 0 | 1 | null; from: number; hasMoved: boolean } | null}
   */
  let drag = null;
  /**
   * The end that moves, or that the keys are in, which says its value.
   * @type {{ axis: number; end: 0 | 1 } | null}
   */
  let held = null;

  $: ranges = measures.map(({ key, domain }, i) => {
    const range = brushes[key];
    const values = [...(range ?? domain)].sort((a, b) => a - b);
    return {
      key,
      x: axes[i].x,
      isSet: range !== undefined,
      ends: /** @type {const} */ ([0, 1]).map((end) => ({
        end,
        value: values[end],
        y: axes[i].scale.map(values[end]),
      })),
    };
  });

  // Not past the first and the last axis, where the plot would scroll to it.
  $: leftOf = (/** @type {number} */ x, /** @type {number} */ size) =>
    Math.min(Math.max(x - size / 2, 0), width - size);

  /**
   * @param {number} axis
   * @param {[number, number] | null} range
   */
  function setRange(axis, range) {
    const { key } = measures[axis];
    if (!range && !brushes[key]) return;
    const { [key]: _old, ...others } = brushes;
    dispatch("change", range ? { ...others, [key]: range } : others);
  }

  /** @param {PointerEvent & { currentTarget: Element }} event */
  function heightOf({ currentTarget, clientY }) {
    const y = clientY - currentTarget.getBoundingClientRect().top + top;
    return Math.min(Math.max(y, top), bottom);
  }

  /**
   * @param {PointerEvent & { currentTarget: Element }} event
   * @param {number} axis
   */
  function onPointerDown(event, axis) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const from = heightOf(event);
    const near = ranges[axis].isSet
      ? ranges[axis].ends.find(({ y }) => Math.abs(y - from) <= NEAR)
      : undefined;
    drag = { axis, end: near ? near.end : null, from, hasMoved: false };
    held = near ? { axis, end: near.end } : null;
  }

  /** @param {PointerEvent & { currentTarget: Element }} event */
  function onPointerMove(event) {
    if (!drag) return;
    const to = heightOf(event);
    if (!drag.hasMoved && Math.abs(to - drag.from) < SLOP) return;
    drag.hasMoved = true;
    const { axis, end, from } = drag;
    const { domain, key } = measures[axis];
    const { scale } = axes[axis];
    if (end !== null) {
      const next = moveEnd(domain, brushes[key], end, scale.invert(to));
      setRange(axis, next);
      return;
    }
    const [low, high] = [scale.invert(from), scale.invert(to)].sort(
      (a, b) => a - b,
    );
    held = { axis, end: scale.invert(to) > scale.invert(from) ? 1 : 0 };
    setRange(
      axis,
      moveEnd(domain, moveEnd(domain, undefined, 0, low) ?? undefined, 1, high),
    );
  }

  function onPointerUp() {
    if (drag && !drag.hasMoved && drag.end === null) setRange(drag.axis, null);
    drag = null;
    held = null;
  }

  /**
   * @param {KeyboardEvent} event
   * @param {number} axis
   * @param {0 | 1} end
   */
  function onKeydown(event, axis, end) {
    const { domain, key } = measures[axis];
    if (event.key === "Escape") {
      if (!brushes[key]) return;
      event.stopPropagation();
      setRange(axis, null);
      return;
    }
    const step = brushStep(domain);
    const { value } = ranges[axis].ends[end];
    const to = {
      ArrowUp: value + step,
      ArrowRight: value + step,
      ArrowDown: value - step,
      ArrowLeft: value - step,
      PageUp: value + LARGE * step,
      PageDown: value - LARGE * step,
      // As far as the other end, which only the other keys take along.
      Home: end === 0 ? Math.min(...domain) : ranges[axis].ends[0].value,
      End: end === 1 ? Math.max(...domain) : ranges[axis].ends[1].value,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    // Not to the chart, whose keys go through the rows.
    event.stopPropagation();
    setRange(axis, moveEnd(domain, brushes[key], end, to));
  }
</script>

<!-- After the drawing and not over the plot, so it scrolls along. -->
<div class:bx--viz-parallel__brushes={true}>
  {#each ranges as { key, x, isSet, ends }, axis (key)}
    {@const above = Math.min(ends[0].y, ends[1].y)}
    {@const below = Math.max(ends[0].y, ends[1].y)}
    {#if isSet}
      <div
        class:bx--viz-parallel__range={true}
        style:left="{leftOf(x, WIDTH)}px"
        style:top="{above - height}px"
        style:width="{WIDTH}px"
        style:height="{Math.max(below - above, 2)}px"
      ></div>
    {/if}
    <!-- The ends are what the keyboard moves. -->
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
      class:bx--viz-parallel__strip={true}
      style:left="{leftOf(x, TARGET)}px"
      style:top="{top - height}px"
      style:width="{TARGET}px"
      style:height="{bottom - top}px"
      on:pointerdown={(event) => onPointerDown(event, axis)}
      on:pointermove={onPointerMove}
      on:pointerup={onPointerUp}
      on:pointercancel={onPointerUp}
    ></div>
    {#each ends as { end, value, y } (end)}
      <div
        class:bx--viz-parallel__end={true}
        role="slider"
        tabindex="0"
        aria-orientation="vertical"
        aria-label={end === 0
          ? words.lowest(measures[axis].label)
          : words.highest(measures[axis].label)}
        aria-valuemin={Math.min(...measures[axis].domain)}
        aria-valuemax={Math.max(...measures[axis].domain)}
        aria-valuenow={value}
        aria-valuetext={[
          write(axis, value),
          ...(count < total ? [words.inside(count, total, locale)] : []),
        ].join(". ")}
        style:left="{leftOf(x, WIDTH)}px"
        style:top="{y - height}px"
        style:width="{WIDTH}px"
        on:keydown={(event) => onKeydown(event, axis, end)}
        on:focus={() => (held = { axis, end })}
        on:blur={() => (held = null)}
      ></div>
    {/each}
    {#if held?.axis === axis}
      {@const { value, y } = ends[held.end]}
      {@const isLast = axis > 0 && axis === ranges.length - 1}
      <!-- The slider says it to a screen reader. -->
      <div
        class:bx--viz-parallel__value={true}
        class:bx--viz-parallel__value--before={isLast}
        aria-hidden="true"
        style:left="{leftOf(x, WIDTH) + (isLast ? -GAP : WIDTH + GAP)}px"
        style:top="{y - height}px"
      >
        {write(axis, value)}
      </div>
    {/if}
  {/each}
</div>
