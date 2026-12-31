<script>
  /**
   * @template {HeaderSearchResult} [Result=HeaderSearchResult]
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   */

  /**
   * @event close
   * @type {object}
   * @property {"escape-key" | "outside-click" | "select" | "blur"} trigger
   */

  /**
   * @typedef {object} HeaderSearchResult
   * @property {string | number} [id] - Unique result identifier; used as the each-block key when provided
   * @property {string} href
   * @property {string} text
   * @property {string} [description]
   * @event {MouseEvent} click:button - Dispatched when the search button is clicked. Cancelable: call `preventDefault()` to keep the search bar closed, for example to open a command palette instead.
   * @event {null} active
   * @event {null} inactive
   * @event {null} clear
   * @event {{ value: string; selectedResultIndex: number; selectedResult: Result } | { value: string; item: { text?: string; value?: string; href?: string }; event: Event }} select - A result from `results` was chosen (`selectedResult`), or an item in the `menu` slot (`item`).
   * @event {{ value: string }} submit
   * @event {string} search
   * @event {KeyboardEvent} shortcut - Dispatched when `shortcut` is pressed, before the search opens. Call `preventDefault()` to keep it closed.
   * @event {CustomEvent<null>} introstart
   * @event {CustomEvent<null>} introend
   * @event {CustomEvent<null>} outrostart
   * @event {CustomEvent<null>} outroend
   * @slot {{ result: Result; index: number; selected: boolean; }}
   * @slot {{}} menu
   * @slot {{}} noResults
   * @slot {{}} loading
   */

  /** Read before the props, which default to these icons. */
  const { Close = BuiltinClose, Search: IconSearch = BuiltinIconSearch } =
    getIconContext();

  /**
   * Specify the search input value.
   * @bindable writable
   */
  export let value = "";

  /**
   * Set to `true` to activate and focus the search bar.
   * @bindable writable
   */
  export let active = false;

  /**
   * Obtain a reference to the input HTML element.
   * @type {null | HTMLInputElement}
   * @bindable readonly
   */
  export let ref = null;

  /**
   * Render a list of search results.
   * @type {ReadonlyArray<Result>}
   */
  export let results = [];

  /**
   * Specify the selected result index.
   * @bindable readonly
   */
  export let selectedResultIndex = 0;

  /**
   * Specify the icon to render for the search trigger.
   * @type {Icon}
   */
  export let icon = /** @type {Icon} */ (IconSearch);

  /** Specify the `placeholder` attribute of the search input. */
  export let placeholder = "Search...";

  /** Specify the text for the assistive label associated with the search input. */
  export let labelText = "Search";

  /** Specify the label for the clear button. */
  export let closeButtonLabelText = "Clear search input";

  /**
   * Specify a keyboard shortcut that opens the search and focuses it, such
   * as `"mod+k"` or `"/"`, or several, such as `["mod+k", "/"]`. `mod` is
   * Command on Apple platforms and Ctrl elsewhere. The closed search button
   * shows the first shortcut beside its icon and gets `aria-keyshortcuts`
   * for all of them.
   * @type {string | ReadonlyArray<string>}
   */
  export let shortcut = "";

  /**
   * Set to `true` to filter `menu`-slot items by the search value using fuzzy
   * matching. Requires the `menu` slot; ignored when using the `results` prop.
   */
  export let shouldFilter = true;

  /**
   * Override how the search value is matched against each `menu`-slot item's
   * `text`. Receives the item `text` and the current search value, and returns
   * whether the item `matched` along with the `indices` of characters to
   * highlight. Defaults to fuzzy matching. Requires the `menu` slot.
   * @type {(text: string, query: string) => { matched: boolean; indices?: number[] }}
   */
  export let match = fuzzyMatch;

  /**
   * Set to `true` to render a skeleton menu while results are loading.
   * Override the placeholder rows with the `loading` slot. Requires the
   * `menu` slot.
   */
  export let loading = false;

  /**
   * Specify the text a screen reader reads while `loading`. Requires the
   * `menu` slot.
   */
  export let loadingText = "Loading results";

  /** Number of skeleton rows while `loading`. Requires the `menu` slot. */
  export let skeletonCount = 4;

  /**
   * Row density for the `menu` slot. Result text stays flush with the header
   * input; smaller sizes shorten rows to fit more results.
   * @type {"sm" | "lg" | "xl"}
   */
  export let size = "sm";

  /** Set to `true` to select the input's text when it receives focus */
  export let selectTextOnFocus = false;

  /**
   * Milliseconds to wait after the last input before dispatching `search`.
   * 0 (default) does not dispatch `search`. `value` stays immediate; only
   * `search` waits. Selecting a result or submitting cancels a pending
   * `search` instead of also firing it. Clearing is always instant.
   */
  export let debounce = 0;

  /**
   * Animate the results menu as it opens and closes. Set to `true` for
   * Carbon's slide (`fast02`), to slide params (e.g.,
   * `{ duration: "moderate01" }`) to customize it, or to `{ fn }` to use
   * another transition. The menu does not animate by default. Unset, it
   * uses `menu` from the enclosing `Motion`.
   * @type {import("../motion/resolve-transition.js").TransitionProp<import("../motion/transitions.js").SlideParams>}
   */
  export let transition = undefined;

  /**
   * Set an id for the top-level element.
   * The input, label, menu, and result ids derive from it as `{id}-input`,
   * `{id}-label`, `{id}-menu`, and `{id}-menuitem-{result id or index}`.
   * Previously a passed `id` was discarded; it now sets the top-level element
   * id and the input id becomes `{id}-input`.
   */
  export let id = useId("header-search");

  import { createEventDispatcher, onMount, setContext, tick } from "svelte";
  import { get, writable } from "svelte/store";
  import Kbd from "../Kbd/Kbd.svelte";
  import ShortcutBinding from "../Kbd/ShortcutBinding.svelte";
  import BuiltinClose from "../icons/Close.svelte";
  import BuiltinIconSearch from "../icons/IconSearch.svelte";
  import { getMotionDefault } from "../motion/context.js";
  import { resolveTransition } from "../motion/resolve-transition.js";
  import { slide } from "../motion/transitions.js";
  import { debounce as debounceFn } from "../utils/debounce.js";
  import { dismiss } from "../utils/dismiss.js";
  import { returnFocus } from "../utils/focus.js";
  import { fuzzyMatch } from "../utils/fuzzy-match.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { isOutsideClick } from "../utils/is-outside-click.js";
  import {
    applePlatform,
    ariaKeyShortcuts,
  } from "../utils/keyboard-shortcut.js";
  import { moveIndex } from "../utils/move-index.js";
  import { createOptionListNavigator } from "../utils/option-list-navigator.js";
  import { preserveFocusSelection } from "../utils/preserve-focus-selection.js";
  import { scrollIntoViewWithin } from "../utils/scroll-into-view-within.js";
  import HeaderSearchResults from "./HeaderSearchResults.svelte";
  import HeaderSearchRichMenuContent from "./HeaderSearchRichMenuContent.svelte";
  import { joinHeaderOverflow } from "./header-overflow.js";

  const dispatch = createEventDispatcher();

  const slidePreset = {
    fn: slide,
    params: /** @type {const} */ ({ duration: "fast02" }),
  };

  const motionDefault = getMotionDefault("menu");

  $: ({
    fn: transitionFn,
    params: transitionParams,
    animated,
  } = resolveTransition(transition ?? $motionDefault, slidePreset));

  $: inputId = `${id}-input`;
  $: labelId = `${id}-label`;
  $: menuId = `${id}-menu`;
  // Whether there is a list or a menu to choose from, for the attributes
  // that name it.
  $: menuRendered = richMenu ? richListVisible : active && results.length > 0;

  /** @type {null | HTMLDivElement} */
  let refSearch = null;
  /** @type {null | HTMLElement} */
  let menuRef = null;
  /** @type {null | HTMLButtonElement} */
  let searchButtonRef = null;

  const overflow = joinHeaderOverflow();
  const { collapsed, hintless } = overflow;

  $: overflow.update({
    node: refSearch,
    label: labelText,
    icon,
    rem: active ? 15 : 3,
    hint: Boolean(hintShortcut) && !active,
    pinned: active,
    priority: 1,
    activate: () => searchButtonRef?.click(),
  });

  // Pressing the shortcut opens the search and focuses it, as a click on
  // the search button does.
  /** @param {KeyboardEvent} event */
  function runShortcut(event) {
    if (!dispatch("shortcut", event, { cancelable: true })) return;
    active = true;
    ref?.focus();
  }

  // The closed search shows its shortcut beside the icon, the first of
  // several.
  $: hintShortcut =
    typeof shortcut === "string" ? shortcut : (shortcut?.find(Boolean) ?? "");
  $: hasShortcutHint = Boolean(hintShortcut) && !active && !$hintless;

  /** @type {boolean | undefined} */
  let prevActive;
  // Escape closes the menu but leaves the search bar open.
  let menuDismissed = false;

  // `menu` slot shares SearchMenu context with SearchMenuItem/SearchMenuGroup.
  $: richMenu = Boolean($$slots.menu);

  /** @type {import("../utils/debounce.js").Debounced<(...args: unknown[]) => void> | null} */
  let dispatchSearch = null;

  $: {
    dispatchSearch?.cancel();
    dispatchSearch =
      debounce > 0
        ? debounceFn(
            /** @param {unknown} searchValue */
            (searchValue) => dispatch("search", searchValue),
            debounce,
          )
        : null;
  }

  onMount(() => {
    return () => dispatchSearch?.cancel();
  });

  const query = writable("");
  const sharedShouldFilter = writable(shouldFilter);
  const sharedMatch = writable(match);
  const highlightedId = writable(/** @type {string | null} */ (null));
  const hasPrimaryItems = writable(false);

  let itemIds = new Set();
  let filterableIds = new Set();
  let primaryItemIds = new Set();

  $: query.set(String(value ?? ""));
  $: sharedShouldFilter.set(shouldFilter);
  $: sharedMatch.set(match);
  $: hasPrimaryItems.set(primaryItemIds.size > 0);

  const SKELETON_WIDTHS = ["75%", "90%", "65%", "80%"];
  $: skeletonWidths = Array.from(
    { length: Math.max(0, skeletonCount) },
    (_, i) => SKELETON_WIDTHS[i % SKELETON_WIDTHS.length],
  );

  $: itemCount = itemIds.size;
  $: hasQuery = String(value ?? "").length > 0;
  $: showNoResults =
    richMenu &&
    !loading &&
    hasQuery &&
    filterableIds.size === 0 &&
    itemCount === 0 &&
    $$slots.noResults;
  $: richMenuOpen = richMenu && active && !menuDismissed;
  $: richListVisible = richMenuOpen && !loading && itemCount > 0;
  $: richMenuVisible =
    richListVisible || (richMenuOpen && Boolean(loading || showNoResults));

  createIdScope(id);

  setContext("carbon:SearchMenu", {
    query,
    shouldFilter: sharedShouldFilter,
    match: sharedMatch,
    highlightedId,
    /** @param {string | null} next */
    setActiveId(next) {
      setPointerActive(next);
    },
    /** @param {{ value: string; item: { text?: string; value?: string; href?: string }; event: Event }} detail */
    selectItem(detail) {
      value = detail.value ?? value;
      dispatch("select", detail);
      reset();
      dispatch("close", { trigger: "select" });
      focusSearchButton();
    },
    hasPrimaryItems,
    /**
     * @param {string} itemId
     * @param {boolean} filterable
     * @param {boolean} [inDividerGroup]
     */
    registerItem(itemId, filterable, inDividerGroup = false) {
      itemIds.add(itemId);
      if (filterable) filterableIds.add(itemId);
      else filterableIds.delete(itemId);
      if (inDividerGroup) primaryItemIds.delete(itemId);
      else primaryItemIds.add(itemId);
      itemIds = itemIds;
      filterableIds = filterableIds;
      primaryItemIds = primaryItemIds;
    },
    /** @param {string} itemId */
    unregisterItem(itemId) {
      itemIds.delete(itemId);
      filterableIds.delete(itemId);
      primaryItemIds.delete(itemId);
      itemIds = itemIds;
      filterableIds = filterableIds;
      primaryItemIds = primaryItemIds;
    },
  });

  const {
    moveActive,
    setActiveEdge,
    setPointerActive,
    getKeyboardActiveOption,
  } = createOptionListNavigator({
    getMenuRef: () => menuRef,
    highlightedId,
    includeHidden: true,
  });

  /** Keyboard navigation for the `menu` slot (`role="option"`). */
  /** @param {KeyboardEvent} event */
  function handleRichKeydown(event) {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        menuDismissed = false;
        if (richMenuVisible) moveActive(1);
        break;
      case "ArrowUp":
        if (!richMenuVisible) return;
        event.preventDefault();
        moveActive(-1);
        break;
      case "Home":
        if (!richMenuVisible) return;
        event.preventDefault();
        setActiveEdge("first");
        break;
      case "End":
        if (!richMenuVisible) return;
        event.preventDefault();
        setActiveEdge("last");
        break;
      case "Enter": {
        const option = getKeyboardActiveOption();
        if (richMenuVisible && option) {
          event.preventDefault();
          option.click();
        } else {
          dispatchSearch?.cancel();
          dispatch("submit", { value });
        }
        break;
      }
      case "Escape":
        if (richMenuVisible) {
          // Close the menu but keep the bar active and the value intact.
          menuDismissed = true;
          highlightedId.set(null);
        } else if (value === "") {
          active = false;
          dispatch("close", { trigger: "escape-key" });
          focusSearchButton();
        } else {
          dispatchSearch?.cancel();
          value = "";
        }
        break;
    }
  }

  // Closing from the keyboard (Escape, clear, select) unmounts or disables the
  // focused control, so return focus to the search button instead of <body>.
  // Outside clicks and external `active` changes leave focus alone, and so does
  // a consumer that moved focus elsewhere (e.g. an `on:select` handler opening
  // a modal): only take focus if it was dropped or is still inside the search.
  function focusSearchButton() {
    tick().then(() =>
      returnFocus(overflow.focusTarget(searchButtonRef), refSearch),
    );
  }

  function reset() {
    dispatchSearch?.cancel();
    active = false;
    value = "";
    selectedResultIndex = 0;
    menuDismissed = false;
    highlightedId.set(null);
  }

  /** @param {CustomEvent<number>} event */
  async function handleResultSelect(event) {
    selectedResultIndex = event.detail;
    await tick();
    selectResult();
  }

  // Svelte 5 makes an element inert while it leaves; Svelte 3 and 4 do not.
  // A close that reverses mid-exit starts the intro again.
  /** @param {Event} event */
  function handleMenuOutroStart(event) {
    /** @type {HTMLElement} */ (event.currentTarget).inert = true;
  }

  /** @param {Event} event */
  function handleMenuIntroStart(event) {
    /** @type {HTMLElement} */ (event.currentTarget).inert = false;
  }

  function selectResult() {
    dispatch("select", { value, selectedResultIndex, selectedResult });
    reset();
    dispatch("close", { trigger: "select" });
    focusSearchButton();
  }

  function focusInput() {
    ref?.focus();
    // Opened from the "More" menu, the search shows after the next update.
    if (get(collapsed)) tick().then(() => ref?.focus());
  }

  $: if (active && ref) focusInput();
  $: if (!active && ref) ref.blur();
  $: {
    if (prevActive !== undefined) {
      dispatch(active ? "active" : "inactive");
    }
    prevActive = active;
  }
  // A shorter `results` array can leave the index past its end.
  $: if (selectedResultIndex >= results.length && selectedResultIndex !== 0) {
    selectedResultIndex = 0;
  }
  $: selectedResult = results[selectedResultIndex];
  $: selectedId = selectedResult
    ? `${id}-menuitem-${selectedResult.id ?? selectedResultIndex}`
    : undefined;
  $: if (refSearch && active && selectedId) showResult(selectedId);

  /** @param {string} resultId */
  async function showResult(resultId) {
    await tick();
    const node = document.getElementById(resultId);
    const list = node?.closest(".bx--header-search-menu");
    if (!node || !list) return;
    // While the menu slides open it is too low even for its first result.
    if (selectedResultIndex === 0) list.scrollTop = 0;
    else scrollIntoViewWithin(node, ".bx--header-search-menu");
  }

  /** @param {Event} event */
  function handleOutsideMouseup(event) {
    if (active && isOutsideClick(event, refSearch)) {
      active = false;
      highlightedId.set(null);
      menuDismissed = false;
      dispatch("close", { trigger: "outside-click" });
    }
  }

  // Set by a Tab keydown inside the search, so the `focusout` it causes can
  // tell tabbing out apart from a click elsewhere (left to the mouseup check).
  let tabbing = false;

  /** @param {KeyboardEvent} event */
  function trackTab(event) {
    tabbing = event.key === "Tab";
  }

  /** @param {FocusEvent} event */
  function handleFocusout(event) {
    const next = event.relatedTarget;
    const leaving = !(next instanceof Node && refSearch?.contains(next));
    if (active && tabbing && leaving) {
      active = false;
      highlightedId.set(null);
      menuDismissed = false;
      dispatch("close", { trigger: "blur" });
    }
    tabbing = false;
  }

  let skipSelectOnFocus = false;

  // A press on a group header or padding would focus the listbox (it has
  // tabindex="-1"), so keys stop reaching the input. Cancel that focus move
  // so only item selection closes the menu.
  /** @param {MouseEvent} event */
  function handleMenuPointerDown(event) {
    event.preventDefault();
    if (document.activeElement === ref) return;
    skipSelectOnFocus = true;
    ref?.focus();
  }
