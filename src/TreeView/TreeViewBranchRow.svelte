<script>
  /**
   * The row a branch loaded by `loadChildren` adds after its children: a
   * placeholder, "Show 50 more", "Load failed" or the empty text.
   */

  /** @type {import("../utils/tree-branches.js").BranchRow} */
  export let row;

  /** 1-based `aria-level` of this row within the tree. */
  export let level = 1;

  /**
   * Row height in a virtualized tree, whose rows are all siblings.
   * @type {number | undefined}
   */
  export let itemHeight = undefined;

  /** Whether this row owns tabindex=0 in a virtualized tree. */
  export let isTabAnchor = false;

  import { getContext } from "svelte";
  import LoadingSpinner from "../Loading/LoadingSpinner.svelte";
  import BuiltinErrorFilled from "../icons/ErrorFilled.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { idToken } from "../utils/id-token.js";

  const { ErrorFilled = BuiltinErrorFilled } = getIconContext();

  const {
    treeId,
    selectionMode,
    branchText,
    activateBranchRow,
    focusBranchRow,
    treeKey,
  } = getContext("carbon:TreeView");

  $: kind = row.branchRow;
  $: count = { count: row.count };
  $: text =
    kind === "more"
      ? $branchText("showMore", count)
      : kind === "failed"
        ? $branchText("loadFailed", {})
        : kind === "empty"
          ? (row.branch?.emptyText ?? $branchText("empty", {}))
          : row.count > 0
            ? $branchText("loadingMore", count)
            : $branchText("loading", {});
  $: detail =
    kind === "more"
      ? $branchText("itemsLeft", { count: row.left })
      : kind === "failed"
        ? $branchText("tryAgain", {})
        : "";
  // A nested row sits inside the padding of the rows around it.
  $: ownPad = itemHeight === undefined ? level : 0;
  // Where the names start: after a caret, and after a checkbox.
  $: inset = level + ($selectionMode === "checkbox" ? 3 : 1.5);
  $: domId = `${$treeId}-${idToken(row.id)}`;
</script>

{#if kind === "placeholder"}
  <li
    aria-hidden="true"
    class:bx--tree-node={true}
    class:bx--tree-node--placeholder={true}
    style:height={itemHeight === undefined ? undefined : `${itemHeight}px`}
    style:padding-inline-start={itemHeight === undefined ? undefined : "0"}
  >
    <div
      class:bx--tree-node__label={true}
      style:margin-inline-start="-{ownPad}rem"
      style:padding-inline-start="{inset}rem"
    >
      <span class:bx--tree-node__skeleton={true}></span>
    </div>
  </li>
{:else}
  <!-- svelte-ignore a11y-role-has-required-aria-props -->
  <li
    data-tree-row-id={row.id}
    id={domId}
    role="treeitem"
    tabindex={row.disabled ? undefined : isTabAnchor ? 0 : -1}
    aria-level={level}
    aria-label={detail ? `${text}, ${detail}` : undefined}
    aria-disabled={row.disabled || undefined}
    class:bx--tree-node={true}
    class:bx--tree-node--branch-row={true}
    class:bx--tree-node--empty={kind === "empty"}
    style:height={itemHeight === undefined ? undefined : `${itemHeight}px`}
    style:padding-inline-start={itemHeight === undefined ? undefined : "0"}
    on:click|stopPropagation={() => activateBranchRow(row)}
    on:focus={() => focusBranchRow(row)}
    on:keydown={(event) => {
      // Rows of a virtualized tree leave their keys to the tree.
      if (itemHeight !== undefined) return;
      const key = treeKey(event);
      if (key === "Enter" || key === " ") {
        event.preventDefault();
        event.stopPropagation();
        activateBranchRow(row);
      } else if (key === "ArrowLeft" || key === "ArrowRight") {
        event.preventDefault();
        event.stopPropagation();
        if (key === "ArrowLeft") {
          const parent = event.currentTarget.parentElement?.closest(
            ".bx--tree-parent-node",
          );
          if (parent instanceof HTMLElement) parent.focus();
        }
      }
    }}
  >
    <div
      class:bx--tree-node__label={true}
      style:margin-inline-start="-{ownPad}rem"
      style:padding-inline-start="{inset}rem"
    >
      {#if kind === "loading"}
        <LoadingSpinner small decorative />
      {/if}
      {#if kind === "failed"}
        <span class:bx--tree-node__fault={true}>
          <ErrorFilled class="bx--tree-node__fault-icon" />
          <span>{text}</span>
        </span>
        <span class:bx--tree-node__action={true}>{detail}</span>
      {:else}
        <span
          class:bx--tree-node__label__text={true}
          class:bx--tree-node__action={kind === "more"}>{text}</span
        >
        {#if detail}
          <span class:bx--tree-node__left={true}><span>{detail}</span></span>
        {/if}
      {/if}
    </div>
  </li>
{/if}
