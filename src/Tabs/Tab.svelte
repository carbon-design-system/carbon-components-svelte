<script>
  /**
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   * @restProps {li}
   */

  /**
   * @slot {{ selected: boolean; }}
   * @slot {{}} badge - A count or a mark at the end of the label, such as a `Tag` with `count`. It's part of the tab's name; it must not be interactive.
   */

  /**
   * Specify the tab label.
   * Alternatively, use the default slot.
   * @example
   * ```svelte
   * <Tab>
   *   <span>Label</span>
   * </Tab>
   * ```
   */
  export let label = "";

  /** Specify the href attribute */
  export let href = "#";

  /** Set to `true` to disable the tab */
  export let disabled = false;

  /**
   * Specify the tabindex of the selected tab.
   * Unselected tabs use `-1`, so the tab list is a single Tab-key stop
   * and arrow keys move between tabs.
   * Ignored when `Tabs` sets `navigation`.
   * @type {number | string | undefined}
   */
  export let tabindex = "0";

  /**
   * Set an id for the top-level element.
   * Use a stable value with `Tabs` `selectedId` when tabs are added or removed dynamically.
   */
  export let id = useId("tab");

  /**
   * Specify an optional secondary label.
   * Only rendered for container type tabs, or beside the label with the
   * `secondaryLabelPosition` of `Tabs`.
   * Alternatively, use the "secondaryChildren" slot.
   */
  export let secondaryLabel = "";

  /**
   * Set to `true` when the content has changes that aren't saved. A dot takes
   * the place of the dismiss button until the tab is hovered or focused.
   * Ignored by `TabsVertical`.
   */
  export let unsaved = false;

  /**
   * Set to `true` for a tab that stays: it has a pin and no dismiss button.
   * Put pinned tabs first in your data. Ignored by `TabsVertical`.
   */
  export let pinned = false;

  /**
   * Specify the icon to render.
   * Icon is rendered to the right of the label by default.
   * When the parent `Tabs` is `dismissible`, the icon is rendered to the left.
   * When the parent `Tabs` is `iconOnly`, only the icon is rendered and the
   * `label` is used as the accessible name and the tooltip shown on hover/focus.
   * @type {Icon | undefined}
   */
  export let icon = /** @type {Icon | undefined} */ (undefined);

  /**
   * Obtain a reference to the anchor HTML element.
   * @bindable readonly
   * @type {null | HTMLAnchorElement}
   */
  export let ref = null;

  /**
   * Set the tooltip placement in floating-ui form: the side, then `start`
   * or `end` along it, as Popover's `align` takes. Above and below,
   * `start` and `end` name inline sides, so they swap under `dir="rtl"`.
   * When set, takes precedence over `tooltipDirection` and `tooltipAlignment`.
   * @type {"top" | "top-start" | "top-end" | "bottom" | "bottom-start" | "bottom-end" | undefined}
   */
  export let tooltipAlign = undefined;

  /**
   * Set the direction of the tooltip relative to the tab.
   * Only used when the tab is rendered icon-only.
   * @deprecated use `tooltipAlign`
   * @type {"top" | "bottom"}
   */
  export let tooltipDirection = "bottom";

  /**
   * Set the alignment of the tooltip relative to the tab.
   * Only used when the tab is rendered icon-only.
   * @deprecated use `tooltipAlign`
   * @type {"start" | "center" | "end"}
   */
  export let tooltipAlignment = "center";

  import { getContext, onMount } from "svelte";
  import { readable } from "svelte/store";
  import AnchoredTooltip from "../Portal/AnchoredTooltip.svelte";
  import BuiltinClose from "../icons/Close.svelte";
  import BuiltinPinFilled from "../icons/PinFilled.svelte";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { tabindexAttribute } from "../utils/tabindex.js";
  import { tooltipPlacement } from "../utils/tooltip-align.js";

  const { Close = BuiltinClose, PinFilled = BuiltinPinFilled } =
    getIconContext();

  const {
    selectedTab,
    iconOnly,
    useFullWidth,
    useDismissible,
    useDismissText,
    secondaryLabelSupported,
    useContainer,
    navigation,
    add,
    remove,
    claimTab,
    update,
    dismiss,
    tabsById,
    contentByIndex,
    // `TabsVertical` has none of these.
    markTexts = readable(null),
    secondaryBeside = readable(false),
    describe,
    reorderable = readable(false),
  } = getContext("carbon:Tabs");

  // Claim this tab's position before it renders; see `claimTab` in `Tabs`.
  // `undefined` for a tab added after mount.
  const initialTab = claimTab?.(id);

  // Re-register when these change so the `dismiss` detail follows the
  // current props.
  $: hasOwnSecondaryLabel = Boolean(
    secondaryLabel || $$slots.secondaryChildren,
  );
  // Each tab draws its markup from its own props. A set that holds a
  // secondary label grows taller in CSS (`:has()`), so siblings never
  // need to know about it.
  $: ownSecondaryLabel =
    $secondaryLabelSupported && hasOwnSecondaryLabel && !$secondaryBeside;

  $: showUnsaved = unsaved && $markTexts !== null;
  $: showPinned = pinned && $markTexts !== null;
  $: canDismiss = $useDismissible && !showPinned;
  $: endsWithDot = showUnsaved && !$useDismissible && !$iconOnly;
  $: marks = [
    showPinned ? $markTexts?.pinned : "",
    showUnsaved ? $markTexts?.unsaved : "",
  ]
    .filter(Boolean)
    .map((text) => `, ${text}`)
    .join("");
  $: describe?.(id, { secondaryLabel, icon, unsaved, pinned });

  $: add({
    id,
    label,
    disabled,
    hasSecondaryLabel: hasOwnSecondaryLabel,
  });

  onMount(() => {
    return () => {
      remove(id);
      describe?.(id, null);
    };
  });

  // Naming, description, and `aria-controls` belong on the `role="tab"`
  // anchor, not the presentational `li`. A consumer `aria-label` wins over
  // the icon-only label, and a consumer `aria-controls` over the panel id.
  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: { "aria-controls": ariaControls, ...wrapperProps },
  } = splitAriaNaming($$restProps));

  $: selected = $selectedTab === id;
  $: registered = $tabsById[id] !== undefined;
  // Only the selected tab is a Tab-key stop, even when disabled, so the tab
  // list stays reachable (APG allows focusable disabled tabs). A tab that
  // claimed its position expects a selection, so it gives up the stop even
  // when it renders before the selected tab (first render, SSR). Otherwise,
  // until a selection resolves, keep every enabled tab reachable.
  $: hasSelection =
    $selectedTab !== undefined || (initialTab !== undefined && !registered);
  // Default href is the "#" placeholder, so tabs behave as selection controls.
  // Any other href is user-provided and should navigate like a link.
  $: isLink = !!href && href !== "#";
  // Panels learn their tab's id by index (`TabContent`); mirror that pairing
  // in the other direction so the tab can point `aria-controls` at its panel.
  // `undefined` when no panel is rendered for this tab's position. Before
  // registration flushes, use the panel id reserved when the tab claimed.
  $: panelId = registered
    ? $contentByIndex[$tabsById[id].index]
    : initialTab?.panelId;

  /** @param {MouseEvent} event */
  function dismissesOnMiddle(event) {
    // A link opens in a new browser tab.
    return (
      event.button === 1 && canDismiss && !disabled && !isLink && !$navigation
    );
  }

  $: ({
    position: effectiveTooltipPosition,
    alignment: effectiveTooltipAlignment,
  } = tooltipPlacement(tooltipAlign, tooltipDirection, tooltipAlignment));
