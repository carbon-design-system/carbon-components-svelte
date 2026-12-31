<script>
  /**
   * @template [T=any]
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   * @event {null} expand
   * @event {null} collapse
   * @event {T} search
   * @event {KeyboardEvent} shortcut - Dispatched when `shortcut` is pressed, before the field is focused. Call `preventDefault()` to skip the focus.
   * @restProps {input}
   * @slot {{}} tags - Tags in the field, before the text, such as `AppliedFilters` with `inline`. The field grows by a row when they need it. Not with `fluid` or `expandable`.
   */

  /** Read before the props, which default to these icons. */
  const {
    Close = BuiltinClose,
    Search: IconSearch = BuiltinIconSearch,
    WarningAltFilled = BuiltinWarningAltFilled,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  /**
   * Specify the value of the search input.
   * Follows the field when the owning form resets.
   * @type {T}
   * @bindable writable
   */
  export let value = /** @type {T} */ ("");

  /**
   * Specify the size of the search input.
   * Inherits the parent `Form` or `InputGroup` size when unset, otherwise `"lg"`
   * (40px), as in Carbon v11. Also accepts Carbon v11's `"md"` (`"lg"`, 40px).
   * Carbon v11's 48px `lg` is `"xl"` here.
   * @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined}
   * @default "lg"
   */
  export let size = undefined;

  /** Specify the class name passed to the outer div element */
  export let searchClass = "";

  /** Set to `true` to display the skeleton state  */
  export let skeleton = false;

  /** Set to `true` to disable the search input */
  export let disabled = false;

  /** Specify the helper text */
  export let helperText = "";

  /**
   * Set to `true` to use the read-only variant.
   * The value cannot be edited or cleared, and still submits with the form.
   */
  export let readonly = false;

  /**
   * Set the field's look.
   * - `"default"`: the field fill and a bottom border
   * - `"fill"`: the field fill, no bottom border, for a toolbar of filled
   *   controls or one with its own border below
   * - `"ghost"`: no fill or border until hover or a value, for a surface
   *   with its own background, such as a header or a toolbar
   *
   * The field keeps its height in each. Has no effect on the fluid variant.
   * @type {"default" | "fill" | "ghost"}
   */
  export let variant = "default";

  /** Set to `true` to enable the expandable variant */
  export let expandable = false;

  /**
   * Set to `true` to expand the search input. With `expandable`, a `value`
   * also expands it, without moving the focus.
   * @bindable writable
   */
  export let expanded = false;

  /**
   * Set the placement of the collapsed magnifier's tooltip in floating-ui
   * form: the side, then `start` or `end` along it, as Button's
   * `tooltipAlign` takes. Above and below, `start` and `end` name inline
   * sides, so they swap under `dir="rtl"`.
   * @type {"top" | "top-start" | "top-end" | "bottom" | "bottom-start" | "bottom-end" | "left" | "left-start" | "left-end" | "right" | "right-start" | "right-end"}
   */
  export let tooltipAlign = "top";

  /**
   * Set to `true` to always render the collapsed magnifier's tooltip in a
   * portal, or `false` to keep it in place. Left unset, the tooltip opens
   * in a portal inside a `Modal`, or when a box around it would cut it off.
   * @type {boolean | undefined}
   */
  export let portalTooltip = undefined;

  /**
   * Set to `true` to hide the collapsed magnifier's tooltip.
   * The magnifier keeps its accessible name.
   */
  export let hideTooltip = false;

  /**
   * Set to `true` to use the fluid variant.
   * Inherited from the parent `FluidForm` context,
   * so it does not need to be set when used inside `FluidForm`.
   * Cannot be combined with the expandable variant.
   */
  export let fluid = false;

  /** Specify the `placeholder` attribute of the search input */
  export let placeholder = "Search...";

  /**
   * Specify the `autocomplete` attribute.
   * @type {"on" | "off"}
   */
  export let autocomplete = "off";

  /** Set to `true` to auto focus the search element */
  export let autofocus = false;

  /** Specify the close button label text */
  export let closeButtonLabelText = "Clear search input";

  /**
   * Specify a keyboard shortcut that focuses the field, such as `"/"` or
   * `"mod+k"`, or several, such as `["mod+k", "/"]`. `mod` is Command on
   * Apple platforms and Ctrl elsewhere. The first shortcut shows at the end
   * of the empty field until it's focused, and the input gets
   * `aria-keyshortcuts` for all of them. A shortcut without a modifier,
   * such as `"/"`, doesn't fire while typing in another field.
   * @type {string | ReadonlyArray<string>}
   */
  export let shortcut = "";

  /** Specify the label text */
  export let labelText = "";

  /** Set to `true` to visually hide the label text */
  export let hideLabel = false;

  /** Set to `true` to indicate an invalid state */
  export let invalid = false;

  /** Specify the invalid state text */
  export let invalidText = "";

  /** Set to `true` to indicate a warning state */
  export let warn = false;

  /** Specify the warning state text */
  export let warnText = "";

  /**
   * Specify the icon to render.
   * @type {Icon}
   */
  export let icon = /** @type {Icon} */ (IconSearch);

  /** Set an id for the input element */
  export let id = useId("search");

  /**
   * Obtain a reference to the input HTML element.
   * @bindable readonly
   * @type {null | HTMLInputElement}
   */
  export let ref = null;

  /** Set to `true` to select the input's text when it receives focus */
  export let selectTextOnFocus = false;

  /**
   * Set to `true` while results are loading. Shows a small spinner in place
   * of the search icon and sets `aria-busy` on the input. The field stays
   * editable.
   */
  export let loading = false;

  /** Specify the assistive text for the spinner shown while `loading` */
  export let loadingDescription = "Searching";

  /**
   * Wait this many milliseconds after `loading` turns `true` before showing
   * the spinner. Once shown, it stays for at least 500 ms, so fast work shows
   * nothing and slow work never flashes. The input sets `aria-busy` as soon as
   * `loading` is `true`.
   * Set to `0` to show it at once.
   */
  export let loadingDelay = 0;

  /**
   * Milliseconds to wait after the last input before dispatching `search`.
   * 0 (default) does not dispatch on input; Enter still dispatches
   * immediately. When greater than 0, `search` also fires after the pause.
   * `value` updates immediately either way.
   */
  export let debounce = 0;

  /**
   * Specify the text a screen reader announces about the results, such as
   * `"12 results"`. It is announced politely once typing pauses, after
   * `debounce` milliseconds when set, otherwise after 500 ms. A change to
   * `""` clears it without an announcement. Leave it unset to announce
   * nothing.
   * @type {string | undefined}
   */
  export let resultsDescription = undefined;

  import { createEventDispatcher, getContext, onMount, tick } from "svelte";
  import Kbd from "../Kbd/Kbd.svelte";
  import ShortcutBinding from "../Kbd/ShortcutBinding.svelte";
  import { KBD_TRANSLATIONS, kbdKeys } from "../Kbd/kbd-keys.js";
  import { getKbdTranslations } from "../Kbd/kbd-translations.js";
  import LoadingSpinner from "../Loading/LoadingSpinner.svelte";
  import PortalTooltip from "../Portal/PortalTooltip.svelte";
  import {
    FORM_CONTEXT_KEY,
    FORM_SIZE_CONTEXT_KEY,
    MODAL_CONTEXT_KEY,
  } from "../constants/context-keys.js";
  import { RESULTS_ANNOUNCE_DELAY_MS } from "../constants/timing.js";
  import BuiltinClose from "../icons/Close.svelte";
  import BuiltinIconSearch from "../icons/IconSearch.svelte";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { createAnchoredTooltip } from "../utils/anchored-tooltip.js";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { debounce as debounceFn } from "../utils/debounce.js";
  import { createLoadingIndicator } from "../utils/delayed-loading.js";
  import {
    buildFieldIds,
    joinDescribedBy,
    resolveStatusDescribedBy,
    resolveValidationVisibility,
  } from "../utils/field-status.js";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { clippedBy, pastWindow } from "../utils/fit-align.js";
  import { returnFocus } from "../utils/focus.js";
  import { formReset } from "../utils/form-reset.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import {
    applePlatform,
    ariaKeyShortcuts,
  } from "../utils/keyboard-shortcut.js";
  import { noop } from "../utils/noop.js";
  import { preserveFocusSelection } from "../utils/preserve-focus-selection.js";
  import { normalizeSearchSize } from "../utils/size-aliases.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import { tooltipPlacement } from "../utils/tooltip-align.js";
  import { getTooltipGroup } from "../utils/tooltip-group.js";
  import { getTranslateContext } from "../utils/translate-context.js";
  import SearchFrame from "./SearchFrame.svelte";
  import SearchSkeleton from "./SearchSkeleton.svelte";

  // A disabled `<fieldset>` around the component disables it too.
  let inDisabledFieldset = false;
  $: effectiveDisabled = disabled || inDisabledFieldset;

  const dispatch = createEventDispatcher();

  // Pressing the shortcut focuses the field, expanding it first when it's
  // collapsed (the magnifier button holds the binding then).
  /** @param {KeyboardEvent} event */
  function runShortcut(event) {
    if (!dispatch("shortcut", event, { cancelable: true })) return;
    if (expandable && !expanded) {
      expanded = true;
      tick().then(focusShortcutField);
    } else {
      focusShortcutField();
    }
  }

  // A field already on screen keeps the page still. Focus otherwise scrolls
  // it clear of the page's `scroll-padding`, which moved a page whose field
  // sat in a sticky toolbar inside that padding.
  function focusShortcutField() {
    if (!ref) return;
    const { top, bottom, left, right } = ref.getBoundingClientRect();
    const inView =
      top >= 0 &&
      left >= 0 &&
      bottom <= window.innerHeight &&
      right <= window.innerWidth;
    ref.focus({ preventScroll: inView });
  }

  const kbdTranslations = getKbdTranslations();
  const translate = getTranslateContext();

  /** @param {import("../Kbd/Kbd.svelte").KbdTranslationId} id */
  function translateKey(id) {
    return kbdTranslations?.(id) ?? translate?.(id) ?? KBD_TRANSLATIONS[id];
  }

  // The collapsed magnifier takes the shortcut, then the input.
  $: shortcutNode = expandable && !expanded ? searchRef : ref;
  // The magnifier holds the binding while the field is collapsed, so it
  // announces the keys too.
  $: ariaShortcut = shortcut
    ? ariaKeyShortcuts(shortcut, { apple: $applePlatform }) || undefined
    : undefined;
  // The first of several shortcuts is the one the field shows.
  $: hintShortcut =
    typeof shortcut === "string" ? shortcut : (shortcut?.find(Boolean) ?? "");
  // The keys show in the empty field, where the clear button goes, and
  // make room for themselves: their width in `ch`, near enough for the
  // short run of keys, in the names `setKbdTranslations` gives them, and
  // known on the server. An icon is 1em, under 2ch.
  $: hasShortcutHint =
    Boolean(hintShortcut) &&
    (value === "" || value == null) &&
    !effectiveDisabled &&
    !(expandable && !expanded) &&
    !showInvalid &&
    !showWarn;
  $: shortcutWidth = kbdKeys(hintShortcut, $applePlatform, translateKey).reduce(
    (width, key, index) =>
      width +
      (key.icon ? 2 : key.label.length) +
      (index > 0 && !$applePlatform ? 1 : 0),
    0,
  );

  let skipSelectOnFocus = false;

  /**
   * Focus the input without selecting text, even when `selectTextOnFocus` is set.
   * @returns {void}
   */
  export function focusWithoutSelect() {
    skipSelectOnFocus = true;
    ref?.focus();
  }
  const formContext = getContext(FORM_CONTEXT_KEY);
  /** @type {undefined | import("svelte/store").Readable<undefined | "xs" | "sm" | "md" | "xl">} */
  const formSize = getContext(FORM_SIZE_CONTEXT_KEY);
  $: effectiveSize = normalizeSearchSize(size ?? $formSize ?? "lg");

  /** @type {null | HTMLButtonElement | HTMLDivElement} */
  let searchRef = null;
  // A field that closed over its value would filter by something that nobody
  // sees. It opens without taking the focus, as the value may come from the
  // address of the page.
  let skipFocusOnExpand = false;
  /** @type {T | undefined} */
  let prevValue;

  /** @param {T} next */
  function expandForValue(next) {
    if (next === prevValue) return;
    prevValue = next;
    if (!expandable || expanded || next === "" || next == null) return;
    skipFocusOnExpand = true;
    expanded = true;
  }

  expandForValue(value);
  let prevExpanded = expanded;
  $: expandForValue(value);

  // The collapsed magnifier is an icon-only button, so it shows its name in
  // a tooltip, as Carbon React's does. It has the same wiring as
  // PasswordInput's toggle.
  $: magnifierLabel =
    labelText.trim() === "" ? placeholder || "Open search" : labelText;
  $: ({ position: tooltipPosition, alignment: tooltipAlignment } =
    tooltipPlacement(tooltipAlign, "top", "center"));
  const insideModal = getContext(MODAL_CONTEXT_KEY);
  // Set for one open when the in-place tooltip turns out to be cut off by
  // a box around it or the window's edge. Only when `portalTooltip` is
  // left unset.
  let portalWhenClipped = false;
  $: effectivePortalTooltip =
    portalTooltip === undefined
      ? !!insideModal || portalWhenClipped
      : portalTooltip;
  /** @type {null | HTMLSpanElement} */
  let tooltipRef = null;
  const tooltip = createAnchoredTooltip({
    group: getTooltipGroup(),
    enabled: () => !effectiveDisabled && !hideTooltip,
  });
  const {
    open: tooltipOpen,
    hidden: tooltipHidden,
    instant: tooltipInstant,
  } = tooltip;
  let detachTooltip = noop;
  $: magnifierButton = expandable && !expanded ? searchRef : null;
  $: {
    detachTooltip();
    detachTooltip = magnifierButton ? tooltip.attach(magnifierButton) : noop;
  }
  $: if (effectiveDisabled || expanded || hideTooltip) tooltip.hide();
  $: if (!$tooltipOpen) portalWhenClipped = false;
  $: inlineTooltip = !hideTooltip && !effectivePortalTooltip;
  $: inlineOpen = inlineTooltip && $tooltipOpen;
  $: if (inlineOpen) tick().then(portalIfClipped);

  function portalIfClipped() {
    if (portalTooltip !== undefined || !inlineOpen || !tooltipRef) return;
    if (clippedBy(tooltipRef) || pastWindow(tooltipRef))
      portalWhenClipped = true;
  }
  /** @type {null | import("../utils/debounce.js").Debounced<(searchValue: unknown) => void>} */
  let dispatchSearch = null;

  // A form reset restores the field without an input event. Svelte 5 syncs
  // `bind:value` back on its own; Svelte 3 and 4 do not, so read the field.
  function handleFormReset() {
    if (ref) value = /** @type {T} */ (ref.value);
  }

  $: {
    dispatchSearch?.cancel();
    dispatchSearch =
      debounce > 0
        ? debounceFn(
            /** @param {unknown} searchValue */
            (searchValue) => dispatch("search", searchValue ?? ""),
            debounce,
          )
        : null;
  }

  // Results go to the page's shared live region, or into the dialog this
  // search is in. A value set on mount announces nothing. Each change waits
  // for typing to pause, and a newer one replaces it.
  const resultsStatus = createAnnouncerChannel(() => ref);
  let prevResultsDescription = resultsDescription;

  $: if (resultsDescription !== prevResultsDescription) {
    prevResultsDescription = resultsDescription;
    if (resultsDescription) {
      resultsStatus.announce(resultsDescription, {
        debounce: debounce > 0 ? debounce : RESULTS_ANNOUNCE_DELAY_MS,
      });
    } else {
      resultsStatus.clear();
    }
  }

  onMount(() => {
    // Hold the region while results are described, so it is in the page
    // before the first announcement.
    const disconnectResults =
      resultsDescription === undefined ? undefined : resultsStatus.connect();
    return () => {
      dispatchSearch?.cancel();
      disconnectResults?.();
      resultsStatus.clear();
      loadingIndicator.cancel();
      detachTooltip();
      tooltip.destroy();
    };
  });

  // `loading` takes effect at once for `aria-busy`. Only the indicator waits
  // for `loadingDelay`; with no delay it follows `loading` exactly.
  // Without a delay it reads `loading` itself, not the timer's callback, so
  // a build-time optimizer can follow it and drop the indicator an app never
  // shows.
  let delayedLoading = Boolean(loading);
  const loadingIndicator = createLoadingIndicator((shown) => {
    delayedLoading = shown;
  });
  $: loadingIndicator(loading, loadingDelay);
  $: showLoading = loadingDelay > 0 ? delayedLoading : Boolean(loading);

  $: isFluid = !expandable && (fluid || !!formContext?.isFluid);
  $: hasTags = Boolean($$slots.tags) && !expandable && !isFluid;
  $: ({ showInvalid, showWarn } = resolveValidationVisibility({
    invalid,
    warn,
    disabled: effectiveDisabled,
    readonly,
  }));
  $: ({ errorId, warnId, helperId } = buildFieldIds(id));
  // Fixed by the props the field is given, not by their values: a frame that
  // came with the first error would mount the input again and lose its focus.
  const takesText = ["helperText", "invalidText", "warnText"].some(
    (name) => name in $$props,
  );
  // Fluid fields render no helper text, as with the other fluid fields.
  $: showHelper = !isFluid && !showInvalid && !showWarn && Boolean(helperText);
  $: hasTextBelow =
    showHelper ||
    (!isFluid &&
      ((showInvalid && Boolean(invalidText)) ||
        (showWarn && Boolean(warnText))));
  $: describedById = resolveStatusDescribedBy({
    showInvalid,
    showWarn,
    isFluid,
    invalidText,
    warnText,
    helperText,
    errorId,
    warnId,
    helperId,
    includeErrorId: false,
  });
  let focused = false;

  // The room around the tags looks like the field.
  /** @param {MouseEvent} event */
  function focusFromTags({ target }) {
    if (target instanceof Element && !target.closest("button, a, .bx--tag")) {
      ref?.focus();
    }
  }

  /**
   * The input that the current expansion has focused.
   * @type {null | HTMLInputElement}
   */
  let focusedInput = null;

  // Focus once per expansion. This reruns on every write to an object that
  // `expanded` is bound to, and two open fields would take turns forever.
  /** @param {null | HTMLInputElement} input */
  function focusOnExpand(input) {
    if (input === focusedInput) return;
    focusedInput = input;
    if (!input) return;
    if (skipFocusOnExpand) {
      skipFocusOnExpand = false;
      return;
    }
    tick().then(() => {
      if (expanded) ref?.focus();
    });
  }

  $: focusOnExpand(expanded ? ref : null);
  $: if (expanded !== prevExpanded) {
    const nextExpanded = expanded;
    prevExpanded = expanded;
    dispatch(nextExpanded ? "expand" : "collapse");
  }

  // A consumer class and style go on the root, so a margin moves the whole
  // field. The other rest props go on the input. The style falls back to "",
  // since Svelte 3 and 4 render an unset style as "undefined" on the server.
  $: ({ class: rootClass, style: rootStyle, ...controlProps } = $$restProps);
