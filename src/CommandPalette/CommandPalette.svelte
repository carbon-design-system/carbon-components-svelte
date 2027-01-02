<script>
  /**
   * @typedef {object} CommandPaletteItem
   * @property {string | number} id - Unique in the palette.
   * @property {string} text
   * @property {string} [keywords] - More words to find the item by. They aren't shown.
   * @property {any} [icon]
   * @property {string} [endText] - Text at the end of the row, such as a section or a status.
   * @property {string} [shortcut] - The item's own shortcut, such as `"mod+n"`. The palette shows it; the app binds it.
   * @property {string} [href] - Renders the item as a link.
   * @property {CommandPaletteStep} [step] - One more thing to ask for before the item runs.
   * @property {any} [data] - Anything else the app needs in `on:select`.
   */

  /**
   * @typedef {ReadonlyArray<CommandPaletteItem> | { items: ReadonlyArray<CommandPaletteItem>; total?: number }} CommandPaletteLoaded
   */

  /**
   * @typedef {(query: string, context: { signal: AbortSignal }) => CommandPaletteLoaded | PromiseLike<CommandPaletteLoaded>} CommandPaletteLoad
   */

  /**
   * @typedef {object} CommandPaletteStep
   * @property {string} [label] - What the step belongs to, shown before the field. Defaults to the item's `text`.
   * @property {string} [placeholder] - What to type, such as "Name of an instance".
   * @property {ReadonlyArray<CommandPaletteItem>} [items]
   * @property {CommandPaletteLoad} [load] - Finds the items elsewhere. It is also called with an empty query.
   */

  /**
   * @typedef {object} CommandPaletteGroup
   * @property {string} id
   * @property {string} label
   * @property {ReadonlyArray<CommandPaletteItem>} [items] - Items the palette searches itself.
   * @property {CommandPaletteLoad} [load] - Finds the items elsewhere, such as on a server. Called once something is typed.
   * @property {string} [prefix] - A character that, typed first, lists this group only, such as `">"`.
   * @property {number} [limit] - The rows shown before "All". Defaults to 5.
   */

  /**
   * @event select Fires when an item is chosen, before the palette closes. Call `event.preventDefault()` to keep it open.
   * @property {CommandPaletteItem} item
   * @property {CommandPaletteItem | undefined} step - What was chosen in the item's step.
   * @property {string | null} group - The `id` of the item's group, or `null` for a recent item.
   * @property {string} query
   * @event view:all Fires when the "All" row of a group is chosen, before the palette closes. Call `event.preventDefault()` to keep it open.
   * @property {string} group
   * @property {string} query
   * @event {null} open
   * @event close
   * @property {"escape-key" | "outside-click" | "close-button" | "programmatic"} trigger
   * @restProps {div}
   * @slot {{ query: string }} noResults - Content below the text shown when nothing is found, such as a link to the docs.
   */

  /**
   * Set to `true` to open the palette.
   * @bindable writable
   */
  export let open = false;

  /**
   * Specify what is typed. It is cleared once the palette has closed.
   * @bindable writable
   */
  export let query = "";

  /**
   * Specify what to search, in the order shown. Put groups with `load` last:
   * the ones below wait for it, so that no row moves when its rows arrive.
   * @type {ReadonlyArray<CommandPaletteGroup>}
   */
  export let groups = [];

  /**
   * Specify the items to show on top while nothing is typed, such as the ones
   * chosen last.
   * @type {ReadonlyArray<CommandPaletteItem>}
   */
  export let recent = [];

  /**
   * Specify the shortcut that opens and closes the palette, such as `"mod+k"`.
   * `mod` is Command on Apple platforms and Control elsewhere.
   * @type {string | ReadonlyArray<string> | undefined}
   */
  export let shortcut = undefined;

  /** Specify the name of the palette and of its field */
  export let labelText = "Search";

  /** Specify the placeholder text */
  export let placeholder = "Search";

  /** Set to `true` to hide the keys listed at the bottom */
  export let hideKeys = false;

  /** Specify the text of the button that empties the field */
  export let clearText = "Clear";

  /** Specify the text for closing the palette */
  export let closeText = "Close";

  /** Specify the text for leaving a step */
  export let backText = "Back";

  /** Specify the text beside the arrow keys */
  export let chooseText = "Choose";

  /** Specify the text beside the Enter key */
  export let openText = "Open";

  /**
   * Build the text beside a group's `prefix`
   * @type {(label: string) => string}
   */
  export let prefixText = function prefixText(label) {
    return `Only ${label.toLowerCase()}`;
  };

  /** Specify the heading of the recent items */
  export let recentText = "Recent";

  /**
   * Build the text of the row that leads to all results of a group.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, label: string, locale?: string) => string}
   */
  export let showAllText = function showAllText(count, label, locale) {
    return `All ${count.toLocaleString(locale)} ${label.toLowerCase()}`;
  };

  /** Specify the text a screen reader reads while results load */
  export let loadingText = "Searching";

  /**
   * Build the number of results a screen reader reads.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let resultsText = function resultsText(count, locale) {
    return `${count.toLocaleString(locale)} ${count === 1 ? "result" : "results"}`;
  };

  /**
   * Build the text shown when nothing is found
   * @type {(query: string) => string}
   */
  export let noResultsText = function noResultsText(value) {
    return `Nothing found for "${value}".`;
  };

  /**
   * Build the line above items that only have a similar name
   * @type {(query: string) => string}
   */
  export let similarText = function similarText(value) {
    return `No match for "${value}". Similar:`;
  };

  /**
   * Build the text shown when a group's `load` fails
   * @type {(label: string) => string}
   */
  export let errorText = function errorText(label) {
    return label ? `${label} couldn't be searched.` : "The search failed.";
  };

  /** Specify the text for searching a group again after it failed */
  export let retryText = "Try again";

  /** Set an id for the palette */
  export let id = useId("command-palette");

  /**
   * Obtain a reference to the text field.
   * @bindable readonly
   * @type {null | HTMLInputElement}
   */
  export let ref = null;

  import { createEventDispatcher, onMount, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import ComposedModal from "../ComposedModal/ComposedModal.svelte";
  import Kbd from "../Kbd/Kbd.svelte";
  import ShortcutBinding from "../Kbd/ShortcutBinding.svelte";
  import ListBoxMatch from "../ListBox/ListBoxMatch.svelte";
  import Tag from "../Tag/Tag.svelte";
  import { RESULTS_ANNOUNCE_DELAY_MS } from "../constants/timing.js";
  import BuiltinArrowRight from "../icons/ArrowRight.svelte";
  import BuiltinErrorFilled from "../icons/ErrorFilled.svelte";
  import BuiltinIconSearch from "../icons/IconSearch.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { createAsyncSource } from "../utils/async-source.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { scrollIntoViewWithin } from "../utils/scroll-into-view-within.js";
  import CommandPaletteClose from "./CommandPaletteClose.svelte";
  import {
    buildSections,
    readQuery,
    sourceKey,
    STEP_SOURCE,
  } from "./command-palette-sections.js";

  const {
    ArrowRight = BuiltinArrowRight,
    ErrorFilled = BuiltinErrorFilled,
    Search: IconSearch = BuiltinIconSearch,
  } = getIconContext();

  /** @typedef {import("./command-palette-sections.js").PaletteRow} PaletteRow */

  const LOAD_DELAY_MS = 150;
  const PAGE_ROWS = 5;
  /** The widths of the gray rows, in percent. */
  const WAITING_ROWS = [38, 32, 26];

  const dispatch = createEventDispatcher();
  const localeContext = getLocaleContext();
  const channel = createAnnouncerChannel(() => ref);

  /** @type {null | HTMLElement} */
  let marker = null;
  /** @type {null | HTMLElement} */
  let list = null;
  // The content stays while the palette fades out.
  let shown = open;

  /**
   * The item whose step is open, and what to go back to.
   * @type {null | { item: CommandPaletteItem; group: string | null; query: string; activeKey: string }}
   */
  let asking = null;

  let activeKey = "";

  /** @type {import("./command-palette-sections.js").PaletteLoads} */
  let loads = {};

  /**
   * @typedef {object} Source
   * @property {CommandPaletteLoad} load
   * @property {import("../utils/async-source.js").AsyncSource<CommandPaletteLoaded>} store
   * @property {() => void} stop
   */

  /** @type {Map<string, Source>} */
  const sources = new Map();

  /**
   * @param {string} key
   * @param {CommandPaletteLoad} load
   */
  function createSource(key, load) {
    /** @type {Source} */
    const source = {
      load,
      store: createAsyncSource(
        (value, context) => source.load(value, context),
        {
          debounce: LOAD_DELAY_MS,
          keepPrevious: (previous, next) =>
            Boolean(previous) &&
            (next.startsWith(previous ?? "") ||
              (previous ?? "").startsWith(next)),
        },
      ),
      stop: () => {},
    };
    sources.set(key, source);
    source.stop = source.store.subscribe((state) => {
      loads = { ...loads, [key]: state };
    });
    return source;
  }

  /** @param {string} key */
  function stopSource(key) {
    sources.get(key)?.stop();
    sources.delete(key);
  }

  /** @param {string} key */
  function dropSource(key) {
    stopSource(key);
    const { [key]: _, ...others } = loads;
    loads = others;
  }

  /**
   * Ask the sources the query needs, and stop the others.
   * @param {boolean} visible
   * @param {string} value
   * @param {CommandPaletteStep | null | undefined} step
   * @param {ReadonlyArray<CommandPaletteGroup>} from
   */
  function ask(visible, value, step, from) {
    /** @type {Map<string, CommandPaletteLoad>} */
    const wanted = new Map();
    let text = value.trim();
    if (visible && step) {
      if (step.load) wanted.set(STEP_SOURCE, step.load);
    } else if (visible) {
      const read = readQuery(value, from);
      text = read.text;
      for (const group of read.only ? [read.only] : from) {
        if (group.load && text) wanted.set(sourceKey(group), group.load);
      }
    }
    for (const key of [...sources.keys()]) {
      if (!visible) stopSource(key);
      else if (!wanted.has(key)) dropSource(key);
    }
    for (const [key, load] of wanted) {
      const source = sources.get(key) ?? createSource(key, load);
      // A page that builds `groups` in its markup makes a new one each time.
      source.load = load;
      source.store.set(text);
    }
  }

  $: if (open) shown = true;
  // The page can change the choices while the step is open.
  $: asked = asking && (findItem(asking, groups, recent) ?? asking.item);
  $: step = asked && (asked.step ?? asking?.item.step);
  $: ask(open, query, step, groups);
  $: ({ sections, similar } = shown
    ? buildSections({ query, groups, recent, recentText, step, loads })
    : { sections: [], similar: false });
  $: rows = sections.flatMap((section) => section.rows);
  $: activeIndex = Math.max(
    0,
    rows.findIndex((row) => row.key === activeKey),
  );
  $: active = rows[activeIndex];
  $: positions = new Map(rows.map((row, index) => [row.key, index]));
  $: typed = step ? query.trim() : readQuery(query, groups).text;
  $: waiting = sections.some((section) => section.waiting);
  $: nothing = rows.length === 0 && !waiting && Boolean(typed || step);
  $: prefixes = groups.filter((group) => group.prefix);

  $: resultCount = rows.filter((row) => row.type === "item").length;
  $: failedLabels = sections
    .filter(({ rows }) => rows.some((row) => row.type === "error"))
    .map(({ label }) => label);
  $: summary = waiting
    ? loadingText
    : [
        similar && similarText(typed),
        resultsText(resultCount, $localeContext.locale),
        ...failedLabels.map((label) => errorText(label)),
      ]
        .filter(Boolean)
        .join(" ");
  $: emptySummary = typed
    ? noResultsText(typed)
    : resultsText(0, $localeContext.locale);
  $: message =
    open && (typed || step) ? (nothing ? emptySummary : summary) : "";
  $: if (message) {
    channel.announce(message, { debounce: RESULTS_ANNOUNCE_DELAY_MS });
  } else {
    channel.clear();
  }

  /**
   * @param {NonNullable<typeof asking>} from
   * @param {typeof groups} inGroups
   * @param {typeof recent} inRecent
   */
  function findItem({ item, group }, inGroups, inRecent) {
    const items = group
      ? inGroups.find(({ id }) => id === group)?.items
      : inRecent;
    return items?.find(({ id }) => id === item.id);
  }

  async function showActive() {
    await tick();
    if (!list) return;
    // The heading above the first row comes back with it.
    if (activeIndex === 0) list.scrollTop = 0;
    const option = document.getElementById(`${id}-option-${activeIndex}`);
    if (option) scrollIntoViewWithin(option);
  }

  /** @param {number} index */
  function moveTo(index) {
    const row = rows[Math.max(0, Math.min(rows.length - 1, index))];
    if (!row) return;
    activeKey = row.key;
    showActive();
  }

  /** Whether the first row answers what was typed before, and wasn't chosen. */
  function isOutdated() {
    if (activeKey || !active) return false;
    const key = step ? STEP_SOURCE : active.group && sourceKey(active.group);
    return Boolean(key && loads[key]?.stale);
  }

  /**
   * @param {string} value
   * @param {string} [key]
   */
  function setQuery(value, key = "") {
    query = value;
    activeKey = key;
    if (list) list.scrollTop = 0;
    ref?.focus();
  }

  function goBack() {
    if (!asking) return;
    const { query: before, activeKey: key } = asking;
    asking = null;
    setQuery(before, key);
    showActive();
  }

  /**
   * @param {MouseEvent} event
   * @param {PaletteRow} row
   */
  function handleClick(event, row) {
    if (row.type === "error") {
      sources.get(row.source)?.store.refresh();
      ref?.focus();
      return;
    }

    const group = row.group ? row.group.id : null;
    let proceed;
    if (row.type === "all") {
      proceed = dispatch(
        "view:all",
        { group: /** @type {string} */ (group), query: typed },
        { cancelable: true },
      );
    } else {
      const { item } = row;
      const newTab = event.metaKey || event.ctrlKey || event.shiftKey;
      if (item.href && newTab) return;
      if (item.step && !asking) {
        asking = { item, group, query, activeKey: row.key };
        setQuery("");
        return;
      }
      proceed = dispatch(
        "select",
        asking && asked
          ? { item: asked, step: item, group: asking.group, query: typed }
          : { item, step: undefined, group, query: typed },
        { cancelable: true },
      );
      if (!proceed) event.preventDefault();
    }
    if (proceed) open = false;
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (isImeComposition(event)) return;
    const { key } = event;
    if (key === "Escape") {
      if (!asking) return;
      event.preventDefault();
      event.stopPropagation();
      goBack();
      return;
    }
    if (event.target !== ref || event.altKey) return;
    if (key === "ArrowDown") moveTo(activeIndex + 1);
    else if (key === "ArrowUp") moveTo(activeIndex - 1);
    else if (key === "PageDown") moveTo(activeIndex + PAGE_ROWS);
    else if (key === "PageUp") moveTo(activeIndex - PAGE_ROWS);
    else if (key === "Enter") {
      // With the modifier keys, which open a link in a new tab.
      const { ctrlKey, metaKey, shiftKey } = event;
      const click = { bubbles: true, cancelable: true };
      if (!isOutdated()) {
        document
          .getElementById(`${id}-option-${activeIndex}`)
          ?.dispatchEvent(
            new MouseEvent("click", { ...click, ctrlKey, metaKey, shiftKey }),
          );
      }
    } else if (key === "Backspace" && asking && !query && !event.repeat) {
      goBack();
    } else return;
    event.preventDefault();
  }

  /** @param {CustomEvent<{ open: boolean }>} event */
  function handleTransitionEnd({ detail }) {
    if (detail.open) return;
    shown = false;
    loads = {};
    asking = null;
    query = "";
    activeKey = "";
  }

  /**
   * On a phone, end the box where the on-screen keyboard starts.
   * @param {HTMLElement} node
   */
  function fitViewport(node) {
    const viewport = window.visualViewport;
    const modal = node.closest(".bx--command-palette");
    if (!viewport || !(modal instanceof HTMLElement)) return;
    const fit = () => {
      const { height, offsetTop, scale } = viewport;
      // Not when the user has zoomed in: the box would shrink with the view.
      if (scale > 1) return;
      modal.style.setProperty("--ccs-command-palette-height", `${height}px`);
      modal.style.setProperty("--ccs-command-palette-top", `${offsetTop}px`);
    };
    fit();
    viewport.addEventListener("resize", fit);
    viewport.addEventListener("scroll", fit);
    return {
      destroy() {
        viewport.removeEventListener("resize", fit);
        viewport.removeEventListener("scroll", fit);
      },
    };
  }

  onMount(() => {
    const disconnect = channel.connect();
    return () => {
      disconnect();
      for (const { stop } of sources.values()) stop();
    };
  });
</script>

{#if shortcut}
  <!-- Always reachable, unlike the closed dialog, so that it can take the
       shortcut. -->
  <span bind:this={marker} class:bx--visually-hidden={true} aria-hidden="true"
  ></span>
  <ShortcutBinding
    node={open ? ref : marker}
    {shortcut}
    run={() => {
      open = !open;
    }}
  />
{/if}

<ComposedModal
  bind:open
  {id}
  aria-label={labelText}
  preventCloseOnClickOutside={false}
  selectorPrimaryFocus=".bx--command-palette__field"
  {...$$restProps}
  class={["bx--command-palette", $$restProps.class].filter(Boolean).join(" ")}
  on:open
  on:close
  on:transitionend={handleTransitionEnd}
>
  <!-- svelte-ignore a11y-no-static-element-interactions -->
  <div
    class:bx--command-palette__box={true}
    use:fitViewport
    on:keydown={handleKeydown}
  >
    <div class:bx--command-palette__header={true}>
      <IconSearch size={20} class="bx--command-palette__search-icon" />
      {#if asking}
        <Tag
          filter
          type="gray"
          class="bx--command-palette__step"
          title={backText}
          on:close={goBack}>{step?.label ?? asking.item.text}</Tag
        >
      {/if}
      <input
        bind:this={ref}
        bind:value={query}
        id="{id}-field"
        type="text"
        role="combobox"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        enterkeyhint="go"
        aria-label={asking ? (step?.placeholder ?? labelText) : labelText}
        aria-autocomplete="list"
        aria-expanded={rows.length > 0}
        aria-controls="{id}-list"
        aria-activedescendant={active
          ? `${id}-option-${activeIndex}`
          : undefined}
        placeholder={asking ? (step?.placeholder ?? placeholder) : placeholder}
        class:bx--command-palette__field={true}
        on:input={() => {
          activeKey = "";
          if (list) list.scrollTop = 0;
        }}
      />
      {#if query}
        <Button
          kind="ghost"
          class="bx--command-palette__clear"
          on:click={() => setQuery("")}>{clearText}</Button
        >
      {/if}
      <CommandPaletteClose text={closeText} />
    </div>
    {#if nothing && typed}
      <div class:bx--command-palette__nothing={true}>
        <p>{noResultsText(typed)}</p>
        <slot name="noResults" query={typed} />
      </div>
    {:else if similar}
      <p class:bx--command-palette__similar={true}>{similarText(typed)}</p>
    {/if}
    <div
      bind:this={list}
      id="{id}-list"
      role="listbox"
      tabindex="-1"
      aria-label={labelText}
      aria-busy={waiting ? "true" : undefined}
      class:bx--command-palette__list={true}
      on:mousedown|preventDefault
    >
      {#each sections as section (section.key)}
        <div
          role={section.label ? "group" : "presentation"}
          aria-label={section.label || undefined}
        >
          {#if section.label}
            <div class:bx--command-palette__heading={true} aria-hidden="true">
              {section.label}
            </div>
          {/if}
          {#each section.rows as row (row.key)}
            <svelte:element
              this={row.type === "item" && row.item.href ? "a" : "div"}
              id="{id}-option-{positions.get(row.key)}"
              href={row.type === "item" ? row.item.href : undefined}
              role="option"
              tabindex="-1"
              aria-selected={row === active}
              class:bx--command-palette__row={true}
              class:bx--command-palette__row--active={row === active}
              class:bx--command-palette__row--all={row.type === "all"}
              class:bx--command-palette__row--error={row.type === "error"}
              on:click={(/** @type {MouseEvent} */ event) =>
                handleClick(event, row)}
              on:pointermove={() => {
                activeKey = row.key;
              }}
            >
              <span class:bx--command-palette__icon={true}>
                {#if row.type === "error"}
                  <ErrorFilled />
                {:else if row.type === "item" && row.item.icon}
                  <svelte:component this={row.item.icon} />
                {/if}
              </span>
              {#if row.type === "item"}
                <span class:bx--command-palette__text={true}
                  ><bdi
                    ><ListBoxMatch
                      text={row.item.text}
                      indices={row.indices}
                    />{row.item.step ? "…" : ""}</bdi
                  ></span
                >
                {#if row.item.shortcut}
                  <Kbd variant="muted" shortcut={row.item.shortcut} />
                {:else if row.item.endText}
                  <span class:bx--command-palette__end={true}
                    >{row.item.endText}</span
                  >
                {/if}
              {:else if row.type === "all"}
                <span class:bx--command-palette__text={true}
                  >{showAllText(
                    row.count,
                    section.label,
                    $localeContext.locale,
                  )}</span
                >
                <ArrowRight />
              {:else}
                <span class:bx--command-palette__text={true}
                  >{errorText(section.label)}</span
                >
                <span class:bx--command-palette__retry={true}>{retryText}</span>
              {/if}
            </svelte:element>
          {/each}
          {#if section.waiting}
            {#each WAITING_ROWS as width (width)}
              <div class:bx--command-palette__row={true} aria-hidden="true">
                <span
                  class:bx--skeleton__text={true}
                  class:bx--command-palette__waiting={true}
                  style:width="{width}%"
                ></span>
              </div>
            {/each}
          {/if}
        </div>
      {/each}
    </div>
    {#if !hideKeys}
      <div class:bx--command-palette__keys={true}>
        <span
          ><Kbd size="sm" shortcut="up" /><Kbd
            size="sm"
            shortcut="down"
          />{chooseText}</span
        >
        <span><Kbd size="sm" shortcut="enter" />{openText}</span>
        {#if asking}
          <span><Kbd size="sm" shortcut="backspace" />{backText}</span>
        {:else}
          {#each prefixes as group (group.id)}
            <span
              ><Kbd size="sm" dir="ltr">{group.prefix}</Kbd>{prefixText(
                group.label,
              )}</span
            >
          {/each}
        {/if}
        <span class:bx--command-palette__escape={true}
          ><Kbd size="sm" shortcut="escape" />{asking
            ? backText
            : closeText}</span
        >
      </div>
    {/if}
  </div>
</ComposedModal>
