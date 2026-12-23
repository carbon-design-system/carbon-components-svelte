<script>
  /**
   * Flat-row renderer used by `<TreeView virtualize>`. Consumes the same
   * `carbon:TreeView` context as TreeViewNode / TreeViewNodeList so all
   * selection / expansion / focus / checkbox callbacks behave identically.
   *
   * @typedef {object} Row
   * @property {{ id: string | number; text?: any; icon?: any; disabled?: boolean; href?: string; target?: string; badge?: string | number; badgeDescription?: string; status?: any; nodes?: any[] }} node
   * @property {number} depth
   * @property {string | number | null} parentId
   * @property {number} posInSet
   * @property {number} setSize
   * @property {boolean} hasChildren
   */

  /** @type {Row} */
  export let item;

  /** @type {number} */
  export let itemHeight;

  /** Whether this row owns tabindex=0 (one focusable row at a time). */
  export let isTabAnchor = false;

  import { getContext } from "svelte";
  import Checkbox from "../Checkbox/Checkbox.svelte";
  import BuiltinCaretDown from "../icons/CaretDown.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { resolveLinkRel } from "../utils/link-rel.js";
  import { toAriaChecked } from "../utils/tree-aria-checked.js";
  import { repeatsTotal } from "../utils/tree-check-rules.js";
  import TreeViewCheckedCount from "./TreeViewCheckedCount.svelte";
  import TreeViewNodeInput from "./TreeViewNodeInput.svelte";
  import TreeViewNodeMenu from "./TreeViewNodeMenu.svelte";
  import TreeViewNodeStatus from "./TreeViewNodeStatus.svelte";

  const { CaretDown = BuiltinCaretDown } = getIconContext();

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
    badgeSlot,
    hasMenu,
    openMenuId,
    checkTallies,
    branchViews,
    statusCounts,
  } = getContext("carbon:TreeView");

  /** @type {string | number | undefined} */
  let prevActiveId;

  $: ({ node, depth, posInSet, setSize, hasChildren } = item);
  $: id = node.id;
  $: disabled = node.disabled === true;
  $: href = node.href;
  $: target = node.target;
  $: expanded = hasChildren && $expandedIdSet.has(id);
  $: selected = $selectedIdSet.has(id);
  $: checked = $checkedIdSet.has(id);
  // Link rows navigate; they render no checkbox (same as TreeViewNode).
  $: isCheckboxMode = $selectionMode === "checkbox" && node.href === undefined;
  $: indeterminate = isCheckboxMode && $indeterminateIdSet.has(id);
  $: icon = node.icon;
  $: badge = node.badge;
  $: hasBadge =
    badge != null &&
    badge !== "" &&
    !(indeterminate && repeatsTotal($checkTallies?.get(id), node));
  // A node placed by hand with no `badgeChildren` keeps its `badge`.
  $: slottedBadge = badgeSlot && $$slots.badgeChildren;
  // Without the menu button, which is in the row as well.
  $: rowLabelledBy = hasMenu
    ? `${$treeId}-${id}__label ${$treeId}-${id}__count ${$treeId}-${id}__status ${$treeId}-${id}__badge`
    : undefined;
  $: isLinkLeaf = href !== undefined && !hasChildren;

  // Flattened-row indent that matches what the recursive TreeViewNodeList
  // produces visually. In the recursive tree, each ancestor `<li>` contributes
  // its `.bx--tree-node` `padding-inline-start: $spacing-05` (1rem) through
  // nesting. The leaf class adds `$spacing-08` (2.5rem) or `$spacing-07`
  // (2rem) with an icon. Checkbox mode uses one inset per depth so the
  // leading control lines up across parents and leaves.
  $: leafBase = icon ? 2 : 2.5;
  $: indentRem = isCheckboxMode || hasChildren ? depth + 1 : depth + leafBase;

  $: mergedNode = {
    ...node,
    expanded: hasChildren ? expanded : false,
    leaf: !hasChildren,
    selected,
    checked,
    indeterminate,
  };

  $: canEdit = $editable && isNodeEditable(mergedNode);
  $: isEditing = $editingNodeId === id;
  $: matchesInside = expanded ? undefined : $search?.inside.get(id);

  // Match TreeViewNode: externally-set activeId auto-selects the row.
  $: {
    if (
      id === $activeNodeId &&
      prevActiveId !== $activeNodeId &&
      !$selectedIdSet.has(id)
    )
      selectNode(mergedNode);

    prevActiveId = $activeNodeId;
  }
</script>