</script>

{#if skeleton}
  <SearchSkeleton
    size={effectiveSize}
    {...$$restProps}
    on:click
    on:mouseover
    on:mouseenter
    on:mouseleave
  />
{:else}
  <SearchFrame enabled={takesText} text={hasTextBelow}>
    <div
      role="search"
      aria-labelledby="{id}-search"
      data-invalid={showInvalid || undefined}
      data-warn={showWarn || undefined}
      class:bx--search={true}
      class:bx--search--disabled={effectiveDisabled}
      class:bx--search--xs={effectiveSize === "xs"}
      class:bx--search--sm={effectiveSize === "sm"}
      class:bx--search--lg={effectiveSize === "lg"}
      class:bx--search--xl={effectiveSize === "xl"}
      class:bx--search--expandable={expandable}
      class:bx--search--expanded={expanded}
      class:bx--search--fluid={isFluid}
      class:bx--search--fill={variant === "fill" && !isFluid}
      class:bx--search--ghost={variant === "ghost" && !isFluid}
      class:bx--search--shortcut={hasShortcutHint}
      class:bx--search--tags={hasTags}
      class:bx--search--tags-focused={hasTags && focused}
      style:--ccs-search-shortcut-width={hasShortcutHint
        ? `${shortcutWidth}ch`
        : undefined}
      class={[searchClass, rootClass].filter(Boolean).join(" ")}
      style={rootStyle ?? ""}
    >
      {#if expandable && !expanded}
        <button
          type="button"
          bind:this={searchRef}
          aria-keyshortcuts={ariaShortcut}
          class:bx--search-magnifier={true}
          class:bx--tooltip__trigger={!hideTooltip}
          class:bx--tooltip--a11y={!hideTooltip}
          class:bx--tooltip--portal-active={!hideTooltip &&
            effectivePortalTooltip}
          class:bx--tooltip--top={inlineTooltip && tooltipPosition === "top"}
          class:bx--tooltip--right={inlineTooltip &&
            tooltipPosition === "right"}
          class:bx--tooltip--bottom={inlineTooltip &&
            tooltipPosition === "bottom"}
          class:bx--tooltip--left={inlineTooltip && tooltipPosition === "left"}
          class:bx--tooltip--align-start={inlineTooltip &&
            tooltipAlignment === "start"}
          class:bx--tooltip--align-center={inlineTooltip &&
            tooltipAlignment === "center"}
          class:bx--tooltip--align-end={inlineTooltip &&
            tooltipAlignment === "end"}
          class:bx--tooltip--hidden={inlineTooltip && $tooltipHidden}
          class:bx--tooltip--visible={inlineOpen}
          class:bx--tooltip--instant={inlineTooltip && $tooltipInstant}
          aria-label={inlineTooltip && !effectiveDisabled
            ? undefined
            : magnifierLabel}
          disabled={effectiveDisabled}
          on:click={() => {
            expanded = true;
          }}
        >
          {#if inlineTooltip && !effectiveDisabled}
            <span bind:this={tooltipRef} class:bx--assistive-text={true}>
              {magnifierLabel}
            </span>
          {/if}
          {#if showLoading}
            <span class:bx--search-magnifier-icon={true}>
              <LoadingSpinner small description={loadingDescription} />
            </span>
          {:else}
            <svelte:component this={icon} class="bx--search-magnifier-icon" />
          {/if}
        </button>
      {:else}
        <!-- svelte-ignore a11y-click-events-have-key-events -->
        <!-- svelte-ignore a11y-no-static-element-interactions -->
        <div
          bind:this={searchRef}
          class:bx--search-magnifier={true}
          on:click={() => {
            if (expandable && !effectiveDisabled) expanded = true;
          }}
        >
          {#if showLoading}
            <span class:bx--search-magnifier-icon={true}>
              <LoadingSpinner small description={loadingDescription} />
            </span>
          {:else}
            <svelte:component this={icon} class="bx--search-magnifier-icon" />
          {/if}
        </div>
      {/if}
      <label
        id="{id}-search"
        for={id}
        class:bx--label={true}
        class:bx--visually-hidden={hideLabel}
        class:bx--label--slotted={isFluid && $$slots.labelChildren}
        use:titleWhenTruncated={{ enabled: isFluid && !$$slots.labelChildren }}
      >
        <slot name="labelChildren">{labelText}</slot>
      </label>
      {#if hasTags}
        <!-- svelte-ignore a11y-click-events-have-key-events -->
        <!-- svelte-ignore a11y-no-static-element-interactions -->
        <div class:bx--search__tags={true} on:click={focusFromTags}>
          <slot name="tags" />
        </div>
      {/if}
      <!-- svelte-ignore a11y-autofocus -->
      <input
        use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
        bind:this={ref}
        use:preserveFocusSelection={selectTextOnFocus && !effectiveDisabled}
        use:formReset={handleFormReset}
        bind:value
        type="search"
        class:bx--search-input={true}
        autofocus={autofocus === true ? true : undefined}
        {autocomplete}
        disabled={effectiveDisabled}
        {readonly}
        {id}
        {placeholder}
        aria-busy={loading ? "true" : undefined}
        data-invalid={showInvalid || undefined}
        aria-invalid={showInvalid ? "true" : undefined}
        data-warn={showWarn || undefined}
        aria-errormessage={showInvalid && invalidText ? errorId : undefined}
        aria-keyshortcuts={ariaShortcut}
        {...controlProps}
        aria-describedby={joinDescribedBy(
          describedById,
          $$restProps["aria-describedby"],
        )}
        tabindex={expandable && !expanded ? -1 : $$restProps.tabindex}
        inert={expandable && !expanded ? true : $$restProps.inert}
        on:change
        on:input
        on:input={() => {
          dispatchSearch?.(value);
        }}
        on:focus
        on:focus={() => {
          focused = true;
          if (expandable && !effectiveDisabled && !expanded) expanded = true;
          const skip = skipSelectOnFocus;
          skipSelectOnFocus = false;
          if (selectTextOnFocus && !effectiveDisabled && !skip) {
            tick().then(() => ref?.select());
          }
        }}
        on:blur
        on:blur={() => {
          focused = false;
          if (expanded && (value === "" || value == null)) {
            expanded = false;
          }
        }}
        on:keydown
        on:keydown={(event) => {
          if (event.key === "Escape") {
            // Escape that cancels an IME composition is not a clear.
            if (isImeComposition(event)) return;
            if (!readonly && value !== "" && value != null) {
              value = /** @type {T} */ ("");
              dispatchSearch?.cancel();
              dispatch("clear");
              event.preventDefault();
            } else if (expandable && expanded) {
              expanded = false;
              event.preventDefault();
              // Collapsing makes the input inert, so focus would fall to
              // <body>. Move it to the magnifier button that replaces it.
              tick().then(() => returnFocus(searchRef, ref));
            }
          } else if (event.key === "Enter") {
            // Enter that commits an IME composition is not a search.
            if (isImeComposition(event)) return;
            event.preventDefault();
            dispatchSearch?.cancel();
            dispatch("search", value ?? "");
          }
        }}
        on:keyup
        on:paste
      />
      {#if hasShortcutHint}
        <span class:bx--search__shortcut={true}>
          <Kbd shortcut={hintShortcut} variant="soft" aria-hidden="true" />
        </span>
      {/if}
      {#if showInvalid}
        <WarningFilled class="bx--search__invalid-icon" />
      {/if}
      {#if showWarn}
        <WarningAltFilled
          class="bx--search__invalid-icon bx--search__invalid-icon--warning"
        />
      {/if}
      <button
        type="button"
        aria-label={closeButtonLabelText}
        disabled={effectiveDisabled}
        class:bx--search-close={true}
        class:bx--search-close--hidden={readonly ||
          value === "" ||
          value == null ||
          (expandable && !expanded)}
        on:click
        on:click={() => {
          if (readonly) return;
          value = /** @type {T} */ ("");
          /** @type {HTMLInputElement} */ (ref).focus();
          dispatchSearch?.cancel();
          dispatch("clear");
        }}
      >
        <svelte:component
          this={Close}
          size={effectiveSize === "xl" ? 20 : 16}
        />
      </button>
      {#if isFluid && (showInvalid || showWarn)}
        <!-- Fluid: the message sits inside the field, under a divider, with
           the status icon beside it, as on the other fluid fields. -->
        <hr class:bx--search__divider={true} />
        {#if showInvalid}
          <div
            id={errorId}
            class:bx--form-requirement={true}
            role={invalidText ? "alert" : undefined}
          >
            {invalidText || ""}
          </div>
        {:else}
          <div id={warnId} class:bx--form-requirement={true}>
            {warnText || ""}
          </div>
        {/if}
      {/if}
    </div>
    {#if showHelper}
      <div
        id={helperId}
        class:bx--form__helper-text={true}
        class:bx--form__helper-text--disabled={effectiveDisabled}
      >
        {helperText}
      </div>
    {/if}
    {#if showInvalid && !isFluid && invalidText}
      <div id={errorId} class:bx--form-requirement={true} role="alert">
        {invalidText}
      </div>
    {/if}
    {#if showWarn && !isFluid && warnText}
      <div id={warnId} class:bx--form-requirement={true}>{warnText}</div>
    {/if}
  </SearchFrame>
{/if}

{#if expandable && !expanded && !hideTooltip && effectivePortalTooltip && !effectiveDisabled}
  <PortalTooltip
    anchor={magnifierButton}
    direction={tooltipPosition === "bottom" ? "bottom" : "top"}
    open={$tooltipOpen}
    text={magnifierLabel}
    on:mouseenter={tooltip.handleTooltipMouseenter}
    on:mouseleave={tooltip.handleTooltipMouseleave}
    on:cover={tooltip.handleTooltipCover}
  />
{/if}

<!-- Only while a shortcut is set, so a field without one leaves the binding,
     and with carbon-preprocess-svelte the parser, out of the app. -->
{#if hintShortcut && shortcutNode}
  <ShortcutBinding node={shortcutNode} {shortcut} run={runShortcut} />
{/if}
