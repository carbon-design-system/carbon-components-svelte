<script>
  /**
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   */

  /**
   * A neighbor in `menu` was selected. Cancelable: with `preventDefault()`,
   * the browser doesn't follow its link.
   * @event {CustomEvent<{ selectedId: string; selectedItem: { id: string; text: string; href?: string; icon?: Icon } }>} select
   */

  /**
   * Spread `props` onto a custom element to inherit the link class
   * and `aria-current` attribute when `isCurrentPage` is set.
   * @example
   * ```svelte
   * <BreadcrumbItem let:props>
   *   <a {...props} href="/">Home</a>
   * </BreadcrumbItem>
   * ```
   * @restProps {li}
   * @slot {{props?: { "aria-current"?: boolean | "true" | "false" | "page" | "step" | "location" | "date" | "time"; class: "bx--link"; }}}
   */

  /**
   * Set the `href` to use an anchor link.
   * @type {string | undefined}
   */
  export let href = undefined;

  /** Set to `true` if the breadcrumb item represents the current page */
  export let isCurrentPage = false;

  /**
   * Specify the icon to render before the label.
   * @type {Icon | undefined}
   */
  export let icon = /** @type {Icon | undefined} */ (undefined);

  /**
   * Specify the neighbors of this item, such as the other files of a folder.
   * With `href`, an arrow after the link lists them. Without `href`, the
   * text is the button, for a bar of 24px. Nothing is shown for an empty
   * array.
   * @type {ReadonlyArray<{ id: string; text: string; href?: string; icon?: Icon }>}
   */
  export let menu = [];

  /**
   * Specify the `id` of the neighbor in `menu` that is this item, to mark it.
   * By default, it is the one with the same `href`.
   * @type {string | undefined}
   */
  export let selectedId = undefined;

  /**
   * Specify the accessible name of the arrow that opens `menu`.
   * @type {(text: string) => string}
   */
  export let menuText = (text) => `Beside ${text}`;

  import { getContext, onMount, setContext } from "svelte";
  import Link from "../Link/Link.svelte";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { noop } from "../utils/noop.js";
  import BreadcrumbMenu from "./BreadcrumbMenu.svelte";

  setContext("carbon:BreadcrumbItem", {});

  const {
    separator: separatorStore,
    overflow: overflowStore,
    overflowMenu: overflowMenuStore,
  } = getContext("carbon:Breadcrumb");

  /** @type {null | HTMLLIElement} */
  let ref = null;

  // With `overflow="menu"`, Breadcrumb hides the middle items that don't
  // fit and lists them in a menu after its first item.
  $: hidden = ref !== null && $overflowStore.hidden.has(ref);
  $: menuItems =
    ref !== null && $overflowStore.first === ref ? $overflowStore.items : [];

  $: hasMenu = menu.length > 0;
  $: currentId =
    selectedId ??
    (href ? menu.find((item) => item.href === href)?.id : undefined);
  let menuOpen = false;
  $: if (hidden) menuOpen = false;

  /** @type {null | HTMLAnchorElement} */
  let linkRef = null;
  // The arrow is named after the slotted text, which only the DOM has.
  let text = "";
  let stopObservingText = noop;

  /** @param {HTMLElement | null} node */
  function observeText(node) {
    stopObservingText();
    stopObservingText = noop;
    if (!node) return;
    const read = () => {
      text = (node.textContent ?? "").trim();
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(node, {
      characterData: true,
      childList: true,
      subtree: true,
    });
    stopObservingText = () => observer.disconnect();
  }
  $: observeText(hasMenu ? linkRef : null);
  onMount(() => () => stopObservingText());

  $: ({ "aria-current": ariaCurrent, ...liProps } = $$restProps);
  $: current = ariaCurrent ?? (isCurrentPage ? "page" : undefined);
  // With an `href`, naming and description belong on the link, not the `li`.
  // Without one there is no built-in focusable element, so they stay put,
  // unless the text is the button of a `menu`.
  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: linkItemProps,
  } = splitAriaNaming(liProps));
</script>

<li
  bind:this={ref}
  class:bx--breadcrumb-item={true}
  class:bx--breadcrumb-item--hidden={hidden}
  class:bx--breadcrumb-item--current={isCurrentPage || ariaCurrent === "page"}
  class:bx--breadcrumb-item--button={hasMenu && !href}
  {...href || hasMenu ? linkItemProps : liProps}
  on:click
  on:mouseover
  on:mouseenter
  on:mouseleave
>
  {#if href}
    <Link
      bind:ref={linkRef}
      {href}
      aria-current={current}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
    >
      {#if $$slots.icon || icon}
        <div class:bx--breadcrumb-item__icon={true}>
          <slot name="icon"><svelte:component this={icon} /></slot>
        </div>
      {/if}
      <span class:bx--breadcrumb-item__text={true}><slot /></span>
    </Link>
    {#if hasMenu}
      <BreadcrumbMenu
        items={menu}
        selectedId={currentId}
        current={isCurrentPage ? "page" : "true"}
        bind:open={menuOpen}
        class="bx--breadcrumb-item__menu"
        aria-label={menuText(text)}
        on:select
      />
    {/if}
  {:else if hasMenu}
    <BreadcrumbMenu
      items={menu}
      selectedId={currentId}
      current={isCurrentPage ? "page" : "true"}
      bind:open={menuOpen}
      class="bx--breadcrumb-item__menu bx--breadcrumb-item__menu--text"
      aria-current={current}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      on:select
    >
      {#if $$slots.icon || icon}
        <div class:bx--breadcrumb-item__icon={true}>
          <slot name="icon"><svelte:component this={icon} /></slot>
        </div>
      {/if}
      <span class:bx--breadcrumb-item__text={true}
        ><slot props={{ "aria-current": undefined, class: "bx--link" }} /></span
      >
    </BreadcrumbMenu>
  {:else}
    {#if $$slots.icon || icon}
      <div class:bx--breadcrumb-item__icon={true}>
        <slot name="icon"><svelte:component this={icon} /></slot>
      </div>
    {/if}
    <span class:bx--breadcrumb-item__text={true}
      ><slot
        props={{
          "aria-current": current,
          class: "bx--link",
        }}
      /></span
    >
  {/if}
  {#if typeof $separatorStore !== "string"}
    <span class:bx--breadcrumb-item__separator={true} aria-hidden="true">
      <svelte:component this={$separatorStore} />
    </span>
  {/if}
</li>
{#if menuItems.length > 0}
  <svelte:component
    this={$overflowMenuStore.component}
    items={menuItems}
    size={$overflowMenuStore.size}
    description={$overflowMenuStore.description}
  />
{/if}
