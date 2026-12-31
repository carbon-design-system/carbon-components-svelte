<script>
  /** Specify the number of switches */
  export let count = 3;

  /**
   * Specify the size of the content switcher it stands in for.
   * Inherits the parent `Form` or `InputGroup` size when unset. Also accepts
   * Carbon v11's `"md"` (the 40px default) and `"lg"` (`"xl"`).
   * @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  /** Set to `true` to stand in for icon-only switches */
  export let iconOnly = false;

  import { getContext } from "svelte";
  import { FORM_BUTTON_SIZE_CONTEXT_KEY } from "../constants/context-keys.js";
  import { normalizeFieldSize } from "../utils/size-aliases.js";

  /** @type {undefined | import("svelte/store").Readable<undefined | "xs" | "sm" | "md" | "xl">} */
  const formSize = getContext(FORM_BUTTON_SIZE_CONTEXT_KEY);
  $: effectiveSize = normalizeFieldSize(size ?? $formSize);
</script>

<div
  class:bx--content-switcher={true}
  class:bx--content-switcher--xs={effectiveSize === "xs"}
  class:bx--content-switcher--sm={effectiveSize === "sm"}
  class:bx--content-switcher--xl={effectiveSize === "xl"}
  class:bx--content-switcher--icon-only={iconOnly}
  class:bx--skeleton={true}
  {...$$restProps}
  on:click
  on:mouseover
  on:mouseenter
  on:mouseleave
>
  {#each Array.from({ length: count }, (_, i) => i) as item (item)}
    <span class:bx--content-switcher__skeleton-switch={true}></span>
  {/each}
</div>
