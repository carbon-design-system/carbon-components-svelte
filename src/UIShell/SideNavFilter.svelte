<script>
  /**
   * @restProps {input}
   * @slot {{ value: string }} empty - Shown in place of `emptyText` when no page matches.
   */

  /**
   * Specify the text to find pages by.
   * @bindable writable
   */
  export let value = "";

  /** Specify the label of the field, which is also its placeholder. */
  export let labelText = "Find a page";

  /** Specify the text of the button that clears the field. */
  export let closeButtonLabelText = "Clear search input";

  /** Specify the message shown when no page matches. */
  export let emptyText = "No pages";

  /**
   * Build the line above the pages when only similar names match.
   * @type {(value: string) => string}
   */
  export let similarText = function similarText(value) {
    return `No match for "${value}". Similar:`;
  };

  /**
   * Build the text announced for the number of pages found.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let filterResultsText = function filterResultsText(count, locale) {
    if (count === 0) return "No pages";
    return `${count.toLocaleString(locale)} ${count === 1 ? "page" : "pages"}`;
  };

  /** Set an id for the input element. */
  export let id = useId("side-nav-filter");

  /**
   * Obtain a reference to the input HTML element.
   * @bindable readonly
   * @type {null | HTMLInputElement}
   */
  export let ref = null;

  import { getContext, setContext, tick } from "svelte";
  import { readable } from "svelte/store";
  import ListBoxMatch from "../ListBox/ListBoxMatch.svelte";
  import AnchoredTooltip from "../Portal/AnchoredTooltip.svelte";
  import Search from "../Search/Search.svelte";
  import BuiltinIconSearch from "../icons/IconSearch.svelte";
  import { focusQuietly } from "../utils/focus.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { matchWords } from "../utils/match-words.js";
  import { scrollIntoViewWithin } from "../utils/scroll-into-view-within.js";
  import { getNavStores } from "./nav-store.js";
  import { isPlainClick, readPages, watchPages } from "./side-nav-pages.js";

  const localeContext = getLocaleContext();
  const { Search: IconSearch = BuiltinIconSearch } = getIconContext();

  const { isSideNavMobile } = getNavStores();
  const sideNav = getContext("carbon:SideNav");
  /** @type {import("svelte/store").Readable<boolean>} */
  const narrow = sideNav?.narrow ?? readable(false);
  /** @type {import("svelte/store").Readable<boolean>} */
  const iconsOnly = sideNav?.iconsOnly ?? readable(false);

  /** @type {Map<HTMLElement, () => void>} */
  const menus = new Map();

  setContext("carbon:SideNavFilter", {
    /**
     * @param {HTMLElement} trigger
     * @param {() => void} open
     */
    registerMenu(trigger, open) {
      menus.set(trigger, open);
      return () => menus.delete(trigger);
    },
  });

  /** @type {null | HTMLDivElement} */
  let rootRef = null;
  /** @type {null | HTMLDivElement} */
  let itemsRef = null;
  /** @type {null | HTMLUListElement} */
  let listRef = null;
  /** @type {null | HTMLButtonElement} */
  let openRef = null;
  /** @type {import("./side-nav-pages.js").SideNavPage[]} */
  let pages = [];

  $: query = value.trim();
  // The server can't read the pages, and a narrow rail has no room for them.
  $: filtering = itemsRef !== null && query !== "" && !$narrow;
  $: if (filtering) updatePages();
  $: found = filtering ? matchWords(pages, query) : null;
  $: hits = found?.items ?? [];
  $: hasIcons = hits.some((page) => page.icon);
  $: similarMessage = found?.similar ? similarText(query) : "";
  $: resultsDescription = found
    ? `${similarMessage} ${filterResultsText(hits.length, $localeContext.locale)}`.trim()
    : "";

  function updatePages() {
    if (itemsRef) pages = readPages(itemsRef);
  }

  async function openField() {
    sideNav?.openRail();
    await tick();
    ref?.focus();
  }

  /**
   * The nav's own link takes the click, for its `on:click` and a router.
   * The menus around it open, so the nav shows the page.
   * @param {MouseEvent} event
   * @param {import("./side-nav-pages.js").SideNavPage} page
   */
  async function openPage(event, { link, triggers }) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    event.stopPropagation();
    const hadFocus = rootRef?.contains(document.activeElement);
    // First, as the click can close the nav.
    for (const trigger of triggers) menus.get(trigger)?.();
    link.dispatchEvent(new MouseEvent("click", event));
    value = "";
    await tick();
    const target = visibleTarget(link, triggers);
    scrollIntoViewWithin(target, ".bx--side-nav__items");
    if (!hadFocus || document.activeElement !== document.body) return;
    if (target.checkVisibility?.({ visibilityProperty: true }) ?? true) {
      focusQuietly(target);
    }
  }

  /**
   * The link, or in a narrow rail the outermost menu, which hides it.
   * @param {HTMLElement} link
   * @param {HTMLElement[]} triggers
   */
  function visibleTarget(link, triggers) {
    const closed = triggers.find(
      (trigger) => trigger.getAttribute("aria-expanded") === "false",
    );
    return closed ?? link;
  }

  /** @param {KeyboardEvent} event */
  function handleFieldKeydown(event) {
    if (!found || isImeComposition(event)) return;
    const first = listRef?.querySelector("a");
    if (!first) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      first.focus();
    } else if (event.key === "Enter") {
      first.click();
    }
  }

  /** @param {KeyboardEvent} event */
  function handleListKeydown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      value = "";
      ref?.focus();
      return;
    }
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step || !listRef) return;
    event.preventDefault();
    /** @type {(Element | null)[]} */
    const links = [...listRef.querySelectorAll("a")];
    const next = links.indexOf(document.activeElement) + step;
    if (next < 0) ref?.focus();
    else /** @type {HTMLElement | undefined} */ (links[next])?.focus();
  }

  /**
   * @param {HTMLElement} node
   * @param {Element | null} icon
   */
  function drawIcon(node, icon) {
    /** @param {Element | null} next */
    const update = (next) =>
      node.replaceChildren(...(next ? [next.cloneNode(true)] : []));
    update(icon);
    return { update };
  }
