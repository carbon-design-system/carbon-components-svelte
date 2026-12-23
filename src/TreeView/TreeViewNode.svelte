<script context="module">
  /**
   * Computes the depth of a tree leaf node relative to <ul role="tree" />.
   * Returns the depth of the node (0-based, where 0 is the root level).
   * @type {(node: HTMLElement | null) => number}
   * @example
   * ```svelte
   * import { computeTreeLeafDepth } from 'carbon-components-svelte/src/TreeView/TreeViewNode.svelte';
   * let nodeRef;
   * $: depth = computeTreeLeafDepth(nodeRef);
   *
   * <li bind:this={nodeRef}>Node at depth {depth}</li>
   * ```
   */
  export function computeTreeLeafDepth(node) {
    let depth = 0;

    if (node == null) return depth;

    // Count the node itself if it's an LI
    if (node instanceof HTMLElement && node.tagName === "LI") {
      depth++;
    }

    let parentNode = node.parentNode;

    while (
      parentNode != null &&
      parentNode instanceof HTMLElement &&
      parentNode.getAttribute("role") !== "tree"
    ) {
      if (parentNode.tagName === "LI") depth++;
      parentNode = parentNode.parentNode;
    }

    return depth;
  }

  /**
   * Finds the nearest parent tree node
   * @type {(node: Node | null | undefined) => null | HTMLElement}
   */
  export function findParentTreeNode(node) {
    if (node == null || !(node instanceof HTMLElement)) return null;
    if (node.classList.contains("bx--tree-parent-node")) return node;
    if (node.classList.contains("bx--tree")) return null;
    if (node.parentNode instanceof HTMLElement) {
      return findParentTreeNode(node.parentNode);
    }
    return null;
  }
</script>

<script>
  /**
   * @template {TreeNode<any>} [Node=TreeNode<any>]
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   */

  /**
   * @template [Id=(string|number)]
   * @typedef {import('./TreeView.svelte').TreeNode<Id>} TreeNode
   */

  /**
   * @slot {{ node: Node & { expanded: false; leaf: boolean; selected: boolean; checked: boolean; indeterminate: boolean; } }}
   */

  /** Set to `true` if the node has no children. */
  export let leaf = false;

  /** @type {Node["id"]} */
  export let id = "";

  /** Specify the node text. */
  export let text = "";

  /** Set to `true` to disable the node. */
  export let disabled = false;

  /** 1-based `aria-level` of this node within the tree. */
  export let level = 1;
  /** 1-based `aria-posinset` of this node among its siblings. */
  export let posinset = 1;
  /** `aria-setsize` — the number of siblings (including this node). */
  export let setsize = 1;

  /**
   * Specify the URL the TreeNode links to.
   * @type {string | undefined}
   */
  export let href = undefined;

  /**
   * Specify the link target.
   * @type {string | undefined}
   */
  export let target = undefined;

  /**
   * Specify the icon to render.
   * @type {Icon | undefined}
   */
  export let icon = /** @type {Icon | undefined} */ (undefined);

  /**
   * Specify a count or short value to show at the row's trailing edge.
   * @type {string | number | undefined}
   */
  export let badge = undefined;

  /**
   * Specify the text screen readers hear for the badge (e.g., "4 items").
   * Defaults to the badge value.
   * @type {string | undefined}
   */
  export let badgeDescription = undefined;

  /**
   * Specify the status to show at the row's trailing edge.
   * @type {"failed" | "caution-major" | "caution-minor" | "undefined" | "succeeded" | "normal" | "in-progress" | "incomplete" | "not-started" | "pending" | "unknown" | "informative" | undefined}
   */
  export let status = undefined;

  import { getContext } from "svelte";
  import Checkbox from "../Checkbox/Checkbox.svelte";
  import { resolveLinkRel } from "../utils/link-rel.js";
  import { toAriaChecked } from "../utils/tree-aria-checked.js";
  import TreeViewNodeInput from "./TreeViewNodeInput.svelte";
  import TreeViewNodeMenu from "./TreeViewNodeMenu.svelte";
  import TreeViewNodeStatus from "./TreeViewNodeStatus.svelte";

  /** @type {null | HTMLAnchorElement | HTMLLIElement} */
  let ref = null;
  /** @type {null | HTMLDivElement} */
  let refLabel = null;
  /** @type {Node["id"] | undefined} */
  let prevActiveId;

  const {
    treeId,
    activeNodeId,
    selectedIdSet,
    checkedIdSet,
    indeterminateIdSet,
    selectionMode,
    editable,
    editingNodeId,
    isNodeEditable,
    startEdit,
    clickNode,
    selectNode,
    focusNode,
    serverTabStopId,
    shownMatchId,
    treeKey,
    badgeSlot,
    hasMenu,
    openMenuId,
    statusCounts,
  } = getContext("carbon:TreeView");

  /**
   * The label's inset, in rem, at a depth (0 at the root).
   * @param {number} depth
   * @param {boolean} checkboxMode
   * @param {boolean} isLeaf
   * @param {any} nodeIcon
   */
  function offset(depth, checkboxMode, isLeaf, nodeIcon) {
    // Checkbox is the leading element; use one inset per depth. The
    // leaf/icon offsets below align text with a parent's caret and would
    // shift the checkboxes instead.
    if (checkboxMode) return depth + 1;
    return depth + (isLeaf && nodeIcon ? 2 : 2.5);
  }

  $: selected = $selectedIdSet.has(id);
  $: checked = $checkedIdSet.has(id);
  // Link rows navigate; they render no checkbox.
  $: isCheckboxMode = $selectionMode === "checkbox" && href === undefined;
  $: indeterminate = isCheckboxMode && $indeterminateIdSet.has(id);
  $: canEdit = $editable && isNodeEditable(node);
  $: isEditing = $editingNodeId === id;
  // Merge all props (including custom properties) with computed properties
  // Explicitly include disabled to ensure it's always present (has default value)
  // `level`/`posinset`/`setsize` are layout-only (drive `aria-*` attributes) and excluded from `node`.
  $: ({
    level: _level,
    posinset: _posinset,
    setsize: _setsize,
    ...restProps
  } = $$props);
  $: node = {
    ...restProps,
    disabled, // Ensure disabled is always included (has default value)
    expanded: false, // A node cannot be expanded.
    leaf,
    selected,
    checked,
    indeterminate,
  };
  $: {
    if (
      id === $activeNodeId &&
      prevActiveId !== $activeNodeId &&
      !$selectedIdSet.has(id)
    )
      selectNode(node);

    prevActiveId = $activeNodeId;
  }
  // From `level` until the label is in the DOM, so the server's markup is
  // indented; then from the DOM, for nodes placed by hand.
  $: depth = refLabel ? computeTreeLeafDepth(refLabel) - 1 : level - 1;
  $: inset = offset(depth, isCheckboxMode, leaf, icon);
  $: hasBadge = badge != null && badge !== "";
  // A node placed by hand with no `badgeChildren` keeps its `badge`.
  $: slottedBadge = badgeSlot && $$slots.badgeChildren;
  // Without the menu button, which is in the row as well.
  $: rowLabelledBy = hasMenu
    ? `${$treeId}-${id}__label ${$treeId}-${id}__status ${$treeId}-${id}__badge`
    : undefined;
