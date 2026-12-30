<script>
  /**
   * @event {{ index: number }} hover Fires when the pointer or a key moves to another node, and with `-1` when it leaves.
   * @event {{ index: number; originalEvent: Event }} select Fires when a node is activated by click, Enter or Space. Requires `selectable`.
   * @event {{ id: string; collapsed: boolean }} fold Fires when what is under a node is folded away or shown.
   * @event {{ width: number; height: number }} resize Fires with the width of the plot, and with the height a fullscreen chart leaves for it, or 0.
   * @event {{ key: string | number; isolate: boolean }} toggle Fires when a name in the legend is pressed.
   */

  /**
   * @extendProps {"./ChartFrame.svelte"} ChartFrameProps
   */

  /**
   * What the default slot draws, in the order of the keys.
   * @type {ReadonlyArray<import("./nodes.js").ChartNode>}
   */
  export let nodes = [];

  export let title = "";

  /** @type {"chart" | "table"} */
  export let view = "chart";

  export let width = 640;

  export let height = 0;

  /**
   * The ids of the nodes whose children are folded away.
   * @type {ReadonlyArray<string | number>}
   */
  export let collapsed = [];

  export let selectable = false;

  /**
   * The id of the selected node.
   * @type {string | null}
   */
  export let selected = null;

  /** @type {{ expanded: string; collapsed: string; selected: string }} */
  export let words = {
    expanded: "expanded",
    collapsed: "collapsed",
    selected: "selected",
  };

  export let error = false;

  export let empty = false;

  export let errorText = "Could not load this chart";

  export let emptyText = "No data";

  /** @type {null | HTMLElement} */
  export let ref = null;

  import { createEventDispatcher, tick } from "svelte";
  import { treeKey } from "../utils/fold-tree.js";
  import ChartFrame from "./ChartFrame.svelte";

  const dispatch = createEventDispatcher();

  /** @type {string | null} */
  let activeId = null;
  /**
   * What the tooltip points at, in the plot.
   * @type {{ x: number; y: [number, number] } | null}
   */
  let spot = null;

  $: active = nodes.findIndex(({ id }) => id === activeId);
  $: hovered = nodes[active];
  $: stops = nodes.map((node) =>
    [
      ...node.stop,
      ...(node.count > 0
        ? [node.isFolded ? words.collapsed : words.expanded]
        : []),
      ...(selectable && node.id === selected ? [words.selected] : []),
    ].join(", "),
  );
  // A name that is whole needs no box to say it again.
  $: tip = hovered?.whole && spot ? { ...spot, ...hovered.whole } : null;

  /** @param {number} index */
  function setActive(index) {
    const id = nodes[index]?.id ?? null;
    if (id === activeId) return;
    activeId = id;
    dispatch("hover", { index });
  }

  /** @param {number} index */
  function fold(index) {
    const { id, count, isFolded } = nodes[index];
    if (count === 0) return;
    keepInPlace(ref?.querySelector("[data-active]"));
    collapsed = isFolded
      ? collapsed.filter((each) => String(each) !== id)
      : [...collapsed, id];
    dispatch("fold", { id, collapsed: !isFolded });
  }

  /**
   * Holds a node under the pointer that pressed it, as the drawing gets
   * another width, so a second press at the same place is on it too.
   * @param {Element | null | undefined} node
   */
  async function keepInPlace(node) {
    /** @type {HTMLElement | null | undefined} */
    const drawing = node?.closest(".bx--viz-chart__drawing");
    const plot = drawing?.parentElement;
    if (!node || !drawing || !plot?.matches(":hover")) return;
    const { left } = node.getBoundingClientRect();
    await tick();
    drawing.style.translate = "";
    const moved = () => left - node.getBoundingClientRect().left;
    drawing.scrollLeft -= moved();
    const place = plot.getBoundingClientRect();
    const box = drawing.getBoundingClientRect();
    const by = Math.max(
      Math.min(0, place.left - box.left),
      Math.min(Math.max(0, place.right - box.right), moved()),
    );
    if (Math.abs(by) < 1) return;
    drawing.style.translate = `${by}px`;
    plot.addEventListener(
      "mouseleave",
      () => {
        drawing.style.translate = "";
      },
      { once: true },
    );
  }

  /**
   * @param {number} index
   * @param {Event} originalEvent
   */
  function press(index, originalEvent) {
    if (!selectable) {
      fold(index);
      return;
    }
    const { id } = nodes[index];
    selected = selected === id ? null : id;
    dispatch("select", { index, originalEvent });
  }

  /** @param {number} index */
  async function goTo(index) {
    spot = null;
    setActive(index);
    await tick();
    const node = ref?.querySelector("[data-active]");
    if (!node) return;
    // As when the focus moves, so a node out of sight comes into view.
    node.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    const { left, right, top, bottom } = node.getBoundingClientRect();
    pointAt(node, (left + right) / 2, [top, bottom]);
  }

  /**
   * @param {Element} element
   * @param {number} x Of the window, as are the others.
   * @param {[number, number]} y
   */
  function pointAt(element, x, [top, bottom]) {
    const plot = element.closest(".bx--viz-chart__plot");
    if (!plot) return;
    const box = plot.getBoundingClientRect();
    spot = {
      x: (x - box.left) / (box.width || 1),
      y: [top - box.top, bottom - box.top],
    };
  }

  /** @param {KeyboardEvent} event */
  function onKey({ key }) {
    if (nodes.length === 0) return false;
    const action = treeKey(key, nodes, active);
    if (action === "fold") fold(active);
    else if (action) goTo(action.to);
    return action !== null;
  }

  /** @param {MouseEvent & { currentTarget: Element }} event */
  function onMousemove({ currentTarget, clientX, clientY }) {
    pointAt(currentTarget, clientX, [clientY - 12, clientY + 12]);
  }
</script>

<ChartFrame
  bind:ref
  bind:view
  {title}
  {width}
  {height}
  scrolls
  {stops}
  {active}
  {tip}
  {onKey}
  {error}
  {empty}
  {...$$restProps}
  on:resize
  on:toggle
  on:step={({ detail: { index } }) => goTo(index)}
  on:select={({ detail: { index, originalEvent } }) =>
    press(index, originalEvent)}
>
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <g on:mousemove={onMousemove}>
    <slot {active} {setActive} {press} {fold} />
  </g>
  <svelte:fragment slot="actions"><slot name="actions" /></svelte:fragment>
  <svelte:fragment slot="empty">
    <slot name="empty">{emptyText}</slot>
  </svelte:fragment>
  <svelte:fragment slot="error">
    <slot name="error">{errorText}</slot>
  </svelte:fragment>
</ChartFrame>
