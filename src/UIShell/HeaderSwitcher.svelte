<script>
  /**
   * @template {HeaderSwitcherItem<any>} [Item=HeaderSwitcherItem<any>]
   */

  /**
   * @template [Id=any]
   * @typedef {object} HeaderSwitcherItem
   * @property {Id} id
   * @property {string} text - The name.
   * @property {string} [description] - Second line below the name, such as the number and the role. `matchWords` finds it too.
   * @property {string} [group] - Group label. Items sharing a label render together under a header.
   * @property {string} [href] - Makes the item a link.
   */

  /**
   * @event open - Dispatched when the user opens the menu.
   * @type {object}
   * @property {"toggle"} trigger
   */

  /**
   * @event close - Dispatched when the user closes the menu, with how, not when you set `isOpen` to `false`.
   * @type {object}
   * @property {"outside-click" | "toggle" | "escape-key" | "select"} trigger
   */

  /**
   * @event select - Dispatched when the user picks another one of `items`, before `selectedId` changes. Cancel it to keep the current one and the menu open.
   * @type {object}
   * @property {Item["id"]} selectedId
   * @property {Item} selectedItem
   */

  /**
   * @event {null} retry - Dispatched by the button of `status="error"`.
   */

  /**
   * @slot {{}} - The content of the menu. With `items`, it is below the list, and doesn't scroll with it.
   * @slot {{}} avatar - Optional leading avatar. Renders nothing by default.
   */

  /**
   * Set to `true` to open the menu.
   * @bindable writable
   */
  export let isOpen = false;

  /**
   * Specify the workspace or account name shown next to the avatar.
   * With `items`, it is the `text` of the selected one by default.
   * @type {string | undefined}
   */
  export let text = undefined;

  /**
   * Specify the maximum width of `text` before it truncates with an ellipsis.
   * A number is treated as pixels; a string is used as a CSS length.
   * Set to `"none"` to let the trigger grow with the text.
   * @type {number | string}
   */
  export let maxWidth = "10rem";

  /**
   * Specify the accessible label for the trigger button.
   * Only used when `text` is not set.
   * @type {string}
   */
  export let iconDescription = "Switch account";

  /**
   * Obtain a reference to the trigger button HTML element.
   * @bindable readonly
   * @type {null | HTMLButtonElement}
   */
  export let ref = null;

  /**
   * Animate the menu. Set to `true` for Carbon's slide, to slide params
   * (for example, `{ duration: "slow01" }`) to customize it, or to `{ fn }`
   * to use another transition. By default, the menu does not animate.
   * When `undefined`, the nearest `Motion` sets it through the `panel` role.
   * @type {import("../motion/resolve-transition.js").TransitionProp<import("../motion/transitions.js").SlideParams>}
   */
  export let transition = undefined;

  /** Set to `true` to prevent the menu from closing when clicking outside */
  export let preventCloseOnClickOutside = false;

  /**
   * Specify the label above the name in a `SideNav`, such as `"Account"`.
   * It has no effect in a `Header`.
   */
  export let labelText = "";

  /**
   * Set to `true` to hide the switcher in a `Header` that is too narrow for
   * its `HeaderNav`. Put another one in the `SideNav`, which shows then.
   * It has no effect beside a rail.
   */
  export let hideWithNav = false;

  /**
   * Set an id for the trigger button. The menu id derives from it as
   * `{id}-menu`, so the server and the browser render the same id.
   * @type {string | undefined}
   */
  export let id = undefined;

  /**
   * Set the accounts or workspaces to list in the menu, in an order that
   * doesn't change. Without them, the menu shows only the default slot.
   * @type {ReadonlyArray<Item> | undefined}
   */
  export let items = undefined;

  /**
   * Specify the id of the current item.
   * @type {Item["id"] | undefined}
   * @bindable writable
   */
  export let selectedId = undefined;

  /**
   * Specify the ids of the items used last, newest first. Up to three show
   * above a list with a search field. The user's choice goes to the front.
   * Bind it to store it. Ids that aren't in `items` don't show.
   * @type {ReadonlyArray<Item["id"]>}
   * @bindable writable
   */
  export let recentIds = [];

  /**
   * Set the search that finds the items for the text typed in a field above
   * them, such as `matchWords`. There is no field by default.
   * @type {import("../utils/match-words.js").ItemSearch<Item> | undefined}
   */
  export let search = undefined;

  /** With `search`, the number of items from which the field shows */
  export let searchThreshold = 10;

  /**
   * Specify the state of `items`. While they load, placeholder rows show in
   * an empty list. An error has a button that dispatches `retry`. Items that
   * are there already stay.
   * @type {"loading" | "error" | undefined}
   */
  export let status = undefined;

  /** With `search`, the placeholder and the label of the field */
  export let searchLabelText = "Search";

  /** With `search`, the text of the button that clears the field */
  export let clearSearchText = "Clear search input";

  /** Specify the header above the items of `recentIds` */
  export let recentText = "Last used";

  /**
   * Build the header above the items that have no group, in a list with a
   * search field.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let allText = (count, locale) => `All ${count.toLocaleString(locale)}`;

  /**
   * Build the line above the items when `search` offers similar ones only.
   * @type {(value: string) => string}
   */
  export let similarText = (value) => `No match for "${value}". Similar:`;

  /**
   * Build the message shown when nothing matches.
   * @type {(value: string) => string}
   */
  export let noResultsText = (value) => `No results for "${value}"`;

  /**
   * Build the message for screen readers when typing changes how many items
   * match. `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let filterResultsText = (count, locale) =>
    `${count.toLocaleString(locale)} result${count === 1 ? "" : "s"} available`;

  /** Specify the message shown when `items` is empty */
  export let emptyText = "No items";

  /** Specify what a screen reader says while an empty list loads */
  export let loadingText = "Loading";

  /** Specify the message of `status="error"` */
  export let errorText = "The list didn't load.";

  /** Specify the text of the button that dispatches `retry` */
  export let retryText = "Try again";

  import { createEventDispatcher, getContext, setContext, tick } from "svelte";
  import { get, readable } from "svelte/store";
  import { PROFILE_MENU_CONTEXT_KEY } from "../constants/context-keys.js";
  import BuiltinChevronDown from "../icons/ChevronDown.svelte";
  import { getMotionDefault } from "../motion/context.js";
  import { resolveTransition } from "../motion/resolve-transition.js";
  import { slide } from "../motion/transitions.js";
  import { toCssLength } from "../utils/css-length.js";
  import { dismiss } from "../utils/dismiss.js";
  import { createDomNodeRegistry } from "../utils/dom-node-registry.js";
  import { returnFocusOnClose } from "../utils/focus.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { isOutsideClick } from "../utils/is-outside-click.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { fitEdgeMenu } from "../utils/menu-placement.js";
  import { overflowTitle } from "../utils/overflow-title.js";
  import { pickEdgeMenuItem } from "../utils/pick-edge-menu-item.js";
  import { verticalListFocus } from "../utils/vertical-list-focus.js";
  import HeaderSwitcherList from "./HeaderSwitcherList.svelte";
  import { EXPANSION_BREAKPOINT } from "./expansion-breakpoint.js";
  import { getNavStores } from "./nav-store.js";

  const localeContext = getLocaleContext();

  const { ChevronDown = BuiltinChevronDown } = getIconContext();

  const dispatch = createEventDispatcher();

  const fallbackId = useId("header-switcher");
  $: resultsText = (/** @type {number} */ count) =>
    filterResultsText(count, $localeContext.locale);
  $: ungroupedText = (/** @type {number} */ count) =>
    allText(count, $localeContext.locale);
  $: menuId = `${id ?? fallbackId}-menu`;

  const sideNav = getContext("carbon:SideNav");
  const inSideNav = sideNav !== undefined;
  const { contained, isSideNavRail, isSideNavShown } = getNavStores();
  const { expansionBreakpoint, winWidth } = sideNav ??
    getContext("carbon:Header") ?? {
      expansionBreakpoint: readable(EXPANSION_BREAKPOINT),
      winWidth: readable(undefined),
    };

  // Marker classes as in `HeaderNav`, for the widths CSS doesn't know.
  $: custom =
    (inSideNav || hideWithNav) &&
    ($expansionBreakpoint !== EXPANSION_BREAKPOINT || contained) &&
    $winWidth !== undefined;
  $: expanded = custom && $winWidth >= $expansionBreakpoint;

  $: if (inSideNav && !$isSideNavShown) isOpen = false;

  /** @type {null | HTMLSpanElement} */
  let rootRef = null;
  /** @type {null | HTMLDivElement} */
  let refMenu = null;
  /** @type {null | HeaderSwitcherList} */
  let list = null;
  let alignEnd = false;

  /** One of the recent items can be the current one, which doesn't show. */
  const RECENT_LIMIT = 4;

  $: label = text ?? items?.find((item) => item.id === selectedId)?.text;

  $: if (isOpen && !inSideNav) tick().then(alignMenu);

  // A menu that runs past the header lines up with the trigger's end instead.
  function alignMenu() {
    if (!(ref && refMenu)) return;
    const rtl = getComputedStyle(ref).direction === "rtl";
    const { left, right } = ref.getBoundingClientRect();
    const header = (
      ref.closest(".bx--header") ?? document.documentElement
    ).getBoundingClientRect();
    const { align } = fitEdgeMenu({
      before: left - header.left,
      after: right - header.left,
      size: refMenu.offsetWidth,
      max: header.width,
      align: rtl ? "end" : "start",
    });
    alignEnd = align === (rtl ? "start" : "end");
  }

  /** @param {Item} item */
  function pick(item) {
    if (item.id !== selectedId) {
      const detail = { selectedId: item.id, selectedItem: item };
      if (!dispatch("select", detail, { cancelable: true })) return false;
      recentIds = withRecent(item.id);
      selectedId = item.id;
    }
    close("select");
    return true;
  }

  /** @param {Item["id"]} id */
  function withRecent(id) {
    const known = new Set(items?.map((item) => item.id));
    const ids = new Set([id, selectedId, ...(recentIds ?? [])]);
    let count = 0;
    return [...ids].filter(
      (id) => id !== undefined && (!known.has(id) || ++count <= RECENT_LIMIT),
    );
  }

  function leave() {
    ref?.focus();
    close("escape-key");
  }

  const slidePreset = { fn: slide };

  const motionDefault = getMotionDefault("panel");

  $: ({
    fn: transitionFn,
    params: transitionParams,
    animated,
  } = resolveTransition(transition ?? $motionDefault, slidePreset));

  const menuItemRegistry = createDomNodeRegistry();
  /** @type {import("svelte/store").Writable<ReadonlyArray<HTMLElement>>} */
  const menuItems = menuItemRegistry.items;
  /** @type {(node: HTMLElement) => void} */
  const registerMenuItem = menuItemRegistry.register;
  /** @type {(node: HTMLElement) => void} */
  const unregisterMenuItem = menuItemRegistry.unregister;

  setContext(PROFILE_MENU_CONTEXT_KEY, {
    menuItems,
    registerMenuItem,
    unregisterMenuItem,
    select,
  });

  $: maxWidthStyle = toCssLength(maxWidth);

  /** @param {"outside-click" | "escape-key" | "select"} trigger */
  function close(trigger) {
    isOpen = false;
    dispatch("close", { trigger });
  }

  // Called by `ProfileMenuItem` once its click handlers have run.
  /** @type {() => void} */
  function select() {
    if (!isOpen) return;
    close("select");
  }

  /** @param {Event} event */
  function handleOutsideClick(event) {
    if (
      isOpen &&
      !preventCloseOnClickOutside &&
      isOutsideClick(event, [ref, refMenu])
    ) {
      close("outside-click");
    }
  }

  /** @param {Event} event */
  function handleKeydown(event) {
    if (isOpen && /** @type {KeyboardEvent} */ (event).key === "Escape") {
      // Escape that cancels an IME composition is not a close.
      if (isImeComposition(/** @type {KeyboardEvent} */ (event))) return;
      close("escape-key");
      ref?.focus();
    }
  }

  /**
   * The side nav closes with the next Escape. It leaves a handled one alone.
   * @param {KeyboardEvent} event
   */
  function handleRowEscape(event) {
    if (!inSideNav || !isOpen || event.key !== "Escape") return;
    if (isImeComposition(event)) return;
    event.preventDefault();
    close("escape-key");
  }

  /**
   * Before the side nav gets it. The search field in the list comes first.
   * @param {Event} event
   */
  function handleSideNavEscape(event) {
    if (rootRef?.contains(/** @type {Node | null} */ (event.target))) return;
    handleRowEscape(/** @type {KeyboardEvent} */ (event));
  }

  const dismissListeners = inSideNav
    ? [
        {
          type: "keydown",
          handler: handleSideNavEscape,
          options: { capture: true },
        },
      ]
    : [
        { type: "click", handler: handleOutsideClick },
        { type: "keydown", handler: handleKeydown },
      ];

  /** @param {KeyboardEvent} event */
  async function handleTriggerKeydown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) {
        isOpen = true;
        dispatch("open", { trigger: "toggle" });
      }
      await tick();
      if (list) {
        list.focus();
        return;
      }
      menuItemRegistry.flush();
      pickEdgeMenuItem(event.key, get(menuItems))?.focus();
    }
  }

  // Closing unmounts the panel, so focus inside it (e.g. on an item whose
  // handler set `isOpen` to false) would fall to <body>.
  const syncFocusReturn = returnFocusOnClose(
    () => ref,
    () => refMenu,
  );
  $: syncFocusReturn(isOpen);