{#if isLinkLeaf}
  <li role="none" style:height="{itemHeight}px">
    <!-- svelte-ignore  a11y-role-has-required-aria-props -->
    <a
      data-tree-row-id={id}
      role="treeitem"
      id="{$treeId}-{id}"
      href={disabled ? undefined : href}
      target={disabled ? undefined : target}
      rel={resolveLinkRel(target)}
      style:padding-inline-start="{indentRem}rem"
      tabindex={disabled ? undefined : isTabAnchor ? 0 : -1}
      aria-level={depth + 1}
      aria-posinset={posInSet}
      aria-setsize={setSize}
      aria-current={id === $activeNodeId ? "page" : undefined}
      aria-disabled={disabled}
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
        clickNode(mergedNode, event);
      }}
      on:focus={() => focusNode(mergedNode)}
    >
      <div
        class:bx--tree-node__label={true}
        style:margin-inline-start="-{indentRem}rem"
        style:padding-inline-start="{indentRem}rem"
      >
        <svelte:component this={icon} class="bx--tree-node__icon" />
        <span id="{$treeId}-{id}__label" class:bx--tree-node__label__text={true}
          ><slot node={mergedNode}>{node.text}</slot></span
        >{#if !slottedBadge && (node.status || $statusCounts.has(id))}<TreeViewNodeStatus
            node={mergedNode}
          />{/if}{#if slottedBadge}<span
            class:bx--tree-node__badge={true}
            class:bx--tree-node__badge--slot={true}
            id="{$treeId}-{id}__badge"
            ><slot name="badgeChildren" node={mergedNode} /></span
          >{:else if hasBadge}<span
            id="{$treeId}-{id}__badge"
            class:bx--visually-hidden={true}
            >, {node.badgeDescription ?? badge}</span
          ><span class:bx--tree-node__badge={true} aria-hidden="true"
            >{badge}</span
          >{/if}
        {#if hasMenu && !disabled}<TreeViewNodeMenu
            node={mergedNode}
            isTabStop={isTabAnchor}
          />{/if}
      </div>
    </a>
  </li>
{:else}
  <!-- svelte-ignore a11y-click-events-have-key-events -->
  <li
    data-tree-row-id={id}
    role="treeitem"
    id="{$treeId}-{id}"
    style:height="{itemHeight}px"
    style:padding-inline-start="{indentRem}rem"
    tabindex={disabled ? undefined : isTabAnchor ? 0 : -1}
    aria-level={depth + 1}
    aria-posinset={posInSet}
    aria-setsize={setSize}
    aria-expanded={hasChildren ? expanded : undefined}
    aria-busy={(expanded && $branchViews.get(id)?.busy) || undefined}
    aria-current={id === $activeNodeId || undefined}
    aria-selected={isCheckboxMode || disabled ? undefined : selected}
    aria-checked={isCheckboxMode
      ? toAriaChecked(checked, indeterminate)
      : undefined}
    aria-disabled={disabled}
    aria-labelledby={rowLabelledBy}
    class:bx--tree-node={true}
    class:bx--tree-node--menu-open={$openMenuId === id}
    class:bx--tree-parent-node={hasChildren}
    class:bx--tree-leaf-node={!hasChildren}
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
      clickNode(mergedNode, event);
    }}
    on:focus={() => focusNode(mergedNode)}
  >
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
      class:bx--tree-node__label={true}
      style:margin-inline-start="-{indentRem}rem"
      style:padding-inline-start="{indentRem}rem"
      on:dblclick={() => {
        if (canEdit) startEdit(mergedNode);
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
      {#if hasChildren}
        <span
          class:bx--tree-parent-node__toggle={true}
          {...{ disabled }}
          on:click={() => {
            if (disabled) return;
            expandNode(mergedNode, !expanded);
            toggleNode(mergedNode);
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
            <TreeViewNodeInput text={node.text} isBranch />
          {:else}
            <span
              id="{$treeId}-{id}__label"
              class:bx--tree-node__label__text={true}
              ><slot node={mergedNode}>{node.text}</slot></span
            >
          {/if}
        </span>{:else}
        <svelte:component this={icon} class="bx--tree-node__icon" />
        {#if isEditing}
          <TreeViewNodeInput
            text={node.text}
            isBranch={Array.isArray(node.nodes)}
          />
        {:else}
          <span
            id="{$treeId}-{id}__label"
            class:bx--tree-node__label__text={true}
            ><slot node={mergedNode}>{node.text}</slot></span
          >{/if}{/if}{#if indeterminate && !isEditing}<TreeViewCheckedCount
          {id}
        />{/if}{#if !isEditing && !slottedBadge && (node.status || $statusCounts.has(id))}<TreeViewNodeStatus
          node={mergedNode}
          open={expanded}
        />{/if}{#if isEditing}{:else if matchesInside}<span
          id="{$treeId}-{id}__badge"
          class:bx--visually-hidden={true}
          >, {$matchesInsideText(matchesInside)}</span
        ><span class:bx--tree-node__badge={true} aria-hidden="true"
          >{matchesInside}</span
        >{:else if slottedBadge}<span
          class:bx--tree-node__badge={true}
          class:bx--tree-node__badge--slot={true}
          id="{$treeId}-{id}__badge"
          ><slot name="badgeChildren" node={mergedNode} /></span
        >{:else if hasBadge}<span
          id="{$treeId}-{id}__badge"
          class:bx--visually-hidden={true}
          >, {node.badgeDescription ?? badge}</span
        ><span class:bx--tree-node__badge={true} aria-hidden="true"
          >{badge}</span
        >{/if}
      {#if hasMenu && !disabled && !isEditing}<TreeViewNodeMenu
          node={mergedNode}
          isTabStop={isTabAnchor}
        />{/if}
    </div>
  </li>
{/if}