</script>

{#if href}
  <li role="none">
    <!-- svelte-ignore  a11y-role-has-required-aria-props -->
    <a
      bind:this={ref}
      data-tree-row-id={id}
      role="treeitem"
      id="{$treeId}-{id}"
      href={disabled ? undefined : href}
      target={disabled ? undefined : target}
      rel={resolveLinkRel(target)}
      tabindex={disabled ? undefined : id === serverTabStopId ? 0 : -1}
      aria-current={id === $activeNodeId ? "page" : undefined}
      aria-disabled={disabled}
      aria-level={level}
      aria-posinset={posinset}
      aria-setsize={setsize}
      aria-labelledby={rowLabelledBy}
      class:bx--tree-node={true}
      class:bx--tree-node--menu-open={$openMenuId === id}
      class:bx--tree-leaf-node={true}
      class:bx--tree-node--active={id === $activeNodeId}
      class:bx--tree-node--selected={selected}
      class:bx--tree-node--current-match={id === $shownMatchId}
      class:bx--tree-node--disabled={disabled}
      class:bx--tree-node--with-icon={icon}
      on:click|stopPropagation={(event) => {
        if (disabled) return;
        clickNode(node, event);
      }}
      on:keydown={(event) => {
        if (
          event.key === "ArrowUp" ||
          event.key === "ArrowDown" ||
          event.key === "Home" ||
          event.key === "End"
        ) {
          event.preventDefault();
        }

        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          event.stopPropagation();
        }

        // Let the browser follow `href`: its synthesized click reaches
        // `on:click`, which calls `clickNode`.
        if (event.key === "Enter") event.stopPropagation();

        if (treeKey(event) === "ArrowLeft") {
          const parentNode = findParentTreeNode(
            event.currentTarget.parentNode?.parentNode,
          );
          if (parentNode) parentNode.focus();
        }

        if (event.key === " ") {
          event.preventDefault();
          if (disabled) return;
          clickNode(node, event);
        }
      }}
      on:focus={() => {
        focusNode(node);
      }}
    >
      <div
        bind:this={refLabel}
        class:bx--tree-node__label={true}
        style:margin-inline-start="-{inset}rem"
        style:padding-inline-start="{inset}rem"
      >
        <svelte:component this={icon} class="bx--tree-node__icon" />
        <span id="{$treeId}-{id}__label" class:bx--tree-node__label__text={true}
          ><slot {node}>{text}</slot></span
        >{#if !slottedBadge && (status || $statusCounts?.has(id))}<TreeViewNodeStatus
            {node}
          />{/if}{#if slottedBadge}<span
            class:bx--tree-node__badge={true}
            class:bx--tree-node__badge--slot={true}
            id="{$treeId}-{id}__badge"
            ><slot name="badgeChildren" {node} /></span
          >{:else if hasBadge}<span
            id="{$treeId}-{id}__badge"
            class:bx--visually-hidden={true}>, {badgeDescription ?? badge}</span
          ><span class:bx--tree-node__badge={true} aria-hidden="true"
            >{badge}</span
          >{/if}
        {#if hasMenu && !disabled}<TreeViewNodeMenu {node} />{/if}
      </div>
    </a>
  </li>
{:else}
  <li
    bind:this={ref}
    data-tree-row-id={id}
    role="treeitem"
    id="{$treeId}-{id}"
    tabindex={disabled ? undefined : id === serverTabStopId ? 0 : -1}
    aria-current={id === $activeNodeId || undefined}
    aria-selected={isCheckboxMode || disabled ? undefined : selected}
    aria-checked={isCheckboxMode
      ? toAriaChecked(checked, indeterminate)
      : undefined}
    aria-disabled={disabled}
    aria-level={level}
    aria-posinset={posinset}
    aria-setsize={setsize}
    aria-labelledby={rowLabelledBy}
    class:bx--tree-node={true}
    class:bx--tree-node--menu-open={$openMenuId === id}
    class:bx--tree-leaf-node={true}
    class:bx--tree-node--active={id === $activeNodeId}
    class:bx--tree-node--selected={isCheckboxMode ? checked : selected}
    class:bx--tree-node--current-match={id === $shownMatchId}
    class:bx--tree-node--disabled={disabled}
    class:bx--tree-node--with-icon={icon}
    on:click|stopPropagation={(event) => {
      if (disabled) return;
      // Stop the label from toggling the decorative input; `clickNode`
      // owns checked state.
      if (isCheckboxMode) event.preventDefault();
      clickNode(node, event);
    }}
    on:keydown={(event) => {
      if (
        event.key === "ArrowUp" ||
        event.key === "ArrowDown" ||
        event.key === "Home" ||
        event.key === "End"
      ) {
        event.preventDefault();
      }

      if (
        event.key === "ArrowLeft" ||
        event.key === "ArrowRight" ||
        event.key === "Enter"
      ) {
        event.preventDefault();
        event.stopPropagation();
      }

      if (treeKey(event) === "ArrowLeft") {
        const parentNode = findParentTreeNode(event.currentTarget.parentNode);
        if (parentNode) parentNode.focus();
      }

      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (disabled) return;
        clickNode(node, event);
      }
    }}
    on:focus={() => {
      focusNode(node);
    }}
  >
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
      bind:this={refLabel}
      class:bx--tree-node__label={true}
      style:margin-inline-start="-{inset}rem"
      style:padding-inline-start="{inset}rem"
      on:dblclick={() => {
        if (canEdit) startEdit(node);
      }}
    >
      {#if isCheckboxMode}
        <!-- Decorative input; empty label keeps row textContent stable for type-ahead. -->
        <Checkbox
          id="{$treeId}-{id}-checkbox"
          decorative
          hideLabel
          labelText=""
          {disabled}
          {indeterminate}
          {checked}
        />
      {/if}
      <svelte:component this={icon} class="bx--tree-node__icon" />
      {#if isEditing}
        <TreeViewNodeInput {text} />
      {:else}
        <span id="{$treeId}-{id}__label" class:bx--tree-node__label__text={true}
          ><slot {node}>{text}</slot></span
        >{#if !slottedBadge && (status || $statusCounts?.has(id))}<TreeViewNodeStatus
            {node}
          />{/if}{#if slottedBadge}<span
            class:bx--tree-node__badge={true}
            class:bx--tree-node__badge--slot={true}
            id="{$treeId}-{id}__badge"
            ><slot name="badgeChildren" {node} /></span
          >{:else if hasBadge}<span
            id="{$treeId}-{id}__badge"
            class:bx--visually-hidden={true}>, {badgeDescription ?? badge}</span
          ><span class:bx--tree-node__badge={true} aria-hidden="true"
            >{badge}</span
          >{/if}
      {/if}
      {#if hasMenu && !disabled && !isEditing}<TreeViewNodeMenu {node} />{/if}
    </div>
  </li>
{/if}