</script>

{#if !(inSideNav && $isSideNavRail)}
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <span
    bind:this={rootRef}
    class:bx--header-switcher={true}
    class:bx--header-switcher--side-nav={inSideNav}
    class:bx--header-switcher--with-nav={!inSideNav && hideWithNav}
    class:bx--header-switcher--expanded={custom && expanded}
    class:bx--header-switcher--collapsed={custom && !expanded}
    on:keydown={handleRowEscape}
  >
    <button
      bind:this={ref}
      use:dismiss={{ enabled: isOpen, listeners: dismissListeners }}
      type="button"
      aria-expanded={isOpen ? "true" : "false"}
      aria-controls={isOpen ? menuId : undefined}
      aria-label={inSideNav && labelText
        ? `${labelText}, ${label ?? iconDescription}`
        : label
          ? undefined
          : iconDescription}
      {id}
      class:bx--header__action={!inSideNav}
      class:bx--header__action--active={!inSideNav && isOpen}
      class:bx--header__action--text={!inSideNav}
      class:bx--header-switcher__trigger={!inSideNav}
      class:bx--header-switcher__row={inSideNav}
      {...$$restProps}
      on:click
      on:click={async (event) => {
        const wasOpen = isOpen;
        isOpen = !isOpen;
        dispatch(isOpen ? "open" : "close", { trigger: "toggle" });
        if (!wasOpen && isOpen && items) {
          await tick();
          list?.focus();
        } else if (!wasOpen && isOpen && event.detail === 0) {
          await tick();
          menuItemRegistry.flush();
          get(menuItems)[0]?.focus();
        }
      }}
      on:keydown={handleTriggerKeydown}
    >
      {#if $$slots.avatar}
        <span class:bx--header-switcher__avatar={true}>
          <slot name="avatar" />
        </span>
      {/if}
      {#if inSideNav}
        <span class:bx--header-switcher__row-text={true}>
          {#if labelText}
            <span class:bx--header-switcher__row-label={true}>{labelText}</span>
          {/if}
          <span
            use:overflowTitle={{ lazy: true }}
            class:bx--header-switcher__row-name={true}
            ><bdi>{label ?? iconDescription}</bdi></span
          >
        </span>
      {:else if label}
        <span
          use:overflowTitle={{ lazy: true }}
          class:bx--header__action-text={true}
          class:bx--header-switcher__text={true}
          class:bx--header-switcher__text--flush={!$$slots.avatar}
          style:max-width={maxWidthStyle}>{label}</span
        >
      {/if}
      <span
        class:bx--header-switcher__chevron={true}
        class:bx--header-switcher__chevron--open={isOpen}
      >
        <ChevronDown size={16} />
      </span>
    </button>
    {#if isOpen && animated}
      <div
        bind:this={refMenu}
        use:verticalListFocus={{ selector: ".bx--profile-menu__item" }}
        id={menuId}
        role="group"
        aria-label={iconDescription}
        class:bx--profile-menu={!inSideNav}
        class:bx--header-switcher__menu={!inSideNav}
        class:bx--header-switcher__panel={inSideNav}
        class:bx--header-switcher__menu--items={!inSideNav && !!items}
        class:bx--header-switcher__menu--align-end={alignEnd}
        transition:transitionFn|local={transitionParams}
      >
        {#if items}
          <HeaderSwitcherList
            bind:this={list}
            id="{menuId}-list"
            labelText={iconDescription}
            {items}
            {selectedId}
            {recentIds}
            {search}
            {searchThreshold}
            {status}
            {searchLabelText}
            {clearSearchText}
            {recentText}
            allText={ungroupedText}
            {similarText}
            {noResultsText}
            filterResultsText={resultsText}
            {emptyText}
            {loadingText}
            {errorText}
            {retryText}
            footer={!!$$slots.default}
            {inSideNav}
            onPick={pick}
            onLeave={leave}
            onRetry={() => dispatch("retry")}
          >
            <slot />
          </HeaderSwitcherList>
        {:else}
          <slot />
        {/if}
      </div>
    {:else if isOpen}
      <div
        bind:this={refMenu}
        use:verticalListFocus={{ selector: ".bx--profile-menu__item" }}
        id={menuId}
        role="group"
        aria-label={iconDescription}
        class:bx--profile-menu={!inSideNav}
        class:bx--header-switcher__menu={!inSideNav}
        class:bx--header-switcher__panel={inSideNav}
        class:bx--header-switcher__menu--items={!inSideNav && !!items}
        class:bx--header-switcher__menu--align-end={alignEnd}
      >
        {#if items}
          <HeaderSwitcherList
            bind:this={list}
            id="{menuId}-list"
            labelText={iconDescription}
            {items}
            {selectedId}
            {recentIds}
            {search}
            {searchThreshold}
            {status}
            {searchLabelText}
            {clearSearchText}
            {recentText}
            allText={ungroupedText}
            {similarText}
            {noResultsText}
            filterResultsText={resultsText}
            {emptyText}
            {loadingText}
            {errorText}
            {retryText}
            footer={!!$$slots.default}
            {inSideNav}
            onPick={pick}
            onLeave={leave}
            onRetry={() => dispatch("retry")}
          >
            <slot />
          </HeaderSwitcherList>
        {:else}
          <slot />
        {/if}
      </div>
    {/if}
  </span>
{/if}
