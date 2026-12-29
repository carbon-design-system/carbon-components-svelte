<script>
  /**
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   */

  /** Read before the props, which default to these icons. */
  const { Close = BuiltinClose, Menu = BuiltinMenu } = getIconContext();

  /**
   * Specify the ARIA label for the button.
   * @type {string | undefined}
   */
  export let ariaLabel = undefined;

  /** Set to `true` to toggle the open state */
  export let isOpen = false;

  /**
   * Specify the icon to render for the closed state.
   * @type {Icon}
   */
  export let iconMenu = /** @type {Icon} */ (Menu);

  /**
   * Specify the icon to render for the opened state.
   * @type {Icon}
   */
  export let iconClose = /** @type {Icon} */ (Close);

  /**
   * Obtain a reference to the HTML button element
   * @type {null | HTMLButtonElement}
   */
  export let ref = null;

  import { onMount } from "svelte";
  import BuiltinClose from "../icons/Close.svelte";
  import BuiltinMenu from "../icons/MenuIcon.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { getNavStores } from "./nav-store.js";

  const { bottomNavMoreRef, hamburgerMenuRef } = getNavStores();

  $: hamburgerMenuRef.set(ref);

  // On a phone with a `BottomNav`, closing the side nav hides this button.
  $: if (
    !isOpen &&
    ref &&
    ref === document.activeElement &&
    $bottomNavMoreRef?.getClientRects().length
  ) {
    $bottomNavMoreRef.focus();
  }

  onMount(() => {
    return () => {
      hamburgerMenuRef.update((current) => (current === ref ? null : current));
    };
  });
</script>

<button
  bind:this={ref}
  type="button"
  title={ariaLabel}
  aria-label={ariaLabel}
  aria-expanded={isOpen ? "true" : "false"}
  class:bx--header__action={true}
  class:bx--header__menu-trigger={true}
  class:bx--header__menu-toggle={true}
  class:bx--header__menu-toggle--in-bottom-nav={!isOpen &&
    $bottomNavMoreRef !== null}
  {...$$restProps}
  on:click
  on:click={() => (isOpen = !isOpen)}
>
  <svelte:component this={isOpen ? iconClose : iconMenu} size={20} />
</button>
