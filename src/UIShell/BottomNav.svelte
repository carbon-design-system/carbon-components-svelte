<script>
  /**
   * @restProps {nav}
   * @slot {{}} - Three or four `BottomNavLink` components.
   */

  /**
   * Set to `true` to open the side nav. The "More" button toggles it.
   * @bindable writable
   */
  export let isSideNavOpen = false;

  /** Specify the ARIA label for the nav. */
  export let ariaLabel = "Main pages";

  /** Specify the text of the button that opens the side nav. */
  export let moreText = "More";

  /**
   * Obtain a reference to the "More" button.
   * @bindable readonly
   * @type {null | HTMLButtonElement}
   */
  export let moreRef = null;

  import { onMount, tick } from "svelte";
  import BuiltinMenu from "../icons/MenuIcon.svelte";
  import { getIconContext } from "../utils/icon-context.js";
  import { getNavStores } from "./nav-store.js";

  const { bottomNavMoreRef, hamburgerMenuRef, shellFocusMode } = getNavStores();

  const { Menu = BuiltinMenu } = getIconContext();

  async function toggle() {
    isSideNavOpen = !isSideNavOpen;
    await tick();
    // The open side nav covers this button, so go on from the button in the
    // header that closes it. `HamburgerMenu` hands focus back.
    if (isSideNavOpen) $hamburgerMenuRef?.focus();
  }

  onMount(() => {
    const ref = moreRef;
    bottomNavMoreRef.set(ref);
    return () => {
      bottomNavMoreRef.update((current) => (current === ref ? null : current));
    };
  });
</script>

<nav
  aria-label={ariaLabel}
  class:bx--bottom-nav={true}
  class:bx--bottom-nav--focus-mode={$shellFocusMode}
  {...$$restProps}
>
  <ul class:bx--bottom-nav__items={true}>
    <slot />
    <li class:bx--bottom-nav__item={true}>
      <button
        bind:this={moreRef}
        type="button"
        aria-expanded={isSideNavOpen ? "true" : "false"}
        class:bx--bottom-nav__link={true}
        on:click={toggle}
      >
        <span class:bx--bottom-nav__icon={true}><Menu size={20} /></span>
        <span class:bx--bottom-nav__text={true}>{moreText}</span>
      </button>
    </li>
  </ul>
</nav>
