<script>
  /** @restProps {div} */

  /**
   * Specify the name and tooltip of the button that opens the menu with the
   * actions that don't fit in the header.
   */
  export let moreText = "More";

  import { onMount, setContext, tick } from "svelte";
  import { writable } from "svelte/store";
  import { fitActionBar, sameIds } from "../ActionBar/action-bar-fit.js";
  import BadgeIndicator from "../BadgeIndicator/BadgeIndicator.svelte";
  import Button from "../Button/Button.svelte";
  import Menu from "../Menu/Menu.svelte";
  import MenuItem from "../Menu/MenuItem.svelte";
  import BuiltinOverflowMenuVertical from "../icons/OverflowMenuVertical.svelte";
  import { returnFocus } from "../utils/focus.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { onShortcut } from "../utils/keyboard-shortcut.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { insertByDomOrder } from "../utils/sort-by-dom-order.js";
  import {
    BRAND_MIN_WIDTH,
    headerRoom,
    isInFlow,
    overshoot,
  } from "./header-overflow.js";
  import { getNavStores } from "./nav-store.js";

  const { isHeaderNavCrowded, shouldRenderHamburgerMenu } = getNavStores();

  /**
   * @typedef {import("./header-overflow.js").HeaderOverflowEntry} HeaderOverflowEntry
   * @typedef {Omit<HeaderOverflowEntry, "node"> & { id: string; node: HTMLElement }} Entry
   */

  const { OverflowMenuVertical = BuiltinOverflowMenuVertical } =
    getIconContext();

  const MORE_REM = 3;

  /** @type {null | HTMLDivElement} */
  let ref = null;
  /** @type {null | HTMLButtonElement | HTMLAnchorElement} */
  let moreRef = null;
  /** @type {null | HTMLUListElement} */
  let menuRef = null;
  let moreOpen = false;
  /** @type {string | undefined} */
  let minWidth;

  let nextId = 0;
  /** @type {Entry[]} */
  let entries = [];
  /** Widths by id. A collapsed control measures 0 and keeps the last one. */
  /** @type {Map<string, number>} */
  const widths = new Map();
  /** The header width, in rem, from which `HeaderNav` fits again. */
  let navFitsRem = 0;
  /** @type {import("svelte/store").Writable<Set<string>>} */
  const hidden = writable(new Set());
  /** Whether the search leaves out its shortcut hint. */
  const hintless = writable(false);
  /** The width of the hint, in rem. */
  let hintRem = 0;

  $: hiddenEntries = entries.filter((entry) => $hidden.has(entry.id));
  $: showMore = hiddenEntries.length > 0;
  $: if (!showMore) moreOpen = false;
  // The dot can't say which action it is for, so the name does.
  $: badged = hiddenEntries
    .filter((entry) => entry.badge)
    .map((entry) => `${entryLabel(entry)} ${entry.badge?.count || ""}`.trim());
  $: needsAttention = hiddenEntries.some(
    (entry) => entry.badge?.kind === "error",
  );
  $: moreLabel =
    badged.length > 0 ? `${moreText}: ${badged.join(", ")}` : undefined;

  // `Button` takes no shortcut while it is hidden.
  /** @type {Array<() => void>} */
  let releaseShortcuts = [];
  $: {
    for (const release of releaseShortcuts) release();
    releaseShortcuts = hiddenEntries
      .filter((entry) => entry.shortcut && !entry.disabled)
      .map((entry) =>
        onShortcut(/** @type {string} */ (entry.shortcut), () =>
          activate(entry),
        ),
      );
  }

  /**
   * @param {Entry} entry
   * @returns {string}
   */
  function entryLabel({ label, node }) {
    return (
      label ||
      node.getAttribute("aria-label") ||
      node.textContent?.trim() ||
      node.title
    );
  }

  /** @param {Entry} entry */
  function activate(entry) {
    if (entry.activate) entry.activate();
    else entry.node.click();
  }

  /**
   * The width of a control, without its margins.
   * @param {Entry} entry
   * @param {number} rem
   * @returns {number}
   */
  function entryWidth({ id, node, rem: fixedRem }, rem) {
    if (fixedRem) return isInFlow(node) ? fixedRem * rem : 0;
    if (node.offsetWidth > 0) widths.set(id, node.offsetWidth);
    return widths.get(id) ?? 0;
  }

  /**
   * The width of the children that aren't controls, and of all margins.
   * @param {HTMLElement} root
   * @returns {number}
   */
  function restWidth(root) {
    let width = 0;
    for (const child of root.children) {
      if (!(child instanceof HTMLElement) || !isInFlow(child)) continue;
      if (child.contains(moreRef)) continue;
      const { marginLeft, marginRight } = getComputedStyle(child);
      width += Number.parseFloat(marginLeft) + Number.parseFloat(marginRight);
      width += child.offsetWidth;
      for (const { node } of entries)
        if (child.contains(node)) width -= node.offsetWidth;
    }
    return width;
  }

  function refit() {
    const header = ref?.closest(".bx--header");
    if (!ref || !(header instanceof HTMLElement)) return;
    if (
      $hidden.size === 0 &&
      !$hintless &&
      !$isHeaderNavCrowded &&
      overshoot(header, ref) < 1
    ) {
      return;
    }

    const rem = Number.parseFloat(
      getComputedStyle(document.documentElement).fontSize,
    );
    if ($isHeaderNavCrowded && header.clientWidth >= navFitsRem * rem)
      $isHeaderNavCrowded = false;

    const items = entries.map((entry, index) => ({
      id: entry.id,
      kind: /** @type {const} */ ("item"),
      width: entryWidth(entry, rem),
      // By convention the profile and the app switcher come last, so the
      // first actions go first, and the search after them.
      priority: (entry.priority ?? 0) * entries.length + index,
      // The menu can't list a control that has no name.
      pinned: entry.pinned || !entryLabel(entry),
    }));
    const rest = restWidth(ref);
    const hinted = entries.find((entry) => entry.hint);
    if (hinted && !$hintless && hinted.node.offsetWidth > 0)
      hintRem = hinted.node.offsetWidth / rem - (hinted.rem ?? 0);
    const wanted =
      items.reduce((sum, item) => sum + item.width, rest) +
      (hinted ? hintRem * rem : 0);
    header.style.removeProperty(BRAND_MIN_WIDTH);
    const available = headerRoom(header, ref, wanted);
    $hintless = hinted !== undefined && hintRem > 0 && available < wanted - 1;
    const moreWidth = MORE_REM * rem;
    const { hidden: next } = fitActionBar({
      available,
      moreWidth,
      entries: [
        ...items,
        { id: "", kind: "item", width: rest, priority: 0, pinned: true },
      ],
    });

    let shown = rest;
    for (const item of items) if (!next.has(item.id)) shown += item.width;
    if (next.size > 0) shown += moreWidth;
    minWidth = next.size > 0 ? `${shown}px` : undefined;
    if (shown > available + 1) {
      const nav = header.querySelector(".bx--header__nav");
      if ($shouldRenderHamburgerMenu && nav?.getClientRects().length) {
        navFitsRem = (header.clientWidth + shown - available) / rem;
        $isHeaderNavCrowded = true;
      } else {
        // Nothing left to collapse, so cut the name short.
        header.style.setProperty(BRAND_MIN_WIDTH, "0");
      }
    }

    if (sameIds(next, $hidden)) return;
    const { activeElement } = document;
    const losing = entries.find(
      (entry) => next.has(entry.id) && entry.node.contains(activeElement),
    );
    const moreFocused = moreRef !== null && moreRef === activeElement;
    hidden.set(next);
    tick().then(() => {
      if (losing) returnFocus(moreRef, losing.node);
      else if (moreFocused && next.size === 0) entries[0]?.node.focus();
    });
  }

  let refitQueued = false;

  // One pass for every entry of an observer batch.
  function queueRefit() {
    if (refitQueued) return;
    refitQueued = true;
    queueMicrotask(() => {
      refitQueued = false;
      refit();
    });
  }

  setContext("carbon:HeaderUtilities", {
    hidden,
    hintless,
    createId: () => `${nextId++}`,
    /** @type {() => HTMLElement | null} */
    getMore: () => moreRef,
    /**
     * @param {string} id
     * @param {HeaderOverflowEntry} options
     */
    set(id, { node, ...options }) {
      const others = entries.filter((entry) => entry.id !== id);
      entries = node
        ? insertByDomOrder(others, { id, node, ...options })
        : others;
    },
    /** @param {string} id */
    remove(id) {
      entries = entries.filter((entry) => entry.id !== id);
      widths.delete(id);
    },
  });

  onMount(() => {
    const header = ref?.closest(".bx--header");
    if (!ref || !(header instanceof HTMLElement)) return;
    const root = ref;

    /** @type {Map<Element, () => void>} */
    const observed = new Map();
    function observeAll() {
      const targets = new Set([
        /** @type {Element} */ (header),
        root,
        ...root.children,
      ]);
      for (const [target, stop] of observed) {
        if (targets.has(target)) continue;
        stop();
        observed.delete(target);
      }
      for (const target of targets) {
        if (!observed.has(target))
          observed.set(target, observeResize(target, queueRefit));
      }
    }

    observeAll();
    const mutations = new MutationObserver(() => {
      observeAll();
      queueRefit();
    });
    mutations.observe(root, { childList: true });

    return () => {
      mutations.disconnect();
      for (const stop of observed.values()) stop();
      for (const release of releaseShortcuts) release();
      header.style.removeProperty(BRAND_MIN_WIDTH);
      $isHeaderNavCrowded = false;
    };
  });

  // The menu item that took focus goes with the menu: give it back to the
  // trigger, unless the action moved focus elsewhere.
  function handleMenuClose() {
    const region = menuRef;
    tick().then(() => returnFocus(moreRef, region));
  }
