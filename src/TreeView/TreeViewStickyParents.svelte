<script>
  /**
   * Copies of the parents of the first row, at the top of a scrolled tree.
   * They are for the pointer: hidden from screen readers and out of the tab
   * order, as the rows themselves stay in the tree.
   */

  /** @type {ReadonlyArray<{ node: any; depth: number; parentId: string | number | null }>} */
  export let rows = [];

  /** Specify the text for the parents above `rows`; `""` when there are none */
  export let hiddenText = "";

  /**
   * The parent above `rows`.
   * @type {{ id: string | number } | undefined}
   */
  export let hiddenParent = undefined;

  /** @type {number} */
  export let itemHeight;

  /**
   * Goes to the row of a parent.
   * @type {(node: any) => void}
   */
  export let show;

  import { getContext } from "svelte";
  import Checkbox from "../Checkbox/Checkbox.svelte";
  import BuiltinCaretDown from "../icons/CaretDown.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { repeatsTotal } from "../utils/tree-check-rules.js";
  import TreeViewCheckedCount from "./TreeViewCheckedCount.svelte";
  import TreeViewNodeStatus from "./TreeViewNodeStatus.svelte";

  const { CaretDown = BuiltinCaretDown } = getIconContext();

  const {
    activeNodeId,
    selectedIdSet,
    checkedIdSet,
    indeterminateIdSet,
    checkTallies,
    selectionMode,
    clickNode,
    expandNode,
    toggleNode,
    badgeSlot,
    shownMatchId,
  } = getContext("carbon:TreeView");
</script>

<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
<li class:bx--tree-sticky={true} aria-hidden="true">
  <div class:bx--tree-sticky__rows={true}>
    {#if hiddenText}
      <div
        class:bx--tree-sticky__more={true}
        style:height="{itemHeight}px"
        on:click|stopPropagation={() => show(hiddenParent)}
      >
        {hiddenText}
      </div>
    {/if}
    {#each rows as { node, depth } (node.id)}
      {@const disabled = node.disabled === true}
      {@const checked = $checkedIdSet.has(node.id)}
      {@const selected = $selectedIdSet.has(node.id)}
      {@const isCheckboxMode =
        $selectionMode === "checkbox" && node.href === undefined}
      {@const indeterminate =
        isCheckboxMode && $indeterminateIdSet.has(node.id)}
      {@const row = {
        ...node,
        expanded: true,
        leaf: false,
        selected,
        checked,
        indeterminate,
      }}
      <div
        class:bx--tree-node={true}
        class:bx--tree-parent-node={true}
        class:bx--tree-node--active={node.id === $activeNodeId}
        class:bx--tree-node--selected={isCheckboxMode ? checked : selected}
        class:bx--tree-node--current-match={node.id === $shownMatchId}
        class:bx--tree-node--disabled={disabled}
        class:bx--tree-node--with-icon={node.icon}
        style:height="{itemHeight}px"
        style:padding-inline-start="{depth + 1}rem"
        on:click|stopPropagation={(event) => {
          const onCheckbox =
            event.target instanceof Element &&
            event.target.closest(".bx--checkbox-wrapper");
          if (!onCheckbox) return show(node);
          event.preventDefault();
          if (!disabled) clickNode(node, event);
        }}
      >
        <div
          class:bx--tree-node__label={true}
          style:margin-inline-start="-{depth + 1}rem"
          style:padding-inline-start="{depth + 1}rem"
        >
          {#if isCheckboxMode}
            <Checkbox
              decorative
              hideLabel
              labelText=""
              {disabled}
              {checked}
              {indeterminate}
            />
          {/if}
          <span
            class:bx--tree-parent-node__toggle={true}
            on:click|stopPropagation={() => {
              show(node);
              if (disabled) return;
              expandNode(node, false);
              toggleNode(node);
            }}
          >
            <CaretDown
              class="bx--tree-parent-node__toggle-icon bx--tree-parent-node__toggle-icon--expanded"
            />
          </span>
          <span class:bx--tree-node__label__details={true}>
            <svelte:component this={node.icon} class="bx--tree-node__icon" />
            <span class:bx--tree-node__label__text={true}
              ><slot node={row}>{node.text}</slot></span
            >
          </span>{#if indeterminate}<TreeViewCheckedCount
              id={node.id}
              isCopy
            />{/if}{#if node.status && !(badgeSlot && $$slots.badgeChildren)}<TreeViewNodeStatus
              {node}
              open
              isCopy
            />{/if}{#if badgeSlot && $$slots.badgeChildren}<span
              class:bx--tree-node__badge={true}
              class:bx--tree-node__badge--slot={true}
              ><slot name="badgeChildren" node={row} /></span
            >{:else if node.badge != null && node.badge !== "" && !(indeterminate && repeatsTotal($checkTallies?.get(node.id), node))}<span
              class:bx--tree-node__badge={true}>{node.badge}</span
            >{/if}
        </div>
      </div>
    {/each}
  </div>
</li>
