<script>
  /** Specify the `href` attribute */
  export let href = "#main-content";

  /**
   * Specify the tabindex
   * @type {number | string | undefined}
   */
  export let tabindex = "0";

  /** Specify the link text. The default slot replaces it. */
  export let labelText = "Skip to main content";

  import { tabindexAttribute } from "../utils/tabindex.js";
  import { getNavStores } from "./nav-store.js";

  const { contained, contentId } = getNavStores();

  $: resolvedHref =
    contained && href === "#main-content" ? `#${contentId}` : href;
</script>

<a
  href={resolvedHref}
  tabindex={tabindexAttribute(tabindex)}
  class:bx--skip-to-content={true}
  {...$$restProps}
  on:click
>
  <slot>{labelText}</slot>
</a>
