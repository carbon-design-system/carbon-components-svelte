<script>
  /**
   * Internal. One level of a `TreeSelect` with `layout="columns"`: a list
   * that scrolls, and windows its rows, by itself.
   * @slot {{ row: import("./tree-select-rows.js").TreeSelectRow<any> }}
   * @slot {{}} end
   */

  /** @type {ReadonlyArray<import("./tree-select-rows.js").TreeSelectRow<any>>} */
  export let rows = [];

  /**
   * The DOM id of the column, which its parent row owns. Unset for the first
   * column, whose rows belong to the tree itself.
   * @type {string | undefined}
   */
  export let id = undefined;

  /**
   * The DOM id of the parent row's name.
   * @type {string | undefined}
   */
  export let labelledBy = undefined;

  /** The row with the keyboard highlight, or -1. */
  export let highlightedIndex = -1;

  /** The row to show when the column opens, or -1. */
  export let initialIndex = -1;

  /** The width in pixels. */
  export let width = 0;

  /** The height of the menu in pixels. */
  export let height = 0;

  /** @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined} */
  export let size = undefined;

  /** Whether the rows have the height of the fluid variant. */
  export let fluidRows = false;

  /** @type {undefined | boolean | object} */
  export let virtualize = undefined;

  import { onMount, tick } from "svelte";
  import { shouldVirtualizeMenu } from "../ListBox/list-box-utils.js";
  import { createMenuWindow } from "../ListBox/menu-window.js";
  import VirtualWindow from "../VirtualList/VirtualWindow.svelte";
  import { scrollIntoViewWithin } from "../utils/scroll-into-view-within.js";

  /** @type {null | HTMLDivElement} */
  let ref = null;
  let scrollTop = 0;
  /** @type {import("../ListBox/menu-window.js").MenuWindowState} */
  let windowState;
  /** @type {typeof rows} */
  let itemsToRender;

  const menuWindow = createMenuWindow({
    getContainer: () => ref,
    onScrollTop: (next) => {
      scrollTop = next;
    },
    onState: (state) => {
      windowState = state;
    },
  });

  $: shouldVirtualize = shouldVirtualizeMenu({ items: rows, virtualize });
  $: windowState = menuWindow.update({
    items: /** @type {any[]} */ (rows),
    shouldVirtualize,
    virtualize,
    size,
    fluid: fluidRows,
    scrollTop,
    containerHeight: height,
  });
  $: itemsToRender = /** @type {any} */ (windowState.itemsToRender);

  /**
   * The row of the whole branch has the id of a node in another column. No
   * node has the id `null`.
   * @param {import("./tree-select-rows.js").TreeSelectRow<any>} row
   */
  function rowKey(row) {
    return row.whole ? null : row.node.id;
  }

  /** @param {number} index */
  function showRow(index) {
    if (index < 0 || !ref) return;
    if (shouldVirtualize) {
      menuWindow.scrollIntoView(index, "nearest");
      return;
    }
    const row = ref.querySelectorAll('[role="treeitem"]')[index];
    if (row instanceof HTMLElement) {
      scrollIntoViewWithin(row, ".bx--tree-select__column");
    }
  }

  $: if (highlightedIndex > -1) {
    const index = highlightedIndex;
    tick().then(() => showRow(index));
  }

  onMount(() => {
    showRow(initialIndex);
    return () => menuWindow.destroy();
  });
</script>

<div
  bind:this={ref}
  {id}
  role={id ? "group" : "presentation"}
  aria-labelledby={labelledBy}
  class:bx--tree-select__column={true}
  style:width="{width}px"
  on:scroll
  on:scroll={(event) => {
    scrollTop = event.currentTarget.scrollTop;
    menuWindow.noteScroll(scrollTop);
  }}
>
  {#if windowState.isVirtualized}
    <VirtualWindow
      totalHeight={windowState.totalHeight}
      offsetY={windowState.offsetY}
      {scrollTop}
      pinned={windowState.isPinned}
    >
      {#each itemsToRender as row (rowKey(row))}
        <slot {row} />
      {/each}
    </VirtualWindow>
  {:else}
    {#each itemsToRender as row (rowKey(row))}
      <slot {row} />
    {/each}
  {/if}
  <slot name="end" />
</div>
