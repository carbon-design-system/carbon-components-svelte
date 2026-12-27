<script>
  /**
   * @restProps {div}
   * @slot {{}} - The pages: a `HeaderNav` with its `HeaderNavItem`s.
   * @slot {{}} parent - A `Link` to the list that the item came from.
   * @slot {{}} titleChildren - Rich title content. Overrides `title`.
   * @slot {{}} switcher - The panel under the title, for example a `SearchMenu` with the other items. It makes the title a button.
   * @slot {{}} status - One small `Tag`, or a menu to change it.
   * @slot {{}} scope - A `MenuButton` for a version or a period, and a short text before it, such as when the item was saved.
   * @slot {{}} actions - At most two actions: a `MenuButton` for the rest, and one `Button`.
   */

  /**
   * Specify the name of the item that is open. It is the heading of the
   * page.
   * @type {string | undefined}
   */
  export let title = undefined;

  /**
   * Specify one fact about the item, such as its supplier. It gives way
   * first when there is less room, and a phone doesn't show it.
   * @type {string | undefined}
   */
  export let detail = undefined;

  /**
   * Set to `true` for a row of 40px on the layer color, for the client or
   * the plant that holds what the page shows.
   */
  export let lower = false;

  /** Set to `true` to show a skeleton instead of the title */
  export let loading = false;

  /**
   * Set to `true` to open the panel in the "switcher" slot. It closes with
   * Escape, a press outside, and a press on a link or an option in it.
   * @bindable writable
   */
  export let switcherOpen = false;

  /**
   * Obtain a reference to the root element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { onMount, setContext, tick } from "svelte";
  import Heading from "../Heading/Heading.svelte";
  import SkeletonText from "../SkeletonText/SkeletonText.svelte";
  import BuiltinArrowLeft from "../icons/ArrowLeft.svelte";
  import BuiltinChevronDown from "../icons/ChevronDown.svelte";
  import { dismiss } from "../utils/dismiss.js";
  import {
    focusQuietly,
    initialFocus,
    returnFocus,
    returnFocusOnClose,
  } from "../utils/focus.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { isOutsideClick } from "../utils/is-outside-click.js";
  import { isModifiedClick } from "../utils/modified-click.js";
  import { overflowTitle } from "../utils/overflow-title.js";
  import { sticky } from "../utils/sticky.js";
  import { getNavStores } from "./nav-store.js";

  const { trackSubHeaderRendered } = getNavStores();

  const { ArrowLeft = BuiltinArrowLeft, ChevronDown = BuiltinChevronDown } =
    getIconContext();

  const triggerId = useId("sub-header-switcher");
  const panelId = `${triggerId}-panel`;

  /** @type {null | HTMLButtonElement} */
  let triggerRef = null;
  /** @type {null | HTMLDivElement} */
  let panelRef = null;
  /** @type {null | HTMLSpanElement} */
  let textRef = null;

  setContext("carbon:SubHeader", { fitsNav: true });

  onMount(() => trackSubHeaderRendered());

  $: hasSecondRow = $$slots.default || $$slots.scope;
  // The skeleton takes the place of the button, which can have the focus.
  let hadFocus = false;
  $: syncLoading(loading);
  $: if (switcherOpen) focusPanel();

  const syncFocusReturn = returnFocusOnClose(
    () => triggerRef,
    () => panelRef,
  );
  $: syncFocusReturn(switcherOpen);

  /** @param {boolean} isLoading */
  function syncLoading(isLoading) {
    if (isLoading) {
      if (!triggerRef) return;
      const { activeElement } = document;
      hadFocus =
        triggerRef === activeElement || !!panelRef?.contains(activeElement);
      switcherOpen = false;
    } else if (hadFocus) {
      hadFocus = false;
      tick().then(() => returnFocus(triggerRef));
    }
  }

  async function focusPanel() {
    await tick();
    const first = panelRef?.querySelector("a[href], button");
    const target = initialFocus({ container: panelRef, fallbacks: [first] });
    if (target) focusQuietly(target);
  }

  function closeAndReturnFocus() {
    const panel = panelRef;
    switcherOpen = false;
    tick().then(() => returnFocus(triggerRef, panel));
  }

  // Before the field in the panel sees it: a `SearchMenu` keeps Escape for
  // its own list.
  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (!switcherOpen || event.key !== "Escape" || isImeComposition(event))
      return;
    event.preventDefault();
    event.stopPropagation();
    closeAndReturnFocus();
  }

  /** @param {MouseEvent} event */
  function handlePanelClick(event) {
    if (isModifiedClick(event) || !(event.target instanceof Element)) return;
    if (
      event.target.closest(
        "a[href], [role='option']:not([aria-disabled='true'])",
      )
    ) {
      closeAndReturnFocus();
    }
  }

  /** @param {FocusEvent} event */
  function handleFocusout({ relatedTarget }) {
    if (
      switcherOpen &&
      relatedTarget instanceof Node &&
      relatedTarget !== triggerRef &&
      !panelRef?.contains(relatedTarget)
    ) {
      switcherOpen = false;
    }
  }