</script>

<li
  role={$navigation ? undefined : "presentation"}
  class:bx--tabs__nav-item={true}
  class:bx--tabs__nav-item--disabled={disabled}
  class:bx--tabs__nav-item--selected={selected}
  class:bx--tabs__nav-item--default={!disabled && !selected}
  class:bx--tabs__nav-item--unsaved={showUnsaved && canDismiss}
  class:bx--tabs__nav-item--container={$useContainer}
  class:bx--tabs__nav-item--container-selected={$useContainer &&
    selected &&
    !disabled}
  {...wrapperProps}
  on:click
  on:click={(event) => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    if (!isLink && !$navigation) event.preventDefault();
    update(id);
  }}
  on:mousedown={(event) => {
    // The middle button starts to scroll on some platforms.
    if (dismissesOnMiddle(event)) event.preventDefault();
  }}
  on:auxclick={(event) => {
    if (!dismissesOnMiddle(event)) return;
    event.preventDefault();
    dismiss(id);
  }}
  on:mouseover
  on:mouseenter
  on:mouseleave
  on:keydown={(event) => {
    if (disabled) return;

    if (canDismiss && event.key === "Delete") {
      dismiss(id);
      return;
    }

    // Enter and Space on the dismiss button click it, not the tab.
    if (event.target !== ref) return;

    // Links activate natively on Enter, which fires the click above.
    if ($navigation) return;

    if (event.key === " ") {
      event.preventDefault();
      update(id);
    } else if (event.key === "Enter") {
      if (!isLink) event.preventDefault();
      update(id);
    }
  }}
