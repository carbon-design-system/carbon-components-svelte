<script>
  // Internal: HeaderSearch's rich menu content, shared by its animated and
  // static menu elements. The parent forwards its slots.

  /** Id of the listbox. */
  export let id = "";

  /** Id of the element that names the listbox. */
  export let labelId = "";

  /** Whether there are options to choose from, so the listbox shows. */
  export let showList = false;

  /** Set to `true` to render the loading skeleton. */
  export let loading = false;

  export let loadingText = "";

  /** @type {string[]} */
  export let skeletonWidths = [];

  /** Set to `true` to render the `noResults` slot. */
  export let showNoResults = false;

  /**
   * Whether the parent received a `loading` slot; forwarding makes
   * `$$slots.loading` always true here.
   */
  export let hasLoadingSlot = false;

  /** Whether Escape closed the menu, so its status goes too. */
  export let dismissed = false;

  import SearchMenuStatus from "../SearchMenu/SearchMenuStatus.svelte";
</script>

<div
  {id}
  role="listbox"
  tabindex="-1"
  aria-labelledby={labelId}
  hidden={!showList}
>
  {#if !loading}
    <slot name="menu" />
  {/if}
</div>
<SearchMenuStatus
  loading={loading && !dismissed}
  {loadingText}
  showSkeleton={loading && !dismissed}
  {skeletonWidths}
  {hasLoadingSlot}
  showNoResults={showNoResults && !dismissed}
>
  <slot name="loading" slot="loading" />
  <slot name="noResults" slot="noResults" />
</SearchMenuStatus>
