<script>
  /**
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   */

  /**
   * @slot {{}} badge
   */

  /**
   * Set to `true` to toggle the expanded state.
   * @bindable writable
   */
  export let expanded = false;

  /** Set to `true` to mark the menu as containing the current page. */
  export let isActive = false;

  /** Set to `true` to use the large variant */
  export let large = false;

  /**
   * Specify the text.
   * @type {string | undefined}
   */
  export let text = undefined;

  /**
   * Specify the icon to render.
   * @type {Icon | undefined}
   */
  export let icon = /** @type {Icon | undefined} */ (undefined);

  /**
   * Specify the text screen readers hear for the badge, after the item's
   * text (e.g., "2 need attention"). Defaults to the badge's own text.
   * @type {string | undefined}
   */
  export let badgeDescription = undefined;

  /**
   * Obtain a reference to the HTML button element.
   * @bindable readonly
   * @type {null | HTMLButtonElement}
   */
  export let ref = null;

  /**
   * Animate the submenu's height as it expands and collapses. Set to `true`
   * for Carbon's collapse at `moderate01` (150 ms), or to options such as
   * `{ duration: "moderate02" }` to customize it. The submenu does not
   * animate by default. Under `prefers-reduced-motion: reduce` it jumps.
   * Unset, it uses `collapse` from the enclosing `Motion`.
   * @type {undefined | boolean | import("../motion/collapse.js").CollapseOptions}
   */
  export let transition = undefined;

  import { getContext, onMount, setContext } from "svelte";
  import { readable, writable } from "svelte/store";
  import AnchoredTooltip from "../Portal/AnchoredTooltip.svelte";
  import BuiltinChevronDown from "../icons/ChevronDown.svelte";
  import { collapse } from "../motion/collapse.js";
  import { getMotionDefault } from "../motion/context.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { overflowTitle } from "../utils/overflow-title.js";

  const { ChevronDown = BuiltinChevronDown } = getIconContext();

  const motionDefault = getMotionDefault("collapse");

  $: effectiveTransition = transition ?? $motionDefault;
  $: animated =
    effectiveTransition !== undefined && effectiveTransition !== false;
  $: collapseOptions = {
    duration: /** @type {const} */ ("moderate01"),
    ...(typeof effectiveTransition === "object" ? effectiveTransition : {}),
    open: shown,
  };

  const sideNav = getContext("carbon:SideNav");
  /** @type {import("svelte/store").Readable<boolean>} */
  const narrow = sideNav?.narrow ?? readable(false);
  /** @type {import("svelte/store").Readable<boolean>} */
  const railIconsOnly = sideNav?.iconsOnly ?? readable(false);
  /** @type {import("svelte/store").Readable<boolean>} */
  const overPage = sideNav?.overPage ?? readable(false);

  // A narrow rail has no room for the links. `expanded` keeps its value, so
  // the menu is open again once the rail widens.
  $: shown = expanded && !$narrow;

  const parentMenu = getContext("carbon:SideNavMenu");
  // Only a top-level item keeps its icon in a rail.
  $: iconOnly = $railIconsOnly && !parentMenu;
  /** @type {number} */
  const depth = (parentMenu?.depth ?? 0) + 1;
  const parentIconDepth = parentMenu?.iconDepth ?? readable(0);

  /** Menus with an icon from the outermost one through this one. */
  const iconDepth = writable(0);

  /** Descendant links and menus that contain the current page. */
  let currentKeys = new Set();

  /**
   * @param {object} key
   * @param {boolean} selected
   */
  function setCurrent(key, selected) {
    if (selected === currentKeys.has(key)) return;
    if (selected) currentKeys.add(key);
    else currentKeys.delete(key);
    currentKeys = currentKeys;
  }

  setContext("carbon:SideNavMenu", { depth, iconDepth, setCurrent });

  $: iconDepth.set($parentIconDepth + (icon || $$slots.icon ? 1 : 0));

  $: current = currentKeys.size > 0;

  const key = {};
  const filter = getContext("carbon:SideNavFilter");

  $: parentMenu?.setCurrent(key, isActive || current);

  /** @type {null | HTMLUListElement} */
  let menuRef = null;
  /** @type {null | HTMLSpanElement} */
  let textRef = null;

  onMount(() => {
    if (menuRef?.querySelector('[aria-current="page"]')) expanded = true;

    const unregister = ref
      ? filter?.registerMenu(ref, () => {
          expanded = true;
        })
      : undefined;
    return () => {
      parentMenu?.setCurrent(key, false);
      unregister?.();
    };
  });
</script>

<!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
<li
  class:bx--side-nav__item={true}
  class:bx--side-nav__item--icon={icon || $$slots.icon}
  class:bx--side-nav__item--large={large}
  class:bx--side-nav__item--active={(isActive || current) && !shown}
  on:keydown={(event) => {
    if (!shown || event.key !== "Escape") return;
    // A rail open over the page closes with one Escape.
    if ($overPage) return;
    if (isImeComposition(event)) return;
    // The innermost open menu takes the key, so one Escape closes one
    // level and leaves the side nav open.
    event.stopPropagation();
    expanded = false;
    // The collapsed list is inert, which would drop focus held inside it.
    ref?.focus();
  }}
>
  <button
    type="button"
    bind:this={ref}
    aria-expanded={shown ? "true" : "false"}
    class:bx--side-nav__submenu={true}
    use:overflowTitle={{
      measure: textRef,
      lazy: true,
      title: iconOnly ? "" : $$restProps.title,
    }}
    {...$$restProps}
    on:click
    on:click={() => {
      expanded = !shown;
      if (iconOnly) sideNav.openRail();
    }}
  >
    {#if $$slots.icon || icon}
      <span class:bx--side-nav__icon={true}>
        <slot name="icon"><svelte:component this={icon} /></slot>
      </span>
    {/if}
    <span bind:this={textRef} class:bx--side-nav__submenu-title={true}
      >{text}</span
    >{#if badgeDescription}<span class:bx--visually-hidden={true}
        >, {badgeDescription}</span
      >{/if}
    {#if $$slots.badge}
      <div
        aria-hidden={badgeDescription ? "true" : undefined}
        class:bx--side-nav__submenu-badge={true}
      >
        <slot name="badge" />
      </div>
    {/if}
    <span
      class:bx--side-nav__icon={true}
      class:bx--side-nav__icon--small={true}
      class:bx--side-nav__submenu-chevron={true}
    >
      <ChevronDown />
    </span>
  </button>
  {#if iconOnly}
    <AnchoredTooltip anchor={ref} text={text ?? ""} direction="right" />
  {/if}
  {#if animated}
    <!-- The action owns the inline max-height, so the stylesheet's
         collapsed state does not cut the exit short. -->
    <ul
      bind:this={menuRef}
      inert={shown ? undefined : true}
      class:bx--side-nav__menu={true}
      style:--ccs-side-nav-menu-depth={depth > 1 ? depth : undefined}
      style:--ccs-side-nav-menu-icon-depth={depth > 1 ? $iconDepth : undefined}
      use:collapse={collapseOptions}
    >
      <slot />
    </ul>
  {:else}
    <ul
      bind:this={menuRef}
      inert={shown ? undefined : true}
      class:bx--side-nav__menu={true}
      style:max-height={shown ? "none" : undefined}
      style:--ccs-side-nav-menu-depth={depth > 1 ? depth : undefined}
      style:--ccs-side-nav-menu-icon-depth={depth > 1 ? $iconDepth : undefined}
    >
      <slot />
    </ul>
  {/if}
</li>
