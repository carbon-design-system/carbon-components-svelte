<script>
  // Internal: what a search menu says when it has no options to list, shared
  // by SearchMenu and HeaderSearch. The parent forwards its slots.

  /** Set to `true` to render the loading skeleton. */
  export let showSkeleton = false;

  /** @type {string[]} */
  export let skeletonWidths = [];

  /** Set to `true` to say that results are loading. */
  export let loading = false;

  export let loadingText = "";

  /** Set to `true` to render the `noResults` slot. */
  export let showNoResults = false;

  /**
   * Whether the parent received a `loading` slot; forwarding makes
   * `$$slots.loading` always true here.
   */
  export let hasLoadingSlot = false;

  /** @type {string | undefined} */
  export let panelClass = undefined;

  /** @type {string | undefined} */
  export let maxHeight = undefined;

  /**
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let ref = null;

  import SkeletonText from "../SkeletonText/SkeletonText.svelte";
</script>

<!-- Outside the listbox, which holds only options, and in the page before
     its text, since a live region that comes with its text isn't read. -->
<!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
<div
  bind:this={ref}
  role="status"
  class={panelClass}
  style:max-height={maxHeight}
  on:mousedown
>
  {#if loading}
    <span class:bx--visually-hidden={true}>{loadingText}</span>
  {/if}
  {#if showSkeleton}
    {#if hasLoadingSlot}
      <slot name="loading" />
    {:else}
      <!-- eslint-disable-next-line svelte/no-index-key -- skeleton widths are placeholders -->
      {#each skeletonWidths as width, i (i)}
        <div
          class:bx--search-menu-item={true}
          class:bx--search-menu-item--skeleton={true}
        >
          <SkeletonText {width} />
        </div>
      {/each}
    {/if}
  {:else if showNoResults}
    <div class:bx--search-menu__no-results={true}>
      <slot name="noResults" />
    </div>
  {/if}
</div>
