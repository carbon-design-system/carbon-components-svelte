<script>
  /**
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   */

  /**
   * @slot {{}} badge
   */

  /** Set to `true` to select the current link */
  export let isSelected = false;

  /** Set to `true` to use the large variant */
  export let large = false;

  /**
   * Specify the `href` attribute.
   * @type {string | undefined}
   */
  export let href = undefined;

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
   * Obtain a reference to the HTML anchor element.
   * @bindable readonly
   * @type {null | HTMLAnchorElement}
   */
  export let ref = null;

  import { getContext, onMount } from "svelte";
  import { readable } from "svelte/store";
  import AnchoredTooltip from "../Portal/AnchoredTooltip.svelte";
  import { resolveLinkRel } from "../utils/link-rel.js";
  import { overflowTitle } from "../utils/overflow-title.js";

  /** @type {null | HTMLSpanElement} */
  let textRef = null;

  const menu = getContext("carbon:SideNavMenu");
  const key = {};

  /** @type {import("svelte/store").Readable<boolean>} */
  const railIconsOnly =
    getContext("carbon:SideNav")?.iconsOnly ?? readable(false);
  // Only a top-level item keeps its icon in a rail.
  $: iconOnly = $railIconsOnly && !menu;
  // The text can come from the slot.
  $: name = text ?? textRef?.textContent?.trim() ?? "";

  $: menu?.setCurrent(key, isSelected);

  onMount(() => () => menu?.setCurrent(key, false));
</script>

<li class:bx--side-nav__item={true} class:bx--side-nav__item--large={large}>
  <a
    bind:this={ref}
    aria-current={isSelected ? "page" : undefined}
    {href}
    rel={resolveLinkRel($$restProps.target, $$restProps.rel)}
    class:bx--side-nav__link={true}
    class:bx--side-nav__link--current={isSelected}
    use:overflowTitle={{
      measure: textRef,
      lazy: true,
      title: iconOnly ? "" : $$restProps.title,
    }}
    {...$$restProps}
    on:click
  >
    {#if $$slots.icon || icon}
      <div
        class:bx--side-nav__icon={true}
        class:bx--side-nav__icon--small={true}
      >
        <slot name="icon"><svelte:component this={icon} /></slot>
      </div>
    {/if}
    <span bind:this={textRef} class:bx--side-nav__link-text={true}
      ><slot>{text}</slot></span
    >{#if badgeDescription}<span class:bx--visually-hidden={true}
        >, {badgeDescription}</span
      >{/if}
    {#if $$slots.badge}
      <div
        aria-hidden={badgeDescription ? "true" : undefined}
        class:bx--side-nav__link-badge={true}
      >
        <slot name="badge" />
      </div>
    {/if}
  </a>
  {#if iconOnly}
    <AnchoredTooltip anchor={ref} text={name} direction="right" />
  {/if}
</li>
