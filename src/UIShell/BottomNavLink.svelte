<script>
  /**
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   * @restProps {a}
   * @slot {{}} icon - A custom icon, 20px wide and high.
   */

  /** Set to `true` to mark the link of the current page. */
  export let isSelected = false;

  /**
   * Specify the `href` attribute.
   * @type {string | undefined}
   */
  export let href = undefined;

  /** Specify the name of the page. Use one short word. */
  export let text = "";

  /**
   * Specify the icon to render.
   * @type {Icon | undefined}
   */
  export let icon = /** @type {Icon | undefined} */ (undefined);

  /**
   * Specify a number that asks somebody to do something, such as open
   * requests, and not a total. A number above 99 shows as "99+", and `0`
   * shows no badge.
   * @type {number | undefined}
   */
  export let badge = undefined;

  /**
   * Specify what screen readers read for the badge, such as
   * "2 open requests". Defaults to the number.
   * @type {string | undefined}
   */
  export let badgeDescription = undefined;

  /**
   * Obtain a reference to the HTML anchor element.
   * @bindable readonly
   * @type {null | HTMLAnchorElement}
   */
  export let ref = null;

  import BadgeIndicator from "../BadgeIndicator/BadgeIndicator.svelte";
  import { resolveLinkRel } from "../utils/link-rel.js";
</script>

<li class:bx--bottom-nav__item={true}>
  <a
    bind:this={ref}
    aria-current={isSelected ? "page" : undefined}
    {href}
    rel={resolveLinkRel($$restProps.target, $$restProps.rel)}
    class:bx--bottom-nav__link={true}
    class:bx--bottom-nav__link--current={isSelected}
    {...$$restProps}
    on:click
  >
    <span class:bx--bottom-nav__icon={true}>
      <slot name="icon"><svelte:component this={icon} size={20} /></slot>
      {#if badge}
        <BadgeIndicator aria-hidden="true" count={badge > 99 ? "99+" : badge} />
      {/if}
    </span>
    <span class:bx--bottom-nav__text={true}
      >{text}{#if badge}<span class:bx--visually-hidden={true}
          >, {badgeDescription ?? badge}</span
        >{/if}</span
    >
  </a>
</li>
