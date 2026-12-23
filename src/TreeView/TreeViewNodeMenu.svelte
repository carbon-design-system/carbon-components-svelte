<script>
  /**
   * The button at the end of a row that opens the tree's menu.
   */

  /** @type {any} */
  export let node;

  /** Set to `true` on the row that is the tree's tab stop. */
  export let isTabStop = false;

  /** Set to `true` where `levelsBelow` shows one level. */
  export let isLevel = false;

  import { getContext } from "svelte";
  import BuiltinOverflowMenuVertical from "../icons/OverflowMenuVertical.svelte";
  import { getIconContext } from "../utils/icon-context.js";

  const { OverflowMenuVertical = BuiltinOverflowMenuVertical } =
    getIconContext();

  const { openMenuId, menuText, openRowMenu } = getContext("carbon:TreeView");
</script>

<button
  type="button"
  class:bx--tree-node__menu={!isLevel}
  class:bx--tree-levels__menu={isLevel}
  tabindex={isTabStop ? 0 : -1}
  aria-label={$menuText(node)}
  aria-haspopup="menu"
  aria-expanded={$openMenuId === node.id}
  on:click|stopPropagation|preventDefault={(event) =>
    openRowMenu(node.id, event.currentTarget)}
  on:dblclick|stopPropagation
  on:keydown={(event) => {
    // The row would take them as its own.
    if (event.key === "Enter" || event.key === " ") event.stopPropagation();
  }}
>
  <OverflowMenuVertical />
</button>
