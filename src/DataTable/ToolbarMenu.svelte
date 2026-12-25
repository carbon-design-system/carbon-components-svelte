<script>
  /** @extendProps {"../OverflowMenu/OverflowMenu.svelte"} OverflowMenuProps */

  import { getContext, onMount } from "svelte";
  import OverflowMenu from "../OverflowMenu/OverflowMenu.svelte";
  import BuiltinSettings from "../icons/Settings.svelte";
  import { getIconContext } from "../utils/icon-context.js";

  const { Settings = BuiltinSettings } = getIconContext();

  const ctx = getContext("carbon:Toolbar") ?? {};

  /** @type {null | HTMLUListElement} */
  let menuRef = null;
  let prevVisible = false;

  $: {
    const visible = menuRef != null;
    if (visible !== prevVisible) {
      prevVisible = visible;
      ctx.setOverflowVisible?.(visible);
    }
  }

  onMount(() => () => {
    if (prevVisible) ctx.setOverflowVisible?.(false);
  });
</script>

<OverflowMenu
  bind:menuRef
  icon={Settings}
  size="md"
  {...$$restProps}
  class={["bx--toolbar-action", "bx--overflow-menu", $$restProps.class]
    .filter(Boolean)
    .join(" ")}
  flipped
>
  <slot />
</OverflowMenu>