</script>

<div
  bind:this={ref}
  use:sticky={{ offset: "stack", style: $$restProps.style }}
  class:bx--sub-header={true}
  class:bx--sub-header--lower={lower}
  class:bx--sub-header--two-rows={hasSecondRow}
  {...$$restProps}
>
  <div class:bx--sub-header__identity={true}>
    {#if $$slots.parent}
      <span class:bx--sub-header__parent={true}>
        <slot name="parent" />
        <ArrowLeft class="bx--sub-header__parent-icon" />
      </span>
    {/if}
    {#if loading}
      <div class:bx--sub-header__name={true} aria-busy="true">
        <SkeletonText width="9rem" />
      </div>
    {:else if $$slots.switcher}
      <div
        class:bx--sub-header__switcher={true}
        use:dismiss={{
          enabled: switcherOpen,
          type: "click",
          handler: (event) => {
            if (isOutsideClick(event, [triggerRef, panelRef]))
              switcherOpen = false;
          },
        }}
        on:focusout={handleFocusout}
      >
        <Heading class="bx--sub-header__title">
          <button
            bind:this={triggerRef}
            type="button"
            id={triggerId}
            aria-expanded={switcherOpen}
            aria-controls={switcherOpen ? panelId : undefined}
            class:bx--sub-header__name={true}
            class:bx--sub-header__name--button={true}
            use:overflowTitle={{ measure: textRef, lazy: true }}
            on:click={() => (switcherOpen = !switcherOpen)}
            on:keydown={handleKeydown}
          >
            <span
              bind:this={textRef}
              dir="auto"
              class:bx--sub-header__text={true}
              ><slot name="titleChildren">{title}</slot></span
            >
            <ChevronDown class="bx--sub-header__chevron" />
          </button>
        </Heading>
        {#if switcherOpen}
          <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
          <div
            bind:this={panelRef}
            id={panelId}
            role="group"
            aria-labelledby={triggerId}
            class:bx--sub-header__panel={true}
            on:keydown|capture={handleKeydown}
            on:click={handlePanelClick}
          >
            <slot name="switcher" />
          </div>
        {/if}
      </div>
    {:else if title || $$slots.titleChildren}
      <Heading class="bx--sub-header__title">
        <span class:bx--sub-header__name={true}>
          <span dir="auto" class:bx--sub-header__text={true} use:overflowTitle
            ><slot name="titleChildren">{title}</slot></span
          >
        </span>
      </Heading>
    {/if}
    {#if detail && !loading}
      <span
        class:bx--sub-header__detail={true}
        use:overflowTitle={{ lazy: true }}>{detail}</span
      >
    {/if}
    {#if $$slots.status && !loading}
      <div class:bx--sub-header__status={true}><slot name="status" /></div>
    {/if}
  </div>
  <slot />
  {#if $$slots.scope}
    <div class:bx--sub-header__scope={true}><slot name="scope" /></div>
  {/if}
  {#if $$slots.actions}
    <div class:bx--sub-header__actions={true}><slot name="actions" /></div>
  {/if}
</div>
