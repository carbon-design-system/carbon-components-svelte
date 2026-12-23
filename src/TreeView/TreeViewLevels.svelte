<script>
  /**
   * One level of a tree at a time, for narrow screens.
   * @slot {{ node: any }}
   * @slot {{ node: any }} badgeChildren
   * @event {{ id: string | number | null }} level - Going to a level: a branch, or `null` for the top.
   * @restProps {div}
   */

  /**
   * Specify the branches from the top down to the one whose children show.
   * @type {ReadonlyArray<any>}
   */
  export let path = [];

  /**
   * Specify the nodes of the level.
   * @type {ReadonlyArray<any>}
   */
  export let nodes = [];

  /**
   * Specify the id of the active node.
   * @type {string | number | undefined}
   */
  export let activeId = undefined;

  /** Specify the name of the tree */
  export let labelText = "";

  /** Set to `true` to visually hide the name at the top level */
  export let hideLabel = false;

  /** Set to `true` when `badgeChildren` is filled */
  export let badgeSlot = false;

  /** Specify the label of the button that picks the branch whose children show */
  export let detailsText = "Details";

  /**
   * Specify the accessible name of the button that goes up one level.
   * @type {(name: string) => string}
   */
  export let backText = (name) => `Back to ${name}`;

  /** Specify the accessible name of the menu of levels */
  export let levelsText = "All levels above";

  /** Specify the text of a level with no nodes */
  export let emptyText = "";

  /**
   * Specify what a branch that loads adds after its nodes.
   * @type {ReadonlyArray<import("../utils/tree-branches.js").BranchRow>}
   */
  export let rows = [];

  /** Specify the number of nodes when they aren't all loaded */
  export let total = 0;

  /** @type {null | HTMLDivElement} */
  export let ref = null;

  /**
   * Picks a node, as a click on its row in the tree does.
   * @type {(node: any, event?: Event) => void}
   */
  export let pick;

  import { createEventDispatcher, getContext, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import ContainedList from "../ContainedList/ContainedList.svelte";
  import ContainedListItem from "../ContainedList/ContainedListItem.svelte";
  import OverflowMenu from "../OverflowMenu/OverflowMenu.svelte";
  import OverflowMenuItem from "../OverflowMenu/OverflowMenuItem.svelte";
  import SkeletonText from "../SkeletonText/SkeletonText.svelte";
  import BuiltinChevronLeft from "../icons/ChevronLeft.svelte";
  import BuiltinChevronRight from "../icons/ChevronRight.svelte";
  import BuiltinErrorFilled from "../icons/ErrorFilled.svelte";
  import { getScrollableAncestors } from "../utils/get-scrollable-ancestors.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import TreeViewNodeMenu from "./TreeViewNodeMenu.svelte";
  import TreeViewNodeStatus from "./TreeViewNodeStatus.svelte";
  import { treeRowIdSelector } from "./tree-row-id.js";

  const {
    ChevronLeft = BuiltinChevronLeft,
    ChevronRight = BuiltinChevronRight,
    ErrorFilled = BuiltinErrorFilled,
  } = getIconContext();

  const {
    activateBranchRow,
    branchText,
    hasMenu,
    matchesInsideText,
    search,
    statusCounts,
  } = getContext("carbon:TreeView");
  const dispatch = createEventDispatcher();
  const headingId = useId("tree-level");

  /** @type {null | HTMLElement} */
  let headingRef = null;
  /** @type {"" | "in" | "out"} */
  let side = "";
  let shownPath = path;
  /**
   * A press in this view asked for the next level. Safari doesn't focus a
   * button on a press, so where the focus is doesn't say it.
   */
  let pressed = false;

  /**
   * Where each level was scrolled to, to come back to it.
   * @type {Map<string | number | null, number>}
   */
  const places = new Map();

  /** @param {ReadonlyArray<any>} path */
  const levelIdOf = (path) => path[path.length - 1]?.id ?? null;

  /** @param {any} node */
  const isBranch = (node) => Array.isArray(node.nodes) || node.hasChildren;

  $: branch = path[path.length - 1];
  $: levelId = levelIdOf(path);
  // One row at most, but for the placeholders.
  $: row = rows[0];
  $: rowKind = row?.branchRow;
  $: loading = row
    ? nodes.length === 0 && (rowKind === "placeholder" || rowKind === "loading")
    : Boolean(branch?.hasChildren) && !Array.isArray(branch.nodes);
  $: hasBranches = nodes.some(isBranch);
  $: above = [{ id: null, text: labelText }, ...path.slice(0, -1)];
  // Before the new level renders, while the old one still has the focus.
  $: changePath(path);

  /** @param {ReadonlyArray<any>} next */
  function changePath(next) {
    if (levelIdOf(next) !== levelIdOf(shownPath)) leave(next);
    shownPath = next;
  }

  function getScroller() {
    if (!ref) return null;
    const [nearest] = getScrollableAncestors(ref);
    return nearest instanceof HTMLElement
      ? nearest
      : /** @type {HTMLElement | null} */ (document.scrollingElement);
  }

  /** @param {ReadonlyArray<any>} next */
  function leave(next) {
    if (!ref) return;
    const isAbove =
      next.length < shownPath.length &&
      next.every((node, index) => node.id === shownPath[index].id);
    const scroller = getScroller();
    if (scroller) places.set(levelIdOf(shownPath), scroller.scrollTop);
    const from = isAbove ? shownPath[next.length].id : null;
    const hadFocus = pressed || ref.contains(document.activeElement);
    side = isAbove ? "out" : "in";
    pressed = false;
    tick().then(() => arrive(from, hadFocus));
  }

  /**
   * @param {string | number | null} from The branch that it came up from
   * @param {boolean} takeFocus
   */
  function arrive(from, takeFocus) {
    const scroller = getScroller();
    if (!ref || !scroller) return;
    const place = from === null ? undefined : places.get(levelId);
    if (place !== undefined) scroller.scrollTop = place;
    if (takeFocus) {
      const target = from === null ? headingRef : findRow(from);
      target?.focus({ preventScroll: from === null || place !== undefined });
    }
    if (from !== null) return;
    const edge =
      scroller === document.scrollingElement
        ? 0
        : scroller.getBoundingClientRect().top;
    if (ref.getBoundingClientRect().top < edge) ref.scrollIntoView();
  }

  /**
   * @param {string | number} id
   * @returns {HTMLElement | null | undefined}
   */
  function findRow(id) {
    return ref?.querySelector(treeRowIdSelector(id));
  }

  /** @param {string | number} id */
  export function focusRow(id) {
    findRow(id)?.focus();
  }

  /** @param {string | number} id */
  export function scrollToRow(id) {
    findRow(id)?.scrollIntoView?.({ block: "nearest" });
  }

  /** @param {string | number | null} id */
  function goTo(id) {
    pressed = true;
    dispatch("level", { id });
  }
</script>

<div
  role="group"
  aria-label={labelText || undefined}
  {...$$restProps}
  bind:this={ref}
  class:bx--tree-levels={true}
  class:bx--tree-levels--menu={hasMenu}
  class:bx--tree-levels--branches={hasBranches}
>
  {#if branch}
    <div class:bx--tree-levels__back={true}>
      <Button
        kind="ghost"
        aria-label={backText(String(above[above.length - 1].text ?? ""))}
        on:click={() => goTo(above[above.length - 1].id)}
      >
        <ChevronLeft />
        <bdi>{above[above.length - 1].text}</bdi>
      </Button>
      {#if above.length > 1}
        <OverflowMenu size="xl" flipped iconDescription={levelsText}>
          {#each above as { id, text } (id)}
            <OverflowMenuItem {text} on:click={() => goTo(id)} />
          {/each}
        </OverflowMenu>
      {/if}
    </div>
  {/if}
  {#key levelId}
    <div
      class:bx--tree-levels__level={true}
      class:bx--tree-levels__level--in={side === "in"}
      class:bx--tree-levels__level--out={side === "out"}
    >
      {#if branch || !hideLabel}
        <div class:bx--tree-levels__header={true}>
          <div
            bind:this={headingRef}
            id={headingId}
            tabindex="-1"
            class:bx--tree-levels__heading={true}
          >
            <bdi>{branch ? branch.text : labelText}</bdi>
            {#if !loading}
              <span class:bx--tree-levels__count={true}
                >{Math.max(nodes.length, total)}</span
              >
            {/if}
          </div>
          {#if branch}
            <Button
              kind="ghost"
              disabled={branch.disabled}
              on:click={(event) => pick(branch, event)}
            >
              {detailsText}
            </Button>
            {#if hasMenu && !branch.disabled}
              <TreeViewNodeMenu node={branch} isTabStop isLevel />
            {/if}
          {/if}
        </div>
      {/if}
      <ContainedList
        aria-label={branch || !hideLabel ? undefined : labelText || undefined}
        aria-labelledby={branch || !hideLabel ? headingId : undefined}
      >
        {#each nodes as node (node.id)}
          <ContainedListItem
            interactive
            data-tree-row-id={node.id}
            icon={node.icon}
            disabled={node.disabled}
            selected={node.id === activeId}
            href={isBranch(node) ? undefined : node.href}
            target={isBranch(node) ? undefined : node.target}
            on:click={(event) =>
              isBranch(node) ? goTo(node.id) : pick(node, event)}
          >
            <span class:bx--tree-levels__row={true}>
              <span class:bx--tree-levels__text={true}>
                <bdi><slot {node}>{node.text}</slot></bdi>
              </span>
              {#if !badgeSlot && (node.status || $statusCounts.has(node.id))}
                <TreeViewNodeStatus {node} isCopy />
              {/if}
              {#if $search?.inside.has(node.id)}
                <span class:bx--visually-hidden={true}
                  >, {$matchesInsideText($search.inside.get(node.id))}</span
                >
                <span class:bx--tree-levels__badge={true} aria-hidden="true"
                  >{$search.inside.get(node.id)}</span
                >
              {:else if badgeSlot}
                <span class:bx--tree-levels__badge={true}
                  ><slot name="badgeChildren" {node} /></span
                >
              {:else if node.badge != null && node.badge !== ""}
                <span class:bx--visually-hidden={true}
                  >, {node.badgeDescription ?? node.badge}</span
                >
                <span class:bx--tree-levels__badge={true} aria-hidden="true"
                  >{node.badge}</span
                >
              {/if}
              {#if isBranch(node)}
                <ChevronRight />
              {:else if hasBranches}
                <span class:bx--tree-levels__gap={true}></span>
              {/if}
            </span>
            <svelte:fragment slot="action">
              {#if hasMenu && !node.disabled}
                <TreeViewNodeMenu {node} isTabStop isLevel />
              {/if}
            </svelte:fragment>
          </ContainedListItem>
        {/each}
        {#if row && !loading && rowKind !== "empty"}
          <ContainedListItem
            interactive
            data-tree-row-id={row.id}
            aria-busy={rowKind === "loading" ? "true" : undefined}
            on:click={() => activateBranchRow(row)}
          >
            <span class:bx--tree-levels__row={true}>
              {#if rowKind === "failed"}
                <span class:bx--tree-levels__fault={true}>
                  <ErrorFilled />
                  {$branchText("loadFailed", {})}
                </span>
                <span class:bx--tree-levels__action={true}
                  >{$branchText("tryAgain", {})}</span
                >
              {:else if rowKind === "more"}
                <span
                  class:bx--tree-levels__text={true}
                  class:bx--tree-levels__action={true}
                  >{$branchText("showMore", { count: row.count })}</span
                >
                <span class:bx--tree-levels__badge={true}
                  >{$branchText("itemsLeft", { count: row.left })}</span
                >
              {:else}
                {$branchText("loadingMore", { count: row.count })}
              {/if}
            </span>
          </ContainedListItem>
        {:else if nodes.length === 0}
          <ContainedListItem aria-busy={loading ? "true" : undefined}>
            {#if loading}<SkeletonText
                noMargin
                width="50%"
              />{:else}{emptyText}{/if}
          </ContainedListItem>
        {/if}
      </ContainedList>
    </div>
  {/key}
</div>
