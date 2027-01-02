<script context="module">
  /** @param {unknown} value */
  function isNegativeGap(value) {
    return typeof value === "string" && value.trim().startsWith("-");
  }

  // A `tooltipText` avatar wraps its element in a `TooltipDefinition`, so the
  // registered node is nested a couple of levels below the direct child that
  // the group's `> *` overlap/stacking CSS targets. Walk up to that direct
  // child so the stacking custom property lands where the CSS reads it.
  /** @param {HTMLElement | undefined} node */
  function overlapTarget(node) {
    /** @type {HTMLElement | null | undefined} */
    let current = node;
    while (
      current?.parentElement &&
      !current.parentElement.classList.contains("bx--user-avatar-group")
    ) {
      current = current.parentElement;
    }
    return current ?? null;
  }
</script>

<script>
  /**
   * Render a row of `UserAvatar` and `AgentAvatar` children. The group adds the "+N" overflow chip.
   * @typedef {{ id: string; name: string }} UserAvatarGroupHiddenItem
   * @event {{ hidden: UserAvatarGroupHiddenItem[] }} click:overflow - The user activates the "+N" chip. Only with `interactiveOverflow`. `hidden` lists the slotted avatars past `max`.
   * @slot {{}}
   * @slot {{ hidden: UserAvatarGroupHiddenItem[] }} overflow - Content rendered after the "+N" chip, such as the popover or modal that lists everyone. `hidden` lists the slotted avatars past `max`.
   * @restProps {div}
   */

  /**
   * Specify the maximum number of avatars to show before collapsing the rest
   * into a "+N" overflow avatar. Set to `0` to show every avatar.
   * @type {number}
   */
  export let max = 5;

  /**
   * Specify the total number of people represented. Defaults to the number of
   * slotted avatars. Set this when you render only a subset (large groups) so
   * the overflow count stays right without mounting every avatar.
   * @type {number | undefined}
   */
  export let total = undefined;

  /**
   * Specify the spacing between avatars. Leave unset for the default
   * overlapping (stacked) layout. A positive value spaces the avatars apart,
   * accepting a Carbon layout scale (`0`–`13`) or a CSS length string. A
   * negative length string (for example `"-1rem"`) overlaps them by that
   * amount.
   * @type {import("../Stack/Stack.svelte").StackScale | string | undefined}
   */
  export let gap = undefined;

  /**
   * Specify the size of the avatars. Applies to slotted avatars without their
   * own `size`, and to the "+N" overflow chip.
   * @type {"sm" | "md" | "lg" | "xl"}
   */
  export let size = "md";

  /**
   * Specify which end of the stack renders on top when avatars overlap.
   * `"last"` matches the default browser paint order (and most avatar
   * stacks). `"first"` keeps the first avatar most prominent instead.
   * @type {"last" | "first"}
   */
  export let stackOrder = "last";

  /**
   * Specify the tooltip text for the "+N" overflow avatar. Defaults to a
   * comma-separated list of hidden slotted `name` values. Set this when using
   * `total` for people who are not mounted.
   * @type {string | undefined}
   */
  export let overflowTooltipText = undefined;

  /**
   * Set to `true` to make the "+N" chip a control that dispatches
   * `click:overflow`, for example to open a list of everyone. Without
   * hidden names the chip renders as a button. With them it is the
   * names tooltip's trigger button, so its `aria-expanded` reflects the
   * tooltip, not a surface the click opens, and it sets no
   * `aria-haspopup`.
   */
  export let interactiveOverflow = false;

  import { createEventDispatcher, onMount, setContext } from "svelte";
  import { writable } from "svelte/store";
  import Stack from "../Stack/Stack.svelte";
  import { batchStoreUpdates } from "../utils/batch-store-updates.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { insertByDomOrder } from "../utils/sort-by-dom-order.js";
  import { provideTooltipGroup } from "../utils/tooltip-group.js";
  import UserAvatarGroupOverflow from "./UserAvatarGroupOverflow.svelte";

  const dispatch = createEventDispatcher();
  const localeContext = getLocaleContext();

  /** @type {import("svelte/store").Writable<Array<{ id: string; name: string; node?: HTMLElement }>>} */
  const items = writable([]);
  const sharedMax = writable(Number.isFinite(max) && max > 0 ? max : 0);
  const sharedSize = writable(size);
  // Avatar tooltips hand off to each other, and to the rest of an enclosing
  // `TooltipGroup`.
  provideTooltipGroup();

  // `max` of 0 (or non-positive) means "no limit"; mirror that as 0 in the
  // store so registered avatars never mark themselves as overflow.
  $: hasLimit = Number.isFinite(max) && max > 0;
  $: sharedMax.set(hasLimit ? max : 0);
  $: sharedSize.set(size);

  // Avatars register in mount order, which differs from DOM order when they are
  // conditionally rendered. Each registers from its own `onMount`, so its node
  // is already in the DOM; insertByDomOrder keeps the visible avatars and
  // overflow names tracking the rendered layout. Sorting after a batched
  // flush matches sorting after each registration.

  // Route register, unregister, updateName, and updateNode through the same batched
  // queue. Mixing in a direct items.update() would read a stale array
  // still missing not-yet-flushed registrations.
  const batchedItemsUpdate = batchStoreUpdates(items);

  // Avatars register once mounted. Before that, each claims its place (and
  // name) as it initializes, in document order on the server and during
  // hydration, so the first paint already hides the avatars past `max` and
  // shows the "+N" avatar. A closure, not state: the overflow avatar reads
  // the claims once, after the avatars have rendered.
  let mounted = false;
  const claims = (() => {
    /** @type {(string | undefined)[]} */
    const names = [];
    return {
      /** @type {(name: string | undefined) => number} */
      claim: (name) => (mounted ? -1 : names.push(name) - 1),
      names: () => names,
    };
  })();
  onMount(() => {
    mounted = true;
  });

  setContext("carbon:UserAvatarGroup", {
    items,
    max: sharedMax,
    size: sharedSize,
    /** @type {(name: string | undefined) => number} */
    claimAvatar: claims.claim,
    /** @param {{ id: string; name: string; node?: HTMLElement }} item */
    register: ({ id, name, node }) => {
      batchedItemsUpdate((current) =>
        current.some((item) => item.id === id)
          ? current
          : insertByDomOrder(current, { id, name, node }),
      );
    },
    /** @param {string} id */
    unregister: (id) => {
      batchedItemsUpdate((current) => current.filter((item) => item.id !== id));
    },
    /**
     * @param {string} id
     * @param {string} name
     */
    updateName: (id, name) => {
      batchedItemsUpdate((current) =>
        current.map((item) => (item.id === id ? { ...item, name } : item)),
      );
    },
    // Toggling `tooltipText`, `interactive` or `href` swaps an avatar's root
    // element. The replacement sits in the same slot, so the order holds.
    /**
     * @param {string} id
     * @param {HTMLElement} node
     */
    updateNode: (id, node) => {
      batchedItemsUpdate((current) =>
        current.map((item) => (item.id === id ? { ...item, node } : item)),
      );
    },
  });

  /**
   * The "+N" avatar for avatars with these names, in order. Arguments, not
   * component state, so Svelte 3 and 4 re-run it when they change.
   * @param {(string | undefined)[]} names
   * @param {number} limit
   * @param {number | undefined} totalCount
   * @param {string | undefined} tooltipText
   * @param {string | undefined} locale
   */
  function overflowFor(names, limit, totalCount, tooltipText, locale) {
    // Shown: capped at `max` unless `max` is 0 (no limit).
    const limited = Number.isFinite(limit) && limit > 0;
    const visible = limited ? Math.min(names.length, limit) : names.length;
    // The total represented; defaults to the slotted count. Overflow is
    // everyone past the visible slots, including people not rendered when
    // `total` is set.
    const count = Math.max(0, (totalCount ?? names.length) - visible);
    return {
      count,
      // Capped so it always fits the circle; above 99 reads as "99+".
      label:
        count > 99
          ? `${(99).toLocaleString(locale)}+`
          : `+${count.toLocaleString(locale)}`,
      // Names are known only for the slotted avatars past the visible ones.
      names: tooltipText ?? names.slice(visible).filter(Boolean).join(", "),
    };
  }

  $: overflow = overflowFor(
    $items.map((item) => item.name),
    max,
    total,
    overflowTooltipText,
    $localeContext.locale,
  );

  // The slotted avatars past `max`, for `click:overflow` and the `overflow`
  // slot.
  $: hidden = hasLimit
    ? $items.slice(max).map(({ id, name }) => ({ id, name: name ?? "" }))
    : [];

  function handleOverflowClick() {
    dispatch("click:overflow", { hidden });
  }

  /** @type {(isMounted: boolean, registered: ReturnType<typeof overflowFor>) => ReturnType<typeof overflowFor>} */
  function shownOverflow(isMounted, registered) {
    return isMounted
      ? registered
      : overflowFor(
          claims.names(),
          max,
          total,
          overflowTooltipText,
          $localeContext.locale,
        );
  }

  // Overlap (stacked) when no gap is set, or when a negative gap tightens the
  // stack; a positive gap switches to a spaced row.
  $: overlap = gap == null || isNegativeGap(gap);
  // `stackOrder: "first"` reverses which avatar paints on top. The default
  // paint order already puts the last avatar on top for free, so only the
  // reversed case needs an explicit per-avatar z-index; it's driven by a
  // custom property (not `z-index` directly) so the hover/focus rule below
  // can still win on specificity instead of losing to an inline style.
  $: if (overlap && stackOrder === "first") {
    for (const [index, item] of $items.entries()) {
      overlapTarget(item.node)?.style.setProperty(
        "--user-avatar-index",
        String(index),
      );
    }
  } else {
    for (const item of $items) {
      overlapTarget(item.node)?.style.removeProperty("--user-avatar-index");
    }
  }
  // A negative gap overrides the default overlap amount via a custom property.
  $: groupStyle =
    [
      isNegativeGap(gap) && `--user-avatar-group-overlap: ${gap}`,
      overlap &&
        stackOrder === "first" &&
        `--user-avatar-group-count: ${$items.length}`,
      $$restProps.style,
    ]
      .filter(Boolean)
      .join("; ") || undefined;

  $: groupClass = [
    "bx--user-avatar-group",
    overlap && "bx--user-avatar-group--overlap",
    overlap && stackOrder === "first" && "bx--user-avatar-group--stack-first",
    $$restProps.class,
  ]
    .filter(Boolean)
    .join(" ");
</script>

<Stack
  orientation="horizontal"
  gap={overlap ? 0 : gap}
  {...$$restProps}
  class={groupClass}
  style={groupStyle}
>
  <slot />
  <!-- eslint-disable svelte/no-hidden-reactive-inputs -- only the first render reads the props -->
  {#if shownOverflow(mounted, overflow).count > 0}
    <UserAvatarGroupOverflow
      label={shownOverflow(mounted, overflow).label}
      names={shownOverflow(mounted, overflow).names}
      interactive={interactiveOverflow}
      on:click={handleOverflowClick}
    />
  {/if}
  <!-- eslint-enable svelte/no-hidden-reactive-inputs -->
  <slot name="overflow" {hidden} />
</Stack>