</script>

<div bind:this={rootRef} class:bx--side-nav-filter={true}>
  <div
    class:bx--side-nav-filter__field={true}
    class:bx--side-nav-filter__field--mobile={$isSideNavMobile && !$iconsOnly}
  >
    {#if $iconsOnly}
      <button
        type="button"
        bind:this={openRef}
        aria-label={labelText}
        class:bx--side-nav__submenu={true}
        on:click={openField}
      >
        <span class:bx--side-nav__icon={true}><IconSearch /></span>
      </button>
      <AnchoredTooltip anchor={openRef} text={labelText} direction="right" />
    {:else}
      <Search
        size={$isSideNavMobile ? "xl" : "sm"}
        variant={$narrow ? "ghost" : "default"}
        {labelText}
        placeholder={$narrow ? "" : labelText}
        {closeButtonLabelText}
        {resultsDescription}
        {id}
        {...$$restProps}
        bind:ref
        bind:value
        on:keydown={handleFieldKeydown}
        on:keydown
      />
    {/if}
  </div>
  <div
    bind:this={itemsRef}
    hidden={filtering}
    class:bx--side-nav-filter__items={true}
    use:watchPages={{ enabled: filtering, onChange: updatePages }}
  >
    <slot />
  </div>
  {#if filtering}
    <div
      class:bx--side-nav__items={true}
      class:bx--side-nav-filter__results={true}
    >
      {#if hits.length === 0}
        <div class:bx--side-nav-filter__message={true}>
          <slot name="empty" value={query}>{emptyText}</slot>
        </div>
      {:else}
        {#if similarMessage}
          <p class:bx--side-nav-filter__message={true}>{similarMessage}</p>
        {/if}
        <!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
        <ul bind:this={listRef} on:keydown={handleListKeydown}>
          {#each hits as page (page.link)}
            <li class:bx--side-nav__item={true}>
              <a
                href={page.link.getAttribute("href")}
                target={page.link.getAttribute("target")}
                rel={page.link.getAttribute("rel")}
                aria-current={page.current ? "page" : undefined}
                class:bx--side-nav__link={true}
                on:click={(event) => openPage(event, page)}
              >
                {#if hasIcons}
                  <span
                    aria-hidden="true"
                    class:bx--side-nav__icon={true}
                    use:drawIcon={page.icon}
                  ></span>
                {/if}
                <span class:bx--side-nav__link-text={true}
                  ><ListBoxMatch
                    text={page.text}
                    indices={found?.indices?.(page)}
                  />{#if page.group}<span
                      class:bx--side-nav-filter__group={true}>{page.group}</span
                    >{/if}</span
                >
              </a>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  {/if}
</div>