>
  <a
    bind:this={ref}
    role={$navigation ? undefined : "tab"}
    tabindex={tabindexAttribute(
      $navigation
        ? undefined
        : (hasSelection ? !selected : disabled)
          ? "-1"
          : tabindex,
    )}
    aria-selected={$navigation ? undefined : selected}
    aria-current={$navigation && selected ? "page" : undefined}
    aria-disabled={disabled}
    aria-haspopup={$reorderable && !disabled && !isLink ? "menu" : undefined}
    aria-keyshortcuts={canDismiss && !disabled ? "Delete" : undefined}
    aria-controls={ariaControls ?? ($navigation ? undefined : panelId)}
    aria-label={ariaLabel ?? ($iconOnly ? `${label}${marks}` : undefined)}
    aria-labelledby={ariaLabelledBy}
    aria-describedby={ariaDescribedBy}
    {id}
    href={$navigation && disabled ? undefined : href}
    class:bx--tabs__nav-link={true}
    class:bx--tabs__nav-link--selected={selected && !disabled}
    class:bx--tabs__nav-link--container-selected={$useContainer &&
      selected &&
      !disabled}
    class:bx--tabs__nav-link--icon={Boolean(icon) && !$iconOnly}
    class:bx--tabs__nav-link--icon-only={$iconOnly}
    class:bx--tabs__nav-link--row={!$iconOnly &&
      (showPinned ||
        endsWithDot ||
        Boolean($$slots.badge) ||
        ($secondaryBeside && hasOwnSecondaryLabel))}
    style:width={!$iconOnly && $useFullWidth ? "100%" : undefined}
  >
    {#if $iconOnly}
      <div class:bx--tabs__nav-item--icon={true}>
        <slot {selected}><svelte:component this={icon} /></slot>
      </div>
      <!-- Visible only in the mobile dropdown; hidden in the desktop icon-only row. -->
      <span class:bx--tabs__nav-item-label={true}>{label}</span>
    {:else if ownSecondaryLabel}
      <div class:bx--tabs__nav-item-label-wrapper={true}>
        {#if showPinned}
          <PinFilled size={12} class="bx--tabs__nav-item--pin" />
        {/if}
        <span
          class:bx--tabs__nav-item-label={true}
          data-label={label || undefined}
        >
          <slot {selected}>{label}</slot>
        </span>
        {#if $$slots.badge}
          <span class:bx--tabs__nav-item-badge={true}
            ><slot name="badge" /></span
          >
        {/if}
        {#if icon}
          <div class:bx--tabs__nav-item--icon={true}>
            <svelte:component this={icon} />
          </div>
        {/if}
      </div>
      <div
        class:bx--tabs__nav-item-secondary-label={true}
        title={secondaryLabel || undefined}
      >
        <slot name="secondaryChildren">{secondaryLabel}</slot>
      </div>
    {:else}
      {#if showPinned}
        <PinFilled size={12} class="bx--tabs__nav-item--pin" />
      {/if}
      {#if $useDismissible && icon}
        <div class:bx--tabs__nav-item--icon-left={true}>
          <svelte:component this={icon} />
        </div>
      {/if}
      <span
        class:bx--tabs__nav-item-label={true}
        data-label={label || undefined}
      >
        <slot {selected}>{label}</slot>
      </span>
      {#if $secondaryBeside && hasOwnSecondaryLabel}
        <span class:bx--tabs__nav-item-beside={true}>
          <slot name="secondaryChildren">{secondaryLabel}</slot>
        </span>
      {/if}
      {#if $$slots.badge}
        <span class:bx--tabs__nav-item-badge={true}><slot name="badge" /></span>
      {/if}
      {#if icon && !$useDismissible}
        <div class:bx--tabs__nav-item--icon={true}>
          <svelte:component this={icon} />
        </div>
      {/if}
    {/if}
    {#if endsWithDot}
      <span
        class:bx--tabs__unsaved-dot={true}
        class:bx--tabs__unsaved-dot--end={true}
      ></span>
    {/if}
    {#if marks && !$iconOnly}
      <span class:bx--visually-hidden={true}>{marks}</span>
    {/if}
  </a>
  {#if $useDismissible}
    <!-- A `tablist` may own only tabs, so the button is hidden from
         assistive technology. The Delete key on the tab dismisses it. -->
    <div class:bx--tabs__nav-item--close={true}>
      {#if canDismiss}
        <button
          type="button"
          tabindex="-1"
          aria-hidden="true"
          aria-label={$useDismissText(label ?? "")}
          class:bx--tabs__nav-item--close-icon={true}
          class:bx--tabs__nav-item--close-icon--disabled={disabled}
          {disabled}
          on:click|preventDefault|stopPropagation={() => dismiss(id)}
        >
          <Close aria-hidden="true" />
        </button>
      {/if}
      {#if showUnsaved}
        <span class:bx--tabs__unsaved-dot={true}></span>
      {/if}
    </div>
  {/if}

  <!-- Icon-only tabs show `label` as a portalled tooltip on hover and
       focus, so the tab nav's overflow can't clip it. -->
  {#if $iconOnly}
    <AnchoredTooltip
      anchor={ref}
      text={label}
      enabled={!disabled}
      direction={effectiveTooltipPosition}
      align={effectiveTooltipAlignment}
      dismissOnClick={false}
    />
  {/if}
</li>
