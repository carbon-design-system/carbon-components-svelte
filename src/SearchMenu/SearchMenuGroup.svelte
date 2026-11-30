<script>
  /**
   * @slot {{}} action
   * @restProps {div} A consumer `aria-label` replaces the one from `label`.
   */

  /** Specify the group label shown as a category header */
  export let label = "";

  /**
   * Override whether items in this group are filtered by the search value.
   * For example, set to `false` for a recent searches group.
   * @type {boolean | undefined}
   */
  export let filter = undefined;

  /** Set to `true` to render a top divider, for example a footer actions group */
  export let divider = false;

  import { getContext, setContext } from "svelte";
  import { writable } from "svelte/store";

  const { hasPrimaryItems } = getContext("carbon:SearchMenu") ?? {};

  if (!hasPrimaryItems) {
    throw new Error("SearchMenuGroup must be used within a SearchMenu.");
  }

  /** @type {import("svelte/store").Writable<boolean | undefined>} */
  const sharedFilter = writable(filter);

  $: sharedFilter.set(filter);

  let childIds = new Set();

  $: hasChildren = childIds.size > 0;
  $: showHeader = hasChildren && (label || $$slots.action);
  $: showDivider = divider && hasChildren && $hasPrimaryItems;

  setContext("carbon:SearchMenuGroup", {
    divider,
    filter: sharedFilter,
    /** @param {string} id */
    registerItem(id) {
      childIds.add(id);
      childIds = childIds;
    },
    /** @param {string} id */
    unregisterItem(id) {
      childIds.delete(id);
      childIds = childIds;
    },
  });
</script>

<div
  role="group"
  aria-label={label || undefined}
  class:bx--search-menu-group={true}
  class:bx--search-menu-group--divider={showDivider}
  class:bx--search-menu-group--hidden={!hasChildren}
  {...$$restProps}
>
  {#if showHeader}
    <div class:bx--search-menu-group__header={true}>
      {#if label}
        <span class:bx--search-menu-group__label={true}>{label}</span>
      {/if}
      {#if $$slots.action}
        <span class:bx--search-menu-group__action={true}>
          <slot name="action" />
        </span>
      {/if}
    </div>
  {/if}
  <slot />
</div>
