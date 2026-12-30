<script>
  /**
   * @event {{ x: number; y: number }} go Fires with the place that is pressed, on the drawing.
   */

  /** @type {ReadonlyArray<{ id: string; x: number; y: number; width: number; height: number }>} */
  export let nodes = [];

  /**
   * What the map shows.
   * @type {import("../utils/stage-view.js").Box}
   */
  export let box;

  /** @type {import("../utils/stage-view.js").StageView} */
  export let shown;

  /** @type {import("../utils/stage-view.js").Size} */
  export let size;

  /**
   * The node the keys or the pointer are at, which the map stays off.
   * @type {{ x: number; y: number; width: number; height: number } | undefined}
   */
  export let active = undefined;

  import { createEventDispatcher } from "svelte";

  const dispatch = createEventDispatcher();
  /** The most it takes, and what is free around it. */
  const MOST = { width: 120, height: 72 };
  const INSET = 8;

  $: scale = Math.min(MOST.width / box.width, MOST.height / box.height);
  $: map = { width: box.width * scale, height: box.height * scale };
  // Inside the map, so all four sides show.
  $: edge = 1 / scale;
  $: left = Math.max(box.x + edge, -shown.tx / shown.k);
  $: top = Math.max(box.y + edge, -shown.ty / shown.k);
  $: right = Math.min(
    box.x + box.width - edge,
    (size.width - shown.tx) / shown.k,
  );
  $: bottom = Math.min(
    box.y + box.height - edge,
    (size.height - shown.ty) / shown.k,
  );
  $: isAtStart = active !== undefined && isUnder(active, shown, size, map);

  /**
   * @param {import("../utils/stage-view.js").Box} node
   * @param {import("../utils/stage-view.js").StageView} view
   * @param {import("../utils/stage-view.js").Size} stage
   * @param {import("../utils/stage-view.js").Size} own
   */
  function isUnder(node, { k, tx, ty }, stage, own) {
    const end = (node.x + node.width) * k + tx;
    const foot = (node.y + node.height) * k + ty;
    return (
      end > stage.width - own.width - 2 * INSET &&
      foot > stage.height - own.height - 2 * INSET
    );
  }

  /** @param {MouseEvent & { currentTarget: Element }} event */
  function onClick(event) {
    const own = event.currentTarget.getBoundingClientRect();
    dispatch("go", {
      x: box.x + (event.clientX - own.left) / scale,
      y: box.y + (event.clientY - own.top) / scale,
    });
  }
</script>

<svg
  class:bx--viz-canvas__map={true}
  class:bx--viz-canvas__map--start={isAtStart}
  width={map.width}
  height={map.height}
  viewBox="{box.x} {box.y} {box.width} {box.height}"
  aria-hidden="true"
  on:click|stopPropagation={onClick}
  on:dblclick|stopPropagation
>
  {#each nodes as node (node.id)}
    <rect
      class:bx--viz-canvas__map-node={true}
      x={node.x}
      y={node.y}
      width={node.width}
      height={node.height}
    />
  {/each}
  <rect
    class:bx--viz-canvas__map-view={true}
    x={left}
    y={top}
    width={Math.max(0, right - left)}
    height={Math.max(0, bottom - top)}
  />
</svg>