</script>

<div
  bind:this={ref}
  class:bx--header__global={true}
  class:bx--header__global--overflow={showMore}
  {...$$restProps}
  style:min-width={minWidth}
>
  <slot />
  {#if showMore}
    <Button
      bind:ref={moreRef}
      class="bx--header__action"
      iconDescription={moreText}
      hideTooltip={moreOpen}
      tooltipAlignment="end"
      aria-label={moreLabel}
      aria-haspopup="menu"
      aria-expanded={moreOpen ? "true" : "false"}
      on:click={() => (moreOpen = !moreOpen)}
    >
      <svelte:component this={OverflowMenuVertical} slot="icon" size={20} />
      <svelte:fragment slot="badge">
        {#if badged.length > 0}
          <BadgeIndicator kind={needsAttention ? "error" : "info"} />
        {/if}
      </svelte:fragment>
    </Button>
  {/if}
</div>

{#if showMore}
  <Menu
    anchor={moreRef}
    intrinsicWidth
    intrinsicAlign="end"
    size="lg"
    labelText={moreText}
    bind:ref={menuRef}
    bind:open={moreOpen}
    on:close={handleMenuClose}
  >
    {#each hiddenEntries as entry (entry.id)}
      {#if entry.badge}
        <MenuItem
          labelText={entryLabel(entry)}
          icon={entry.icon}
          disabled={entry.disabled}
          on:click={() => activate(entry)}
        >
          <BadgeIndicator
            slot="shortcutChildren"
            count={entry.badge.count}
            kind={entry.badge.kind}
          />
        </MenuItem>
      {:else}
        <MenuItem
          labelText={entryLabel(entry)}
          icon={entry.icon}
          disabled={entry.disabled}
          on:click={() => activate(entry)}
        />
      {/if}
    {/each}
  </Menu>
{/if}