</script>

<div
  bind:this={refSearch}
  {id}
  use:dismiss={{
    enabled: active,
    type: "mouseup",
    handler: handleOutsideMouseup,
  }}
  class:bx--header__search={true}
  class:bx--header__search--shortcut={hasShortcutHint}
  role="search"
  class:bx--header__search--active={active}
  class:bx--header__search--collapsed={$collapsed && !active}
  on:focusout={handleFocusout}
>
  <label class:bx--header__search-label={true} for={inputId} id={labelId}
    >{labelText}</label
  >
  <div
    class:bx--header__search-menu={true}
    aria-owns={menuRendered ? menuId : undefined}
    aria-haspopup="menu"
  >
    <button
      bind:this={searchButtonRef}
      type="button"
      aria-label={labelText}
      aria-expanded={active}
      aria-keyshortcuts={shortcut
        ? ariaKeyShortcuts(shortcut, { apple: $applePlatform }) || undefined
        : undefined}
      tabindex={active ? -1 : 0}
      class:bx--header-search-button={true}
      class:bx--header__action={true}
      class:bx--header-search-button--disabled={active}
      on:click={(event) => {
        if (dispatch("click:button", event, { cancelable: true }))
          active = true;
      }}
    >
      <svelte:component this={icon} size={20} />
      {#if hasShortcutHint}
        <span class:bx--header__search-shortcut={true}>
          <Kbd shortcut={hintShortcut} variant="soft" aria-hidden="true" />
        </span>
      {/if}
    </button>
    <input
      bind:this={ref}
      use:preserveFocusSelection={selectTextOnFocus}
      type="text"
      autocomplete="off"
      {placeholder}
      tabindex={active ? "0" : "-1"}
      class:bx--header__search-input={true}
      class:bx--header__search--active={active}
      aria-keyshortcuts={shortcut
        ? ariaKeyShortcuts(shortcut, { apple: $applePlatform }) || undefined
        : undefined}
      {...$$restProps}
      id={inputId}
      role={richMenu ? "combobox" : undefined}
      aria-autocomplete="list"
      aria-controls={menuRendered ? menuId : undefined}
      aria-expanded={richMenu ? richListVisible : undefined}
      aria-activedescendant={active
        ? richMenu
          ? ($highlightedId ?? undefined)
          : selectedId
        : undefined}
      bind:value
      on:change
      on:input
      on:input={() => {
        if (richMenu) menuDismissed = false;
        dispatchSearch?.(value);
      }}
      on:focus
      on:focus={() => {
        if (skipSelectOnFocus) {
          skipSelectOnFocus = false;
          return;
        }
        if (selectTextOnFocus) {
          tick().then(() => ref?.select());
        }
      }}
      on:blur
      on:keydown
      on:keydown={(event) => {
        trackTab(event);
        // Keys that belong to an IME composition (Enter commits, Escape
        // cancels, arrows pick a candidate) are not search keys.
        if (isImeComposition(event)) return;
        if (richMenu) {
          handleRichKeydown(event);
          return;
        }
        switch (event.key) {
          case "Enter":
            if (selectedResult) {
              selectResult();
            } else {
              dispatchSearch?.cancel();
              dispatch("submit", { value });
            }
            break;
          case "ArrowDown":
            event.preventDefault();
            selectedResultIndex = moveIndex(
              selectedResultIndex,
              1,
              results.length,
            );
            break;
          case "ArrowUp":
            event.preventDefault();
            selectedResultIndex = moveIndex(
              selectedResultIndex,
              -1,
              results.length,
            );
            break;
          case "Escape":
            if (value === "") {
              active = false;
              dispatch("close", { trigger: "escape-key" });
              focusSearchButton();
            }

            // Do not dispatch "clear" event as that should fire only on the "x" button.
            dispatchSearch?.cancel();
            value = "";
            selectedResultIndex = 0;
            break;
        }
      }}
      on:paste
    />
    {#if active}
      <button
        type="button"
        aria-label={closeButtonLabelText}
        tabindex="0"
        class:bx--header__action={true}
        class:bx--header-search-button={true}
        on:keydown={trackTab}
        on:click={() => {
          reset();
          dispatch("clear");
          focusSearchButton();
        }}
      >
        <Close size={20} title={closeButtonLabelText} />
      </button>
    {/if}
  </div>

  {#if richMenu && active && animated}
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
      bind:this={menuRef}
      class:bx--header__search-menu-rich={true}
      class:bx--header__search-menu-rich--empty={!richMenuVisible}
      class:bx--header__search-menu-rich--sm={size === "sm"}
      class:bx--header__search-menu-rich--lg={size === "lg"}
      class:bx--header__search-menu-rich--xl={size === "xl"}
      transition:transitionFn|local={transitionParams}
      on:introstart
      on:introstart={handleMenuIntroStart}
      on:introend
      on:outrostart
      on:outrostart={handleMenuOutroStart}
      on:outroend
      on:mousedown={handleMenuPointerDown}
    >
      <HeaderSearchRichMenuContent
        id={menuId}
        {labelId}
        showList={richListVisible}
        {loading}
        {loadingText}
        {skeletonWidths}
        {showNoResults}
        dismissed={menuDismissed}
        hasLoadingSlot={Boolean($$slots.loading)}
      >
        <slot name="loading" slot="loading" />
        <slot name="menu" slot="menu" />
        <slot name="noResults" slot="noResults" />
      </HeaderSearchRichMenuContent>
    </div>
  {:else if richMenu && active}
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
      bind:this={menuRef}
      class:bx--header__search-menu-rich={true}
      class:bx--header__search-menu-rich--empty={!richMenuVisible}
      class:bx--header__search-menu-rich--sm={size === "sm"}
      class:bx--header__search-menu-rich--lg={size === "lg"}
      class:bx--header__search-menu-rich--xl={size === "xl"}
      on:mousedown={handleMenuPointerDown}
    >
      <HeaderSearchRichMenuContent
        id={menuId}
        {labelId}
        showList={richListVisible}
        {loading}
        {loadingText}
        {skeletonWidths}
        {showNoResults}
        dismissed={menuDismissed}
        hasLoadingSlot={Boolean($$slots.loading)}
      >
        <slot name="loading" slot="loading" />
        <slot name="menu" slot="menu" />
        <slot name="noResults" slot="noResults" />
      </HeaderSearchRichMenuContent>
    </div>
  {:else if active && results.length > 0 && animated}
    <ul
      aria-labelledby={labelId}
      role="menu"
      id={menuId}
      class:bx--header-search-menu={true}
      transition:transitionFn|local={transitionParams}
      on:introstart
      on:introstart={handleMenuIntroStart}
      on:introend
      on:outrostart
      on:outrostart={handleMenuOutroStart}
      on:outroend
      on:mousedown|self={handleMenuPointerDown}
    >
      <HeaderSearchResults
        {results}
        {id}
        {selectedId}
        {selectedResultIndex}
        on:select={handleResultSelect}
        let:result
        let:index
        let:selected
      >
        <slot {result} {index} {selected}>
          {result.text}
          {#if result.description}
            <span class:bx--header-search-menu-description={true}
              >– {result.description}</span
            >
          {/if}
        </slot>
      </HeaderSearchResults>
    </ul>
  {:else if active && results.length > 0}
    <ul
      aria-labelledby={labelId}
      role="menu"
      id={menuId}
      class:bx--header-search-menu={true}
      on:mousedown|self={handleMenuPointerDown}
    >
      <HeaderSearchResults
        {results}
        {id}
        {selectedId}
        {selectedResultIndex}
        on:select={handleResultSelect}
        let:result
        let:index
        let:selected
      >
        <slot {result} {index} {selected}>
          {result.text}
          {#if result.description}
            <span class:bx--header-search-menu-description={true}
              >– {result.description}</span
            >
          {/if}
        </slot>
      </HeaderSearchResults>
    </ul>
  {/if}
</div>

<!-- Only while a shortcut is set, so a field without one leaves the binding,
     and with carbon-preprocess-svelte the parser, out of the app. -->
{#if hintShortcut && searchButtonRef}
  <ShortcutBinding node={searchButtonRef} {shortcut} run={runShortcut} />
{/if}
