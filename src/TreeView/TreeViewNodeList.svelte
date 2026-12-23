<script context="module">
  /**
   * First focusable tree item in a subtree `ul` — handles both bare
   * `li.bx--tree-node` rows and the link variant (`li[role="none"] > a`).
   * @param {Element} groupUl
   * @returns {HTMLElement | null}
   */
  function firstTreeItemInGroup(groupUl) {
    const row = groupUl.firstElementChild;
    if (!(row instanceof HTMLElement)) return null;
    // A branch that is empty or still loading has no row to go to.
    if (row.matches(".bx--tree-node--placeholder, .bx--tree-node--empty")) {
      return null;
    }
    if (row.classList.contains("bx--tree-node")) return row;
    const nested = row.querySelector(".bx--tree-node");
    return nested instanceof HTMLElement ? nested : null;
  }
</script>

<script>
  /**
   * @template {string | number} [Id=string | number]
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   */

  /**
   * @template Id
   * @typedef {{ id: Id; text: string; disabled?: boolean; expanded?: boolean; hasChildren?: boolean; }} TreeNode
   */

  /**
   * @slot {{ node: TreeNode<Id> & { expanded: boolean; leaf: boolean; selected: boolean; checked: boolean; indeterminate: boolean; } }}
   * @slot {{ node: TreeNode<Id> & { expanded: boolean; leaf: boolean; selected: boolean; checked: boolean; indeterminate: boolean; } }} childNodes
   */

  /** @type {ReadonlyArray<TreeNode<Id> & { nodes?: TreeNode<Id>[] }>} */
  export let nodes = [];

  /** Set to `true` for the top-level list rendered by `TreeView`. */
  export let root = false;

  /** @type {Id} */
  export let id = /** @type {Id} */ ("");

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

  /** Whether this node has children that have not been loaded yet. */
  export let hasChildren = false;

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

  import { getContext, tick } from "svelte";
  import Checkbox from "../Checkbox/Checkbox.svelte";
  import BuiltinCaretDown from "../icons/CaretDown.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { toAriaChecked } from "../utils/tree-aria-checked.js";
  import { ROOT_BRANCH } from "../utils/tree-branches.js";
  import { repeatsTotal } from "../utils/tree-check-rules.js";
  import TreeViewBranchRow from "./TreeViewBranchRow.svelte";
  import TreeViewCheckedCount from "./TreeViewCheckedCount.svelte";
  import TreeViewNode, {
    computeTreeLeafDepth,
    findParentTreeNode,
  } from "./TreeViewNode.svelte";
  import TreeViewNodeInput from "./TreeViewNodeInput.svelte";
  // `<svelte:fragment>` (used to forward the `childNodes` slot without adding
  // a DOM wrapper) can only target a `Component`, not `<svelte:self>` — so
  // this recurses via a self-import instead.
  import Self from "./TreeViewNodeList.svelte";
  import TreeViewNodeMenu from "./TreeViewNodeMenu.svelte";
  import TreeViewNodeStatus from "./TreeViewNodeStatus.svelte";

  const { CaretDown = BuiltinCaretDown } = getIconContext();

  /** @type {null | HTMLLIElement} */
  let ref = null;
  /** @type {null | HTMLDivElement} */
  let refLabel = null;
  /** @type {string | number | undefined} */
  let prevActiveId;

  const {
    treeId,
    activeNodeId,
    selectedIdSet,
    checkedIdSet,
    expandedIdSet,
    indeterminateIdSet,
    selectionMode,
    editable,
    editingNodeId,
    isNodeEditable,
    startEdit,
    clickNode,
    selectNode,
    expandNode,
    focusNode,
    toggleNode,
    search,
    shownMatchId,
    matchesInsideText,
    isInitialRender,
    serverTabStopId,
    treeKey,
    badgeSlot,
    hasMenu,
    openMenuId,
    checkTallies,
    branchViews,
    statusCounts,
  } = getContext("carbon:TreeView");

  let subtreeRendered = isInitialRender() && $expandedIdSet.has(id);

  /**
   * The label's inset, in rem, at a depth (0 at the root).
   * @param {number} depth
   * @param {boolean} checkboxMode
   * @param {boolean} isParent
   * @param {any} nodeIcon
   */
  function offset(depth, checkboxMode, isParent, nodeIcon) {
    // Checkbox is the leading element; use one inset per depth. The
    // leaf/icon offsets below align text with a parent's caret and would
    // shift the checkboxes instead.
    if (checkboxMode) return depth + 1;
    if (isParent) return depth + 1;
    if (nodeIcon) return depth + 2;
    return depth + 2.5;
  }

  // A node that loses its `nodes` passes `undefined`, not the default.
  $: children = nodes === undefined ? [] : nodes;
  $: parent = Array.isArray(children);
  $: branchView = $branchViews.get(root ? ROOT_BRANCH : id);
  $: childCount = Math.max(children.length, branchView?.total ?? 0);
  $: expanded = $expandedIdSet.has(id);
  const SYNC_REVEAL_LEVELS = 16;
  $: if (expanded && !subtreeRendered) {
    if (level % SYNC_REVEAL_LEVELS === 0) {
      tick().then(() => {
        if (expanded) subtreeRendered = true;
      });
    } else {
      subtreeRendered = true;
    }
  }
  $: selected = $selectedIdSet.has(id);
  $: checked = $checkedIdSet.has(id);
  $: isCheckboxMode = $selectionMode === "checkbox";
  $: indeterminate = isCheckboxMode && $indeterminateIdSet.has(id);
  $: canEdit = $editable && isNodeEditable(node);
  $: isEditing = $editingNodeId === id;
  $: matchesInside = expanded ? undefined : $search?.inside.get(id);
  // Merge all props (including custom properties) with computed properties
  // Explicitly reference text and disabled to avoid Svelte warning and ensure they're included
  // `level`/`posinset`/`setsize` are layout-only (drive `aria-*` attributes) and excluded from `node`.
  $: ({
    level: _level,
    posinset: _posinset,
    setsize: _setsize,
    ...restProps
  } = $$props);
  $: node = {
    ...restProps,
    text, // Ensure text is included and marked as used
    disabled, // Ensure disabled is always included (has default value)
    hasChildren, // Ensure hasChildren is always included (has default value)
    expanded,
    leaf: !parent,
    selected,
    checked,
    indeterminate,
  };
  $: {
    // The root list is a non-selectable wrapper; its default empty `id` would
    // otherwise match the default empty `activeId` and select a phantom node.
    if (
      !root &&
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
  $: inset = offset(depth, isCheckboxMode, parent, icon);
  $: hasBadge =
    badge != null &&
    badge !== "" &&
    !(
      indeterminate &&
      repeatsTotal($checkTallies?.get(id), { badge, badgeDescription })
    );
  // A node placed by hand with no `badgeChildren` keeps its `badge`.
  $: slottedBadge = badgeSlot && $$slots.badgeChildren;
  // Without the menu button, which is in the row as well.
  $: rowLabelledBy = hasMenu
    ? `${$treeId}-${id}__label ${$treeId}-${id}__count ${$treeId}-${id}__status ${$treeId}-${id}__badge`
    : undefined;
</script>

{#if root}
  {#each children as child, index (child.id)}
    {#if Array.isArray(child.nodes) || child.hasChildren}
      <Self
        {...child}
        level={1}
        posinset={index + 1}
        setsize={childCount}
        let:node
      >
        <slot {node} />
        <svelte:fragment slot="childNodes" let:node>
          <slot name="childNodes" {node} />
        </svelte:fragment>
        <svelte:fragment slot="badgeChildren" let:node>
          <slot name="badgeChildren" {node} />
        </svelte:fragment>
      </Self>
    {:else}
      <TreeViewNode
        leaf
        {...child}
        level={1}
        posinset={index + 1}
        setsize={childCount}
        let:node
      >
        <slot {node} />
        <svelte:fragment slot="badgeChildren" let:node>
          <slot name="badgeChildren" {node} />
        </svelte:fragment>
      </TreeViewNode>
    {/if}
  {/each}
  {#each branchView?.rows ?? [] as row (row.id)}
    <TreeViewBranchRow {row} level={1} />
  {/each}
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
    aria-labelledby={rowLabelledBy}
    class:bx--tree-node={true}
    class:bx--tree-node--menu-open={$openMenuId === id}
    class:bx--tree-parent-node={true}
    class:bx--tree-node--active={id === $activeNodeId}
    class:bx--tree-node--selected={isCheckboxMode ? checked : selected}
    class:bx--tree-node--current-match={id === $shownMatchId}
    class:bx--tree-node--disabled={disabled}
    class:bx--tree-node--with-icon={icon}
    aria-expanded={expanded}
    aria-busy={(expanded && branchView?.busy) || undefined}
    aria-owns="{$treeId}-{id}-subtree"
    aria-level={level}
    aria-posinset={posinset}
    aria-setsize={setsize}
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

      const key = treeKey(event);

      if (parent && key === "ArrowLeft") {
        if (expanded) {
          expandNode(node, false);
          toggleNode(node);
        } else {
          const parentNode = findParentTreeNode(
            event.currentTarget.parentElement,
          );
          if (parentNode instanceof HTMLElement) parentNode.focus();
        }
      }

      if (parent && key === "ArrowRight") {
        if (expanded) {
          const groupUl = event.currentTarget.lastElementChild;
          if (groupUl instanceof HTMLElement) {
            const next = firstTreeItemInGroup(groupUl);
            next?.focus();
          }
        } else {
          expandNode(node, true);
          toggleNode(node);
        }
      }

      // Space from a child row bubbles up through its parent rows.
      const row =
        event.target instanceof Element
          ? event.target.closest("[role='treeitem']")
          : null;
      if (row !== event.currentTarget) return;

      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        if (disabled) return;
        if (event.key === "Enter" && parent) {
          const nextExpanded = !expanded;
          expandNode(node, nextExpanded);
          toggleNode(node);
        }
        clickNode(node, event);
        event.currentTarget.focus();
      }
    }}
    on:focus={() => {
      focusNode(node);
    }}
  >
    <div
      class:bx--tree-node__label={true}
      bind:this={refLabel}
      style:margin-inline-start="-{inset}rem"
      style:padding-inline-start="{inset}rem"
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
      <span
        class:bx--tree-parent-node__toggle={true}
        {...{ disabled }}
        on:click={() => {
          if (disabled) return;
          const nextExpanded = !expanded;
          expandNode(node, nextExpanded);
          toggleNode(node);
        }}
      >
        <CaretDown
          class={[
            "bx--tree-parent-node__toggle-icon",
            expanded && "bx--tree-parent-node__toggle-icon--expanded",
          ]
            .filter(Boolean)
            .join(" ")}
        />
      </span>
      <span class:bx--tree-node__label__details={true}>
        <svelte:component this={icon} class="bx--tree-node__icon" />
        {#if isEditing}
          <TreeViewNodeInput {text} isBranch />
        {:else}
          <!-- svelte-ignore a11y-no-static-element-interactions -->
          <span
            id="{$treeId}-{id}__label"
            class:bx--tree-node__label__text={true}
            on:dblclick={() => {
              if (canEdit) startEdit(node);
            }}
          >
            <slot {node} />
          </span>
        {/if}
      </span>{#if indeterminate && !isEditing}<TreeViewCheckedCount
          {id}
        />{/if}{#if !isEditing && !slottedBadge && (status || $statusCounts?.has(id))}<TreeViewNodeStatus
          {node}
          open={expanded && parent}
        />{/if}{#if isEditing}{:else if matchesInside}<span
          id="{$treeId}-{id}__badge"
          class:bx--visually-hidden={true}
          >, {$matchesInsideText(matchesInside)}</span
        ><span class:bx--tree-node__badge={true} aria-hidden="true"
          >{matchesInside}</span
        >{:else if slottedBadge}<span
          class:bx--tree-node__badge={true}
          class:bx--tree-node__badge--slot={true}
          id="{$treeId}-{id}__badge"><slot name="badgeChildren" {node} /></span
        >{:else if hasBadge}<span
          id="{$treeId}-{id}__badge"
          class:bx--visually-hidden={true}>, {badgeDescription ?? badge}</span
        ><span class:bx--tree-node__badge={true} aria-hidden="true"
          >{badge}</span
        >{/if}
      {#if hasMenu && !disabled && !isEditing}<TreeViewNodeMenu {node} />{/if}
    </div>
    <ul
      id="{$treeId}-{id}-subtree"
      role="group"
      aria-labelledby="{$treeId}-{id}__label"
      class:bx--tree-node__children={true}
      class:bx--tree-node--hidden={!expanded}
    >
      {#if subtreeRendered}
        {#if hasChildren && children.length === 0 && !branchView}
          <slot name="childNodes" {node} />
        {:else}
          {#each children as child, index (child.id)}
            {#if Array.isArray(child.nodes) || child.hasChildren}
              <Self
                {...child}
                level={level + 1}
                posinset={index + 1}
                setsize={childCount}
                let:node
              >
                <slot {node} />
                <svelte:fragment slot="childNodes" let:node>
                  <slot name="childNodes" {node} />
                </svelte:fragment>
                <svelte:fragment slot="badgeChildren" let:node>
                  <slot name="badgeChildren" {node} />
                </svelte:fragment>
              </Self>
            {:else}
              <TreeViewNode
                leaf
                {...child}
                level={level + 1}
                posinset={index + 1}
                setsize={childCount}
                let:node
              >
                <slot {node}>{node.text}</slot>
                <svelte:fragment slot="badgeChildren" let:node>
                  <slot name="badgeChildren" {node} />
                </svelte:fragment>
              </TreeViewNode>
            {/if}
          {/each}
          {#each branchView?.rows ?? [] as row (row.id)}
            <TreeViewBranchRow {row} level={level + 1} />
          {/each}
        {/if}
      {/if}
    </ul>
  </li>
{/if}
