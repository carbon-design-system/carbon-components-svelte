<script context="module">
  function defaultShouldFilter() {
    return true;
  }

  /**
   * Default typeahead filter: case-insensitive prefix match on the item's
   * displayed label.
   * @param {any} item
   * @param {string} inputValue
   * @param {(item: any) => string} getLabel
   * @returns {boolean}
   */
  function autocompleteCustomFilter(item, inputValue, getLabel) {
    if (inputValue.length === 0) {
      return true;
    }

    return String(getLabel(item) ?? "")
      .toLowerCase()
      .startsWith(inputValue.toLowerCase());
  }
</script>

<script>
  /** @restProps {input} */

  /**
   * @template {ComboBoxItem<any>} [Item=ComboBoxItem<any>]
   */

  /**
   * @template [Id=any]
   * @typedef {object} ComboBoxItem
   * @property {Id} id
   * @property {string} text
   * @property {boolean} [disabled] - Whether the item is disabled
   * @property {any} [icon] - Icon component shown left of the item text
   * @property {string} [group] - Group label. Items sharing a label render together under a non-selectable header, ungrouped items first and groups in order of first appearance. A group with no items matching the filter is hidden.
   * @property {string} [description] - Second line below the text. Not used with the default slot.
   * @property {string} [disabledReason] - Why the item can't be picked. Takes the place of `description` while the item is `disabled`, and is announced when the user tries to pick it.
   */

  /**
   * @event select - Dispatched when another item is selected, by the user or through `selectedId`. Clearing dispatches `clear` instead.
   * @type {object}
   * @property {Item["id"]} selectedId
   * @property {Item} selectedItem
   * @event {KeyboardEvent | MouseEvent | Event} clear - Dispatched when the user clears the field, with the DOM event.
   * @slot {{ item: Item; index: number; selected: boolean; highlighted: boolean; indices: number[]; }}
   * @slot {{ item: Item; index: number; selected: boolean; highlighted: boolean; }} icon
   * @slot {{ item: Item; index: number; selected: boolean; highlighted: boolean; }} iconEnd - Content at the end of each item. Replaces the checkmark on the selected item.
   * @deprecated use the `iconEnd` slot
   * @slot {{ item: Item; index: number; selected: boolean; highlighted: boolean; }} iconRight
   * @slot {{ group: string; items: ReadonlyArray<Item>; }} group
   * @slot {{ value: string; }} empty
   */

  /**
   * @event open - Dispatched when the menu opens, with what opened it.
   * @type {object}
   * @property {"click" | "keydown" | "input" | "focus" | "programmatic"} trigger
   */

  /**
   * @event close - Dispatched when Escape, an outside click or a choice closes the menu, not when you set `open` to `false`.
   * @type {object}
   * @property {"escape-key" | "outside-click" | "select"} trigger
   */

  /**
   * Dispatched with the typed text when the user chooses the "create" row (or
   * presses Enter on a novel query). Requires `allowCustomValue`. The consumer
   * owns appending the new option to `items`.
   * @event {string} create
   */

  /**
   * Dispatched when the menu is scrolled near the bottom (load-more signal).
   * Not the browser's native `scrollend` (scroll stopped).
   * @event {{ scrollTop: number; scrollHeight: number; clientHeight: number }} scrollend
   */

  /**
   * Set the combobox items.
   * @type {ReadonlyArray<Item>}
   */
  export let items = [];

  /**
   * Set an async source for the items, from `createAsyncSource` or
   * `createPagedSource`. While the menu is open, the typed text becomes the
   * source's query, its answer replaces `items`, and a pending request shows
   * the loading row. `items` shows while the source has no answer, such as
   * before the first query or below its `minLength`. With a paged source, the
   * menu asks for the next page when it is scrolled near the bottom.
   *
   * The selected item stays selected when a later answer does not hold it.
   * @type {import("../utils/async-source.js").AsyncSource<ReadonlyArray<Item>> | import("../utils/async-source.js").PagedSource<Item> | undefined}
   */
  export let source = undefined;

  /**
   * Override the display of a combobox item.
   * @type {(item: Item) => string}
   */
  export let itemToString = function itemToString(item) {
    return item.text ?? item.id;
  };

  /**
   * Set the selected item by value id.
   * Follows the field when the owning form resets.
   * @type {Item["id"] | undefined}
   * @bindable writable
   */
  export let selectedId = undefined;

  /**
   * Specify the selected combobox value.
   * Follows the field when the owning form resets.
   * @bindable writable
   */
  export let value = "";

  /**
   * Specify the direction of the combobox dropdown menu.
   * @type {"bottom" | "top"}
   */
  export let direction = "bottom";

  /**
   * Set the size of the combobox.
   * Inherits the parent `Form` size when unset.
   * Also accepts Carbon v11's `"md"` (the 40px default, which overrides a
   * `Form` size). `"lg"` and `"xl"` are both 48px.
   * @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  /** Set to `true` to disable the combobox */
  export let disabled = false;

  /** Specify the label text of the combobox */
  export let labelText = "";

  /** Set to `true` to visually hide the label text */
  export let hideLabel = false;

  /**
   * Set to `true` when the field stands for several objects whose values
   * differ. It shows `mixedText` in place of the selected item, submits
   * nothing, and `required` doesn't block it. No item is marked in the list,
   * and choosing any of them dispatches `select`, also the one in
   * `selectedId`. Leaving the field without a choice changes nothing.
   */
  export let mixed = false;

  /** Specify the text to show in the field while `mixed` */
  export let mixedText = "Mixed";

  /** Specify the placeholder text */
  export let placeholder = "";

  /** Specify the helper text */
  export let helperText = "";

  /** Specify the invalid state text */
  export let invalidText = "";

  /** Set to `true` to indicate an invalid state */
  export let invalid = false;

  /** Set to `true` to indicate a warning state */
  export let warn = false;

  /** Specify the warning state text */
  export let warnText = "";

  /**
   * Set to `true` to open the combobox menu dropdown.
   * @bindable writable
   */
  export let open = false;

  /**
   * Set to `true` to open the menu over the whole screen on a phone: a window
   * below 672px that is used with a finger. The label is the title, and the
   * keyboard opens with a press on the search.
   */
  export let fullScreen = false;

  /** With `fullScreen`, the text of the button that closes the menu */
  export let closeText = "Close";

  /** With `fullScreen`, the text of the button that clears the search */
  export let clearSearchText = "Clear search input";

  /** Set to `true` to use the read-only variant */
  export let readonly = false;

  /**
   * Specify the assistive text announced to screen readers when read-only.
   * Exposed because VoiceOver does not announce `aria-readonly`.
   */
  export let readonlyText = "Read-only";

  /**
   * Set to `true` to use the fluid variant.
   * Inherited from the parent `FluidForm` context,
   * so it does not need to be set when used inside `FluidForm`.
   */
  export let fluid = false;

  /**
   * Set to `true` to render condensed menu items in the fluid variant.
   * Menu items use the default height instead of the taller fluid height.
   * Only applies when the fluid variant is active.
   */
  export let condensed = false;

  /**
   * Set to `true` to allow custom values that are not in the items list.
   * By default, user-entered text is cleared when the combobox loses focus without selecting an item.
   * When enabled, custom text is preserved. A trailing "Create …" menu row is also shown for novel
   * queries (no case-insensitive `itemToString` match); listen to `create` to append a new option.
   */
  export let allowCustomValue = false;

  /**
   * @param {string} query
   * @returns {string}
   */
  function defaultCreateOptionText(query) {
    return `Create "${query}"`;
  }

  /**
   * Label for the trailing create row when `allowCustomValue` is enabled.
   * Pass a string for a fixed label, or a function of the current query.
   * @type {string | ((query: string) => string)}
   */
  export let createOptionText = defaultCreateOptionText;

  /**
   * Set to `true` to clear the input value when opening the dropdown.
   * This allows users to see all available items instead of only filtered results.
   * The original value is restored if the dropdown is closed without making a selection.
   */
  export let clearFilterOnOpen = false;

  /**
   * Set to `true` to select all text in the input when it receives focus (e.g. on tab or click).
   */
  export let selectTextOnFocus = false;

  /**
   * Set to `true` to reopen the dropdown menu after clearing the selection.
   * This allows users to immediately see all available items after clearing.
   */
  export let openOnClear = false;

  /**
   * Set to `true` to open the menu when the input receives focus from
   * outside the combo box, including a Modal's first focus. Focus the combo
   * box moves back to its input doesn't open it.
   */
  export let openOnFocus = false;

  /** Set to `true` to enable autocomplete with typeahead */
  export let typeahead = false;

  /**
   * Control whether the first matching item is automatically highlighted as the user types.
   * - `"none"`: No auto-highlighting (default). The user must use arrow keys to highlight items.
   * - `"first-match"`: Automatically highlight the first non-disabled filtered item on each input change.
   * @type {"none" | "first-match"}
   */
  export let autoHighlight = "none";

  /**
   * Determine if an item should be filtered given the current combobox value.
   * When `typeahead` is enabled and no custom function is provided,
   * the default case-insensitive prefix matching is used.
   * When a custom function is provided, it is used even with `typeahead`.
   * @type {(item: Item, value: string) => boolean}
   */
  export let shouldFilterItem = defaultShouldFilter;

  /**
   * Set the search that finds the items to offer for the typed text, such as
   * `matchWords`. It replaces `shouldFilterItem`. The first item it finds is
   * ready for Enter, and what it found is semibold.
   * `matchWords` finds words in any order, without case or accents, and
   * offers similar names when nothing fits.
   * @type {import("../utils/match-words.js").ItemSearch<Item> | undefined}
   */
  export let search = undefined;

  /**
   * Build the line above the options when `search` offers similar items only.
   * @type {(value: string) => string}
   */
  export let similarText = function similarText(value) {
    return `No match for "${value}". Similar:`;
  };

  /**
   * Set the ids of the items to show on top, under `recentText`, while
   * nothing is typed. The others follow under `allText` or their own group.
   * @type {ReadonlyArray<Item["id"]> | undefined}
   */
  export let recentIds = undefined;

  /** Specify the header above the items of `recentIds` */
  export let recentText = "Recent";

  /** Specify the header above the items that have no group and are not recent */
  export let allText = "All";

  /**
   * Set the filtering strategy used while the menu is open.
   * - `"remove"`: unmount non-matching options and recreate them when they
   *   match again.
   * - `"hide"`: keep all options mounted and hide non-matching ones with the
   *   `hidden` attribute.
   *
   * `"hide"` falls back to `"remove"` when virtualization is enabled, which
   * also keeps `wrapOptions` correct on a windowed list: a hidden option has no
   * rendered height, so measuring one would put a zero into offsets it does not
   * occupy. It also falls back when items are grouped, so a group whose items
   * all fail the filter loses its header.
   * @type {"remove" | "hide"}
   */
  export let filterMode = "remove";

  /**
   * Override the chevron icon label based on the open state.
   * Defaults to "Open menu" when closed and "Close menu" when open.
   * Unset, it uses `setTranslateContext`, then English.
   * @type {((id: import("../ListBox/ListBoxMenuIcon.svelte").ListBoxMenuIconTranslationId) => string) | undefined}
   */
  export let translateWithId = undefined;

  /**
   * Override the label of the clear button when the input has a selection.
   * Defaults to "Clear selected item" since a combo box can only have one selection.
   * Unset, it uses `setTranslateContext`, then English.
   * @type {((id: "clearSelection") => string) | undefined}
   */
  export let translateWithIdSelection = undefined;

  /**
   * ListBoxSelection asks a single selection only for "clearSelection": it
   * passes no count. Passed only when `translateWithIdSelection` is set.
   * @param {"clearAll" | "clearSelection"} id
   * @returns {string}
   */
  function translateSelectionId(id) {
    const translate = /** @type {(id: "clearSelection") => string} */ (
      translateWithIdSelection
    );
    return translate(/** @type {"clearSelection"} */ (id));
  }

  /**
   * Specify the assistive text announced through the status live region when
   * a selection is cleared via the clear button, the Escape key, or `clear()`.
   */
  export let selectionClearedText = "Selection cleared";

  /**
   * Build the assistive message announced through the status live region when
   * typing changes how many options match. Only used while a filter is active
   * (`typeahead` or a custom `shouldFilterItem`). `locale` is the one of
   * `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let filterResultsText = function filterResultsText(count, locale) {
    return count === 0
      ? "No results"
      : `${count.toLocaleString(locale)} result${count === 1 ? "" : "s"} available`;
  };

  /**
   * Specify the message shown in the menu when no items match the filter.
   * Pass a function to build it from the typed value.
   * Set to `""` to show no message; `filterResultsText` still announces
   * the result count.
   * @type {string | ((value: string) => string)}
   */
  export let emptyText = "No results";

  /** Specify the message shown in the menu when `source` fails */
  export let errorText = "Unable to load results";

  /** Set an id for the list box component */
  export let id = useId("combo-box");

  /**
   * Specify a name to submit `selectedId` with a form.
   * Mounts a hidden input whose value mirrors `selectedId`
   * (empty string when nothing is selected, or when the
   * selected item is disabled). Omitted from submission
   * when the combo box is disabled. Use `inputName` to
   * also submit the typed text.
   * @type {string | undefined}
   */
  export let name = undefined;

  /**
   * Specify a name attribute for the text input.
   * The typed or displayed text submits under this key.
   * @type {string | undefined}
   */
  export let inputName = undefined;

  /**
   * Specify the id of a form element outside the component to associate the
   * hidden `name` input and the text input with.
   * @type {string | undefined}
   */
  export let form = undefined;

  /**
   * Set to `true` to require a value. Sets `required` on the input, so a
   * wrapping `<form>` blocks submission while it is empty, and the field
   * shows its invalid state with `requiredInvalidText` instead of the
   * browser's error bubble.
   */
  export let required = false;

  /**
   * Specify the invalid state text shown when a required combo box blocks
   * submission. Cleared once the input has a value. `invalid` and
   * `invalidText` take precedence.
   */
  export let requiredInvalidText = "Select an item";

  /**
   * Obtain a reference to the input HTML element.
   * @bindable readonly
   * @type {null | HTMLInputElement}
   */
  export let ref = null;

  /**
   * Obtain a reference to the list HTML element.
   * @type {null | HTMLDivElement}
   * @bindable readonly
   */
  export let listRef = null;

  /**
   * Enable virtualization for large lists. Virtualization renders only the items currently visible in the viewport, improving performance for large lists.
   *
   * By default, virtualization is automatically enabled for lists with more than 100 items.
   *
   * Set `virtualize={false}` to explicitly disable virtualization, even for large lists.
   *
   * Set `virtualize={true}` to explicitly enable virtualization with default settings.
   *
   * Provide an object to customize virtualization behavior:
   * - `itemHeight` (default: size-based, or 64px for fluid unless `condensed`): Height of each item in pixels. Override when custom slots change row height. Under `wrapOptions`, heights are measured from the rendered options and this serves as the starting estimate for ones not yet measured.
   * - `containerHeight` (default: 300): The maximum height in pixels of the dropdown container.
   * - `overscan` (default: 3): The number of extra items to render above and below the viewport for smoother scrolling. Higher values may cause more flickering during very fast scrolling.
   * - `threshold` (default: 100): The minimum number of items required before virtualization activates. Lists with fewer items will render all items normally without virtualization.
   * - `maxItems` (default: undefined): The maximum number of items to render. When undefined, all visible items are rendered.
   * - `optimizeFastScroll` (default: false): Keep the rendered options in view during very fast scrolling, such as a scrollbar drag, instead of showing blank space until new options render. The options then follow the scroll a frame behind, and pause while the main thread is busy.
   * @type {undefined | boolean | { itemHeight?: number, containerHeight?: number, overscan?: number, threshold?: number, maxItems?: number, optimizeFastScroll?: boolean }}
   */
  export let virtualize = undefined;

  /**
   * Specify the maximum height of the menu. A number is pixels; a string
   * is any CSS length, such as `"20rem"` or `"50vh"`. The menu scrolls once
   * its options exceed it. Applies whether the menu renders in place, in a
   * portal or virtualized; a virtualized menu resolves a string to pixels
   * each time it opens, and a `containerHeight` on `virtualize` wins.
   * Defaults to the size-based height.
   * @type {number | string | undefined}
   */
  export let maxHeight = undefined;

  /**
   * Set to `true` to show a loading row after the options while the menu is
   * open, such as while fetching more items on `scrollend`. Marks the menu
   * `aria-busy` and hides the empty state; the options stay interactive.
   */
  export let loading = false;

  /** Specify the text of the loading row */
  export let loadingText = "Loading...";

  /**
   * Wait this many milliseconds after `loading` turns `true` before showing
   * the loading row. Once shown, it stays for at least 500 ms, so fast work
   * shows nothing and slow work never flashes. The menu sets `aria-busy` and
   * holds back the empty state as soon as `loading` is `true`.
   * Set to `0` to show it at once.
   */
  export let loadingDelay = 0;

  /**
   * Set to `true` to let an option's label wrap onto as many lines as it needs
   * instead of being truncated with an ellipsis.
   * @type {boolean}
   */
  export let wrapOptions = false;

  /**
   * Set to `true` to always render the menu in a portal, or `false` to
   * keep it in place. Left unset, the menu moves to a portal inside a
   * Modal, or when a box around it (`overflow` other than `visible`)
   * would cut it off.
   * @type {boolean | undefined}
   */
  export let portalMenu = undefined;

  /**
   * Animate the menu as it opens and closes. Set to `true` for Carbon's
   * slide at `fast02` (a fade at `fast02` when the menu is in a portal), to
   * params (e.g., `{ duration: "moderate01" }`) to customize it, or to
   * `{ fn }` to use another transition. The menu does not animate by default.
   * When `undefined`, the nearest `Motion` sets it through the `menu` role.
   * @type {import("../motion/resolve-transition.js").TransitionProp<import("../motion/transitions.js").SlideParams>}
   */
  export let transition = undefined;

  import {
    afterUpdate,
    createEventDispatcher,
    getContext,
    onMount,
    tick,
  } from "svelte";
  import { writable } from "svelte/store";
  import Decorator from "../AILabel/Decorator.svelte";
  import InlineLoading from "../InlineLoading/InlineLoading.svelte";
  import HighlightSlot from "../ListBox/HighlightSlot.svelte";
  import ListBox from "../ListBox/ListBox.svelte";
  import ListBoxMenu from "../ListBox/ListBoxMenu.svelte";
  import ListBoxMenuGroup from "../ListBox/ListBoxMenuGroup.svelte";
  import ListBoxMenuIcon from "../ListBox/ListBoxMenuIcon.svelte";
  import ListBoxMenuItem from "../ListBox/ListBoxMenuItem.svelte";
  import ListBoxMenuStatus from "../ListBox/ListBoxMenuStatus.svelte";
  import ListBoxOptionText from "../ListBox/ListBoxOptionText.svelte";
  import ListBoxSelection from "../ListBox/ListBoxSelection.svelte";
  import {
    fullScreen as fullScreenAction,
    isPhone,
    SHEET_TOP_HEIGHT,
    watchPhone,
  } from "../ListBox/full-screen.js";
  import {
    MENU_PAGE_STEP,
    shouldVirtualizeMenu,
  } from "../ListBox/list-box-utils.js";
  import {
    createGroupRows,
    isGroupHeader,
    orderByGroup,
    splitGroupRuns,
  } from "../ListBox/menu-groups.js";
  import {
    foundIndices,
    isItemGroup,
    pickRecent,
  } from "../ListBox/menu-search.js";
  import {
    applyPostClearOptions,
    createMenuCloseHandler,
    createMenuOpenHandler,
  } from "../ListBox/menu-status.js";
  import {
    createMenuWindow,
    scheduleHighlightScroll,
    unwindowedMenuState,
  } from "../ListBox/menu-window.js";
  import { createFocusOpener } from "../ListBox/open-on-focus.js";
  import {
    disabledReason,
    hasSecondLine,
    secondLine,
  } from "../ListBox/option-lines.js";
  import VirtualWindow from "../VirtualList/VirtualWindow.svelte";
  import {
    FORM_CONTEXT_KEY,
    FORM_SIZE_CONTEXT_KEY,
    MODAL_CONTEXT_KEY,
  } from "../constants/context-keys.js";
  import BuiltinCheckmark from "../icons/Checkmark.svelte";
  import BuiltinClose from "../icons/Close.svelte";
  import BuiltinIconSearch from "../icons/IconSearch.svelte";
  import BuiltinLocked from "../icons/Locked.svelte";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { createAnnouncerChannel } from "../utils/announcer.js";
  import { clampIndex } from "../utils/clamp-index.js";
  import { resolveCssLength, toCssLength } from "../utils/css-length.js";
  import { debounce } from "../utils/debounce.js";
  import { createLoadingIndicator } from "../utils/delayed-loading.js";
  import { dismiss } from "../utils/dismiss.js";
  import {
    buildFieldIds,
    joinDescribedBy,
    resolveStatusDescribedBy,
    resolveValidationVisibility,
  } from "../utils/field-status.js";
  import { fieldsetDisabled } from "../utils/fieldset-disabled.js";
  import { clippedBy } from "../utils/fit-align.js";
  import { formReset } from "../utils/form-reset.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { isOutsideClick } from "../utils/is-outside-click.js";
  import { createScrollEndTracker } from "../utils/is-scroll-near-end.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { menuSide } from "../utils/menu-placement.js";
  import { moveIndex } from "../utils/move-index.js";
  import { preserveFocusSelection } from "../utils/preserve-focus-selection.js";
  import { requiredInvalid } from "../utils/required-invalid.js";
  import { hasRtlLetters } from "../utils/rtl-letters.js";
  import { titleWhenTruncated } from "../utils/title-when-truncated.js";
  import { resetVirtualScrollOnClose } from "../utils/virtualize.js";

  const localeContext = getLocaleContext();

  const {
    Checkmark = BuiltinCheckmark,
    Close = BuiltinClose,
    Locked = BuiltinLocked,
    Search: IconSearch = BuiltinIconSearch,
    WarningAltFilled = BuiltinWarningAltFilled,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  // A disabled `<fieldset>` around the component disables it too.
  let inDisabledFieldset = false;
  $: effectiveDisabled = disabled || inDisabledFieldset;

  const dispatch = createEventDispatcher();
  const scrollEndTracker = createScrollEndTracker();
  const insideModal = getContext(MODAL_CONTEXT_KEY);
  const formContext = getContext(FORM_CONTEXT_KEY);
  /** @type {undefined | import("svelte/store").Readable<undefined | "xs" | "sm" | "md" | "xl">} */
  const formSize = getContext(FORM_SIZE_CONTEXT_KEY);
  // Read on each open: turning the phone doesn't change an open menu.
  $: sheet = open && fullScreen && isPhone();
  // While it is closed on a phone, the field takes focus without the keyboard.
  let phone = false;
  $: quiet = phone && fullScreen && !sheet;

  $: effectiveSize = sheet ? "xl" : (size ?? $formSize);

  /**
   * Starts active for a filled slot, so the server renders the AI surface.
   * `Decorator` clears it when no `AILabel` claims the slot.
   * @type {import("svelte/store").Writable<undefined | "active" | "revert">}
   */
  const aiLabelState = writable($$slots.decorator ? "active" : undefined);

  // Set for one open when the in-place menu turns out to be cut off by a
  // box around it (a scrolling panel, an `overflow: hidden` card): the menu
  // moves to a portal instead. Only when `portalMenu` is left unset.
  let portalWhenClipped = false;
  $: if (!open) portalWhenClipped = false;

  $: effectivePortalMenu =
    !sheet && (portalMenu ?? (!!insideModal || portalWhenClipped));

  // In place, the menu opens on `direction`'s side unless it doesn't fit
  // there and the other side has more room; a portalled menu flips itself.
  // Measured once per open, after the menu renders and before it paints.
  /** @type {"top" | "bottom" | null} */
  let measuredSide = null;
  $: placement = measuredSide ?? direction;
  $: if (open && !effectivePortalMenu && !sheet) {
    void direction;
    tick().then(placeMenu);
  } else {
    measuredSide = null;
  }

  async function placeMenu() {
    if (!(open && listRef && fieldRef)) return;
    const mayPortal = portalMenu === undefined;
    if (mayPortal && clippedBy(listRef)) {
      portalWhenClipped = true;
      return;
    }
    const side = menuSide(fieldRef, listRef, direction);
    if (side === placement) return;
    measuredSide = side;
    await tick();
    if (mayPortal && open && listRef && clippedBy(listRef)) {
      portalWhenClipped = true;
    }
  }

  /** Stable sentinel so the create row never collides with a real item id. */
  const CREATE_OPTION_ID = "__ccs-combo-box-create-option__";

  let fieldFocused = false;
  /** Set when a required, empty combo box blocked form submission. */
  let requiredError = false;
  /** @type {Item | undefined} */
  let selectedItem;
  /** @type {Item["id"] | null} */
  let prevSelectedId = null;
  let highlightedIndex = -1;
  let highlightOrigin = /** @type {"keyboard" | null} */ (null);
  let prevHighlightedIndex = -1;
  /**
   * The list `highlightedIndex` is a position in.
   * @type {ReadonlyArray<Item>}
   */
  let highlightItems = [];
  let valueBeforeOpen = "";
  let prevInputLength = 0;
  let listScrollTop = 0;
  let prevOpen = false;
  // Set by typing, until the menu closes. Before it, the text in the field can
  // be the name of the selected item, which is not a search.
  let typedSinceOpen = false;
  $: if (!open) typedSinceOpen = false;
  // Set after the first `afterUpdate`, so a combo box rendered open doesn't
  // take focus (and scroll the page to itself) when it mounts.
  let rendered = false;

  /** @type {null | HTMLDivElement} */
  let fieldRef = null;

  // Rows are items or group headers, told apart by the row index in the
  // template, so the window's row type is `any`.
  /** @type {import("../ListBox/menu-window.js").MenuWindowState<any>} */
  let menuState;

  // Created the first time the menu virtualizes. Until then the menu renders
  // every option and there is nothing to window or measure, so a menu that
  // never virtualizes never creates one.
  /** @type {null | import("../ListBox/menu-window.js").MenuWindow<any>} */
  let menuWindow = null;
  const createWindow = () =>
    createMenuWindow({
      getContainer: () => listRef,
      onScrollTop: (scrollTop) => {
        listScrollTop = scrollTop;
      },
      onState: (state) => {
        menuState = state;
      },
    });

  const buildGroupRows = /** @type {typeof createGroupRows<Item>} */ (
    createGroupRows
  )();

  // `openMenu(trigger)` opens a closed menu and records the cause, which
  // `syncOpenEvent` reports in `open` once the menu has rendered.
  const { openMenu, sync: syncOpenEvent } = createMenuOpenHandler({
    getOpen: () => open,
    setOpen: (v) => (open = v),
    dispatch,
  });

  // For `openOnFocus`: focus counts only when it arrives from outside,
  // the portalled menu included.
  const focusOpener = createFocusOpener(
    (node) => !!(fieldRef?.contains(node) || listRef?.contains(node)),
  );

  onMount(() => {
    const disconnect = status.connect();
    const disconnectFilter = filterStatus.connect();
    const stopWatching = watchPhone((matches) => (phone = matches));
    return () => {
      disconnect();
      disconnectFilter();
      stopWatching();
      announceFilterResults.cancel();
      menuWindow?.destroy();
      loadingIndicator.cancel();
    };
  });

  // `loading` takes effect at once for `aria-busy` and the empty state. Only
  // the indicator waits for `loadingDelay`; with no delay it follows `loading`
  // exactly.
  // Without a delay it reads `loading` itself, not the timer's callback, so
  // a build-time optimizer can follow it and drop the indicator an app never
  // shows.
  let delayedLoading = Boolean(loading);
  const loadingIndicator = createLoadingIndicator((shown) => {
    delayedLoading = shown;
  });
  // The typed text is the query. The source ignores a repeat, so opening the
  // menu asks for the current text once. A server render asks for nothing:
  // it would start a timer no one clears. This stays above `sourceState`: a
  // source that answers at once invalidates `$source` here, and Svelte 3 and 4
  // only re-run the reactive statements that come after.
  $: if (source && open && typeof window !== "undefined") source.set(value);
  $: sourceState = source ? $source : undefined;
  $: sourceFailed = sourceState?.status === "error";
  $: busy =
    loading ||
    sourceState?.status === "loading" ||
    (!!sourceState &&
      "loadingMore" in sourceState &&
      !!sourceState.loadingMore);
  $: loadingIndicator(busy, loadingDelay);
  $: showLoading = loadingDelay > 0 ? delayedLoading : Boolean(busy);

  $: statusDescribedById = resolveStatusDescribedBy({
    showInvalid,
    showWarn,
    helperText,
    warnText,
    isFluid,
    errorId,
    warnId,
    helperId,
    includeErrorId: false,
  });

  $: filterFn =
    typeahead && shouldFilterItem === defaultShouldFilter
      ? (item, inputValue) =>
          autocompleteCustomFilter(item, inputValue, itemToString)
      : shouldFilterItem;

  /**
   * Row position of the option at `index` in `filteredItems`. Group headers
   * are rows too, so the two differ once items are grouped.
   * @param {number} index
   * @returns {number}
   */
  function toRowIndex(index) {
    return groupRows && index >= 0 ? groupRows.rowIndexByItem[index] : index;
  }

  /**
   * @param {Event} event
   */
  function handleMenuScroll(event) {
    const target = /** @type {HTMLElement} */ (event.target);
    listScrollTop = target.scrollTop;
    menuWindow?.noteScroll(target.scrollTop);
    const detail = scrollEndTracker.observe({
      scrollTop: target.scrollTop,
      scrollHeight: target.scrollHeight,
      clientHeight: target.clientHeight,
      itemCount: filteredItems.length,
    });
    if (detail) {
      dispatch("scrollend", detail);
      if (source && "loadMore" in source) source.loadMore();
    }
  }

  /** @param {number} step */
  function change(step) {
    // Disabled options stay in the keyboard navigation sequence (APG:
    // "Focusability of disabled controls") so assistive-tech users can
    // discover them; the Enter handler and the option click handlers refuse
    // the actual selection.
    highlightedIndex = moveIndex(highlightedIndex, step, navigableCount);
    highlightOrigin = "keyboard";
  }

  /**
   * Dispatch `create` for the query and close the menu. Does not mutate
   * `items`; the consumer owns appending the new option.
   * @param {string} query
   */
  function commitCreate(query) {
    valueBeforeOpen = "";
    dispatch("create", query);
    close("select");
    highlightedIndex = -1;
    highlightOrigin = null;
  }

  /**
   * Move the highlight a page of options (PageUp/PageDown), stopping at the
   * ends instead of wrapping.
   * @param {1 | -1} direction
   */
  function changePage(direction) {
    highlightedIndex = clampIndex(
      highlightedIndex,
      direction * MENU_PAGE_STEP,
      navigableCount,
    );
    highlightOrigin = "keyboard";
  }

  /**
   * Keep the highlight on its option when another list replaces the one its
   * index is for. An option the new list leaves out loses the highlight.
   * @param {ReadonlyArray<Item>} items
   * @param {number} createIndex
   */
  function keepHighlight(items, createIndex) {
    const itemsBefore = highlightItems;
    highlightItems = items;
    if (highlightedIndex === -1) return;
    if (highlightedIndex >= itemsBefore.length) {
      highlightedIndex = createIndex;
    } else {
      const highlightedItemId = itemsBefore[highlightedIndex].id;
      if (items[highlightedIndex]?.id === highlightedItemId) return;
      highlightedIndex = items.findIndex(
        (item) => item.id === highlightedItemId,
      );
    }
    if (highlightedIndex === -1) highlightOrigin = null;
  }

  /**
   * @param {Item} item
   */
  function selectItem(item) {
    choose(item);
    close("select");
    valueBeforeOpen = "";
    value = itemToString(item);
  }

  /**
   * Select an item the user chose.
   * @param {Item} item
   */
  function choose(item) {
    selectedId = item.id;
    if (!mixed) return;
    prevSelectedId = item.id;
    dispatch("select", { selectedId, selectedItem: item });
    // The page turns `mixed` off, or the field shows `mixedText` again.
    tick().then(() => {
      if (mixed) value = "";
    });
  }

  /**
   * Id-to-position map for one `filteredItems` array. Held in a plain object
   * so building it while the template renders writes no component state.
   * @type {{ list: null | ReadonlyArray<Item>, byId: Map<Item["id"], number> }}
   */
  const filteredIndex = { list: null, byId: new Map() };

  /**
   * Position of an option among the filtered items. The id-to-position map is
   * built on first use for each filtered list rather than on every open, since
   * a virtualized menu knows the position of every option it mounts and never
   * asks. Taking the list as an argument keeps template callers reactive to it.
   * @param {ReadonlyArray<Item>} list
   * @param {Item["id"]} id
   * @returns {number | undefined}
   */
  function getFilteredIndex(list, id) {
    if (filteredIndex.list !== list) {
      filteredIndex.list = list;
      filteredIndex.byId = new Map(list.map((item, index) => [item.id, index]));
    }
    return filteredIndex.byId.get(id);
  }

  // Messages go to the page's shared live region, or into the dialog this
  // combo box is in. The result count has its own channel: closing the menu
  // drops it, but not the "Selection cleared" said as the menu closes.
  const status = createAnnouncerChannel(() => ref);
  const filterStatus = createAnnouncerChannel(() => ref);

  /**
   * Say why the item can't be picked, when the user tries to.
   * @param {Item} item
   */
  function sayReason(item) {
    const reason = $$slots.default ? undefined : disabledReason(item);
    if (reason) status.announce(reason);
  }

  /**
   * @param {Item} item
   * @param {Event} event
   */
  function pickItem(item, event) {
    if (item.disabled) {
      sayReason(item);
      event.stopPropagation();
      return;
    }
    selectItem(item);
  }

  /**
   * Keep focus on the field so screen readers don't re-announce it on every
   * option click.
   * @param {MouseEvent} event
   */
  function keepFieldFocus(event) {
    event.preventDefault();
  }

  /** Filter result count last announced; null when the menu is closed so reopening announces again. */
  /** @type {number | null} */
  let announcedFilterCount = null;

  /** @type {string} */
  let announcedSimilar = "";

  const announceFilterResults = debounce(
    /**
     * @param {number} count
     * @param {string} similar
     */
    (count, similar) => {
      if (count === announcedFilterCount && similar === announcedSimilar) {
        return;
      }
      announcedFilterCount = count;
      announcedSimilar = similar;
      const message = filterResultsText(count, $localeContext.locale);
      filterStatus.announce(similar ? `${similar} ${message}` : message);
    },
    800,
  );

  /**
   * Clear the combo box programmatically.
   * By default, focuses the combo box after clearing. Set `options.focus` to `false` to prevent focusing.
   * Set `options.open` to `true` to keep the dropdown open after clearing.
   * @type {(options?: { focus?: boolean; open?: boolean; }) => Promise<void>}
   * @example
   * ```svelte
   * <ComboBox bind:this={comboBox} items={items} />
   * <button on:click={() => comboBox.clear()}>Clear</button>
   * <button on:click={() => comboBox.clear({ focus: false })}>Clear (No Focus)</button>
   * ```
   */
  export async function clear(options = {}) {
    await resetSelection(options, true);
  }

  /**
   * Shared by `clear()` and Escape. Escape runs this even with nothing
   * selected, so it announces only when a selection existed. The clear button
   * cannot gate that way: a controlled consumer may reset `selectedId` in its
   * own `on:clear` handler before this runs.
   * @param {{ focus?: boolean; open?: boolean }} options
   * @param {boolean} announce
   */
  async function resetSelection(options, announce) {
    if (readonly) return;
    prevSelectedId = null;
    highlightedIndex = -1;
    highlightOrigin = null;
    selectedId = undefined;
    selectedItem = undefined;
    open = false;
    value = "";
    if (announce) status.announce(selectionClearedText);
    // Ensure binding updates are complete before focusing.
    await applyPostClearOptions(
      options,
      (v) => (open = v),
      () => ref,
    );
  }

  // A form reset restores the input's real default — empty unless this
  // ComboBox was server-rendered — without an input/change event. Resolve
  // `selectedId` from the restored text the same way Enter/Tab typed-match
  // commits do, and fire no `select`/`clear`.
  //
  // Read `defaultValue`, not `value`: `afterUpdate`'s restore-on-close block
  // derives `value` from the (still stale, at this point) `selectedItem` and
  // can overwrite `ref.value` before this callback runs. `defaultValue` is
  // never written to by this component, so it cannot be caught in that race.
  function handleFormReset() {
    if (!ref) return;
    if (mixed) {
      value = "";
      ref.value = "";
      return;
    }
    const nextValue = ref.defaultValue;
    const matchedItem = findExactMatch(options, nextValue);
    const nextSelectedId = matchedItem ? matchedItem.id : undefined;
    // Pre-sync `prevSelectedId` so the reactive `selectedId` block treats
    // this as already seen and does not dispatch `select`; a reset fires no
    // events.
    prevSelectedId = nextSelectedId;
    selectedId = nextSelectedId;
    selectedItem = matchedItem;
    value = nextValue;
    // Write the DOM even when `value` did not change: `afterUpdate`'s
    // restore-on-close block may have left stale text on the input.
    ref.value = nextValue;
  }

  let prevMixed = mixed;

  afterUpdate(() => {
    if (mixed !== prevMixed) {
      prevMixed = mixed;
      valueBeforeOpen = "";
      if (mixed) value = "";
      else if (selectedItem) value = itemToString(selectedItem);
    }
    syncOpenEvent();
    const wasJustOpened = open && !prevOpen;
    prevHighlightedIndex = scheduleHighlightScroll({
      open,
      shouldVirtualize,
      highlightedIndex: toRowIndex(highlightedIndex),
      prevHighlightedIndex,
      listRef,
      menuWindow,
    });

    if (wasJustOpened && shownId !== undefined && selectedItem) {
      const selectedIndex = filteredItems.findIndex(
        (item) => item.id === selectedId,
      );
      if (selectedIndex >= 0) {
        // Set highlighted index to selected item so keyboard nav starts there
        highlightedIndex = selectedIndex;
        highlightOrigin = "keyboard";
        prevHighlightedIndex = toRowIndex(selectedIndex);
      }
    }

    if (wasJustOpened && shouldVirtualize && listRef) {
      tick().then(() => {
        if (!listRef) return;
        const selectedIndex =
          shownId !== undefined && selectedItem
            ? filteredItems.findIndex((item) => item.id === selectedId)
            : -1;
        const row = toRowIndex(selectedIndex);
        // Keep the group header in view above the first option of a group.
        menuWindow?.scrollIntoView(
          groupRows?.itemIndexByRow[row - 1] === -1 ? row - 1 : row,
          "top",
        );
      });
    }
    prevOpen = open;

    menuWindow?.sync();

    if (wasJustOpened && rendered && !sheet)
      /** @type {HTMLInputElement} */ (ref).focus();
    rendered = true;

    if (open) {
      if (
        (clearFilterOnOpen || sheet) &&
        !typedSinceOpen &&
        value &&
        selectedItem &&
        !valueBeforeOpen
      ) {
        valueBeforeOpen = value;
        value = "";
      }
    } else {
      if (shouldVirtualize) {
        listScrollTop = resetVirtualScrollOnClose();
      }
      scrollEndTracker.reset();
      menuWindow?.reset();
      highlightedIndex = -1;
      highlightOrigin = null;
      prevHighlightedIndex = -1;
      if (selectedItem) {
        // Restore the value if it was cleared on open and no new selection was made.
        // This must happen regardless of focus state to handle cases like closing via chevron.
        if (valueBeforeOpen) {
          value = valueBeforeOpen;
          valueBeforeOpen = "";
        } else if (!inputHasFocus()) {
          restoreValue(itemToString(selectedItem));
        }
      } else if (!inputHasFocus() && (mixed || !allowCustomValue)) {
        restoreValue("");
      }
    }
  });

  /** @param {string} text */
  function restoreValue(text) {
    if (value !== text) value = text;
  }

  $: shownId = mixed ? undefined : selectedId;
  $: if (shownId === undefined) {
    // Going from one object to several isn't a choice.
    prevSelectedId = selectedId;
    selectedItem = undefined;
  } else {
    // Re-resolve selectedItem when items changes but selectedId does not.
    // A source's answer to the next query may not hold the selected item.
    const resolvedItem =
      itemsById.get(selectedId) ??
      (source && selectedItem?.id === selectedId ? selectedItem : undefined);
    if (prevSelectedId !== selectedId) {
      const isInitialRender = prevSelectedId === null;
      prevSelectedId = selectedId;
      selectedItem = resolvedItem;
      if (!isInitialRender) {
        dispatch("select", { selectedId, selectedItem });
      }
    } else if (resolvedItem !== selectedItem) {
      selectedItem = resolvedItem;
    }
  }

  // The server render and the first client paint show the selected item's
  // text. `afterUpdate` fills `value` only after mount, which left the input
  // empty in server HTML and until a lazily hydrated island hydrated. Plain
  // top-level code runs once: as a `$:` block, Svelte 3 and 4 re-evaluated it
  // on every keystroke and re-rendered the options.
  if (mixed) {
    value = "";
  } else if (!value && selectedId !== undefined) {
    const initialItem = items.find((item) => item.id === selectedId);
    if (initialItem) value = itemToString(initialItem);
  }

  // The items on offer: the source's answer when it has one. A failed source
  // offers none, so the error row stands alone.
  $: options = sourceState
    ? sourceFailed
      ? []
      : (sourceState.data ?? items)
    : items;
  $: itemsById = new Map(options.map((item) => [item.id, item]));
  // Mirrors native `<select><option value>`: a disabled selection is not a
  // successful control, so it serializes as empty like nothing being selected.
  $: hiddenInputValue =
    selectedId === undefined || selectedItem?.disabled ? "" : selectedId;
  $: ariaLabel = $$props["aria-label"] ?? (labelText || "Choose an item");
  $: menuId = `menu-${id}`;
  $: comboId = `combo-${id}`;
  $: ({ helperId, errorId, warnId, readonlyId } = buildFieldIds(id));
  // Invalid/warn states are suppressed when the combo box is disabled or read-only.
  $: if (!required || mixed || value !== "") requiredError = false;
  $: shownInvalidText =
    requiredError && !invalid ? requiredInvalidText : invalidText;
  $: ({ showInvalid, showWarn } = resolveValidationVisibility({
    invalid: invalid || requiredError,
    warn,
    disabled: effectiveDisabled,
    readonly,
  }));
  // A ComboBox that turns disabled or read-only while open closes its menu,
  // so no option stays clickable. Closing here is not a dismissal, so
  // `close` does not fire.
  $: if ((effectiveDisabled || readonly) && open) open = false;
  $: isFluid = !sheet && (fluid || !!formContext?.isFluid);
  $: showFieldFocus = isFluid && (fieldFocused || open);
  // Neutral = default fluid state, i.e. none of the other wrapper modifiers apply.
  $: fluidNeutral =
    isFluid && !showInvalid && !showWarn && !effectiveDisabled && !readonly;
  // Hoverable = disabled/readonly do not suppress the invalid/warning hover
  // tint. showInvalid/showWarn already exclude both, so this only matters
  // for readability of the selector it replaces.
  $: fluidHoverable = isFluid && !effectiveDisabled && !readonly;
  // Fluid (non-condensed) menu items are 64px tall (see css/_fluid-list-box.scss).
  // Portaled menus render outside the fluid wrapper, so they keep default heights.
  $: hasFluidMenuItems = isFluid && !condensed && !effectivePortalMenu;
  $: shouldVirtualize = shouldVirtualizeMenu({ items: options, virtualize });
  $: twoLine = !$$slots.default && hasSecondLine(options);
  $: grouped = options.some((item) => !!item.group);
  // Each group is contiguous: ungrouped items first, then groups in order of
  // first appearance. Highlight indexes point into this order.
  $: orderedItems = grouped
    ? orderByGroup(options, (item) => item.group)
    : options;
  // Sections the menu makes have headers as well, and move options.
  $: sectioned = grouped || !!search || !!recentIds?.length;
  $: hideMode = filterMode === "hide" && !shouldVirtualize && !sectioned;
  $: query =
    !typedSinceOpen &&
    selectedItem &&
    value === itemToString(selectedItem) &&
    (search || filterFn === defaultShouldFilter)
      ? ""
      : trimmedQuery;
  /** @type {import("../utils/match-words.js").ItemSearchResult<Item> | null} */
  let found = null;
  $: found =
    search && open && query !== ""
      ? search(options, query, { itemToString })
      : null;
  $: similarMessage = found?.similar ? similarText(query) : "";
  /** @type {Set<Item> | null} */
  let recent = null;
  $: recent = open && query === "" ? pickRecent(orderedItems, recentIds) : null;
  // The default `shouldFilterItem` keeps every item whatever is typed, so the
  // open menu reuses `orderedItems` rather than copying all of them on each
  // open, and `filterValue` stays put while typing so the list is not rebuilt
  // per key.
  $: filterValue = filterFn === defaultShouldFilter ? "" : value;
  $: matchingItems =
    search || filterFn === defaultShouldFilter
      ? orderedItems
      : open
        ? orderedItems.filter((item) => filterFn(item, filterValue))
        : [];
  $: filteredItems = open
    ? found
      ? grouped && !found.similar
        ? orderByGroup(found.items, (item) => item.group)
        : found.items
      : recent
        ? [...recent, ...matchingItems.filter((item) => !recent?.has(item))]
        : matchingItems
    : [];
  $: menuItems = hideMode && open ? options : filteredItems;
  // Group headers render as rows of their own, so the menu window indexes
  // rows, not items. `toRowIndex` maps between the two. Built from the
  // filtered items, so a group with no matches has no header.
  $: groupRows =
    open && (grouped || similarMessage || recent)
      ? buildGroupRows(menuItems, (item) => {
          if (similarMessage) return similarMessage;
          if (recent?.has(item)) return recentText;
          return item.group || (recent ? allText : undefined);
        })
      : null;
  $: menuRows = groupRows ? groupRows.rows : menuItems;
  $: scrollEndTracker.noteItemCount(filteredItems.length);
  // The default `shouldFilterItem` keeps every item, so only announce while a
  // filter can actually narrow the list.
  // Nobody listens to a server render, and its debounce timer would never end.
  $: sourceSettled =
    typeof window !== "undefined" &&
    sourceState?.status === "success" &&
    !sourceState.stale;
  $: if (
    open &&
    (sourceSettled ||
      (search
        ? query !== ""
        : value.length > 0 && filterFn !== defaultShouldFilter))
  ) {
    announceFilterResults(
      filteredItems.length + (showCreateOption ? 1 : 0),
      similarMessage,
    );
  } else {
    announceFilterResults.cancel();
  }
  $: if (!open) {
    announcedFilterCount = null;
    filterStatus.clear();
  }
  $: hasNoMatches =
    open && !busy && !sourceFailed && filteredItems.length === 0;
  $: emptyMessage = hasNoMatches
    ? typeof emptyText === "function"
      ? emptyText(value)
      : emptyText
    : "";
  $: trimmedQuery = typeof value === "string" ? value.trim() : "";
  // The create row shows for a novel query: no item's label equals it
  // (case-insensitive), matching the equality Enter uses to select. Partial
  // matches may remain.
  $: showCreateOption =
    allowCustomValue &&
    open &&
    trimmedQuery.length > 0 &&
    !options.some((item) =>
      labelMatchesInput(item, trimmedQuery, itemToString),
    );
  $: createOptionIndex = showCreateOption ? filteredItems.length : -1;
  $: keepHighlight(filteredItems, createOptionIndex);
  $: createOptionLabel =
    typeof createOptionText === "function"
      ? createOptionText(trimmedQuery)
      : createOptionText;
  // Options the highlight can reach, counting the trailing create row.
  $: navigableCount = showCreateOption
    ? filteredItems.length + 1
    : filteredItems?.length
      ? filteredItems.length
      : orderedItems.length;
  // The create row is an option too, so it counts toward the set size.
  $: optionSetSize = filteredItems.length + (showCreateOption ? 1 : 0);
  // A row after the options, not an option, so arrow keys never reach it. The
  // create row takes its place when it shows.
  $: showEmpty =
    hasNoMatches && !showCreateOption && ($$slots.empty || emptyMessage !== "");
  $: highlightedId =
    showCreateOption && highlightedIndex === createOptionIndex
      ? `${id}-${CREATE_OPTION_ID}`
      : filteredItems[highlightedIndex] == null
        ? undefined
        : `${id}-${filteredItems[highlightedIndex].id}`;

  // Windowing needs the viewport in pixels. A string resolves on each open,
  // so a viewport length follows the window between opens.
  $: maxHeightPx = sheet
    ? window.innerHeight - SHEET_TOP_HEIGHT
    : typeof maxHeight === "number"
      ? maxHeight
      : open && shouldVirtualize
        ? resolveCssLength(maxHeight)
        : undefined;
  $: if (shouldVirtualize && !menuWindow) menuWindow = createWindow();
  $: menuState = menuWindow
    ? menuWindow.update({
        items: menuRows,
        getKey: (row) => row.id,
        shouldVirtualize,
        virtualize,
        // A header is not as tall as an option, so a grouped menu measures its
        // rows the way a menu of wrapped options does.
        wrapOptions: wrapOptions || sectioned,
        size: effectiveSize,
        fluid: hasFluidMenuItems,
        twoLine,
        scrollTop: listScrollTop,
        containerHeight: maxHeightPx,
      })
    : unwindowedMenuState(menuRows, effectiveSize, twoLine);
  $: ({
    itemsToRender,
    isVirtualized,
    startIndex,
    offsetY,
    totalHeight,
    menuMaxHeight,
    isWindowed,
    isMeasured,
    isPinned,
  } = menuState);
  // Each group's rendered rows sit inside one `role="group"` element.
  $: menuRuns = splitGroupRuns(
    itemsToRender,
    isVirtualized ? startIndex : 0,
    groupRows,
  );

  $: if (typeahead) {
    const topItem = filteredItems.find((item) => !item.disabled);
    const topItemText = topItem ? itemToString(topItem) : "";
    // Inline completion only makes sense when the top match starts with the
    // typed text. A custom (fuzzy/contains) filter can surface items that do
    // not, where appending the untyped tail would produce a nonsense value
    // (typing "api" against "Apricot" yields "apiicot"). Skip it in that case.
    const isPrefixMatch = topItemText
      .toLowerCase()
      .startsWith(value.toLowerCase());
    const showNewSuggestion =
      value.length > prevInputLength &&
      filteredItems.length > 0 &&
      isPrefixMatch;

    prevInputLength = value.length;

    if (ref && showNewSuggestion) {
      const suggestion = topItemText.slice(value.length);
      const selectionStart = value.length;
      const selectionEnd = selectionStart + suggestion.length;

      tick().then(() => {
        /** @type {HTMLInputElement} */ (ref).value = value + suggestion;
        /** @type {HTMLInputElement} */ (ref).setSelectionRange(
          selectionStart,
          selectionEnd,
        );
      });
    }
  }

  $: highlightFirst = !!search || autoHighlight === "first-match";
  $: if (
    highlightFirst &&
    open &&
    (search ? query : value).length > 0 &&
    filteredItems.length > 0 &&
    // Enter creates the typed value rather than take a similar one.
    !(similarMessage && showCreateOption)
  ) {
    const lowerValue = value.toLowerCase();
    const firstEnabledIndex = filteredItems.findIndex(
      (item) =>
        !item.disabled &&
        (search ||
          filterFn !== defaultShouldFilter ||
          itemToString(item).toLowerCase().includes(lowerValue)),
    );
    highlightedIndex = firstEnabledIndex >= 0 ? firstEnabledIndex : -1;
    highlightOrigin = firstEnabledIndex >= 0 ? "keyboard" : null;
  } else if (
    highlightFirst &&
    open &&
    ((search ? query : value).length === 0 ||
      filteredItems.length === 0 ||
      similarMessage)
  ) {
    highlightedIndex = -1;
    highlightOrigin = null;
  }

  $: comboBoxListBoxClass = [
    "bx--combo-box",
    $aiLabelState === "active" && "bx--list-box--ai-label",
    // A clear button shows by the chevron.
    value && !mixed && "bx--list-box--clearable",
    placement === "top" && "bx--list-box--up",
    showWarn && "bx--combo-box--warning",
    readonly && "bx--combo-box--readonly",
    // Thins the input's focus ring while an option holds the highlight.
    open && highlightedId && "bx--list-box--option-highlighted",
  ]
    .filter(Boolean)
    .join(" ");

  /**
   * Whether an item's displayed label equals the typed text, ignoring case.
   * Compares `itemToString(item)`, the same string the input and option show.
   * @param {Item} item
   * @param {string | undefined} inputValue
   * @param {typeof itemToString} toText
   * @returns {boolean}
   */
  function labelMatchesInput(item, inputValue, toText) {
    return (
      String(toText(item) ?? "").toLowerCase() ===
      (inputValue ?? "").toLowerCase()
    );
  }

  /**
   * The first enabled item in `list` whose label equals the typed text,
   * ignoring case.
   * @param {ReadonlyArray<Item>} list
   * @param {string | undefined} inputValue
   * @returns {Item | undefined}
   */
  function findExactMatch(list, inputValue) {
    return list.find(
      (item) =>
        !item.disabled && labelMatchesInput(item, inputValue, itemToString),
    );
  }

  /**
   * Select `item` when focus leaves the field. Selecting normalizes the value
   * to the item's casing and fires `select` reactively.
   * @param {Item} item
   * @returns {true}
   */
  function commitOnLeave(item) {
    valueBeforeOpen = "";
    value = itemToString(item);
    choose(item);
    return true;
  }

  /**
   * Commit the highlighted typeahead suggestion when focus leaves the field.
   * Callers fall back to `commitExactMatch` for the autocompleted value.
   * Returns `true` when an item was committed.
   * @returns {boolean}
   */
  function acceptTypeaheadSuggestion() {
    if (!typeahead) return false;
    const item =
      highlightedIndex > -1 ? filteredItems[highlightedIndex] : undefined;
    if (!item || item.disabled) return false;
    return commitOnLeave(item);
  }

  /**
   * Select the enabled item whose label is an exact case-insensitive match
   * of the input, as Enter does, so text the user typed or the browser
   * autofilled is not thrown away when focus leaves the field. Text that
   * already names the selected item commits nothing.
   * Returns `true` when an item was committed.
   * @returns {boolean}
   */
  function commitExactMatch() {
    const text = ref?.value ?? value;
    if (mixed && text === "") return false;
    const item = findExactMatch(filteredItems, text);
    if (!item || item.id === shownId) return false;
    return commitOnLeave(item);
  }

  /**
   * Whether the input has focus.
   * @returns {boolean}
   */
  function inputHasFocus() {
    return document.activeElement === ref;
  }

  /**
   * Select the keyboard-highlighted item the same way Enter does.
   * Without this, Tab discards the highlight instead of selecting it.
   * @returns {boolean} Whether an item was committed.
   */
  function commitHighlightedItem() {
    const item = filteredItems[highlightedIndex];
    if (
      open &&
      highlightOrigin === "keyboard" &&
      highlightedIndex > -1 &&
      item &&
      !item.disabled &&
      item.id !== shownId
    ) {
      return commitOnLeave(item);
    }
    return false;
  }

  /**
   * Restore the selected item's label, or clear a non-matching custom value.
   * The Tab handler calls this itself. Tab moves focus after `close()`
   * flips `open`, so the `afterUpdate` open watcher can still see the
   * input as focused and skip the restore.
   */
  function normalizeValue() {
    // Read `selectedId` from `itemsById`, not the reactive `selectedItem`.
    // A handler earlier in this same event may have just set `selectedId`,
    // and the `$:` block that derives `selectedItem` has not re-run yet.
    const currentSelectedItem =
      mixed || selectedId === undefined ? undefined : itemsById.get(selectedId);
    if (currentSelectedItem) {
      value = itemToString(currentSelectedItem);
    } else if (mixed || !allowCustomValue) {
      value = "";
    }
  }

  /**
   * Close the dropdown and surface the dismissal cause.
   * Guarded on `open` so redundant assignments don't double-fire the event.
   * @type {(trigger: "escape-key" | "outside-click" | "select") => void}
   */
  const close = createMenuCloseHandler({
    getOpen: () => open,
    setOpen: (v) => (open = v),
    dispatch,
  });

  /** @param {Event} event */
  function handleOutsideClick(event) {
    // The menu counts as inside even when not portaled: a click on a group
    // header lands in it without closing the menu itself.
    if (open && isOutsideClick(event, [ref, listRef])) {
      // Commit the inline suggestion or an exact match on click-away so it
      // matches Tab. The dismissal cause is still the outside click; `select`
      // fires reactively.
      acceptTypeaheadSuggestion() || commitExactMatch();
      close("outside-click");
    }
  }

  // A consumer class and style go on the root, so a margin moves the whole
  // field. The other rest props go on the input. The class falls back to "",
  // since Svelte 3 and 4 render an unset class as "undefined" on the server.
  $: ({ class: rootClass, style: rootStyle, ...controlProps } = $$restProps);
</script>

<div
  use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
  class:bx--list-box__wrapper={true}
  class:bx--list-box__wrapper--fluid={isFluid}
  class:bx--list-box__wrapper--fluid--neutral={fluidNeutral}
  class:bx--list-box__wrapper--fluid--hoverable={fluidHoverable}
  class:bx--list-box__wrapper--fluid--invalid={isFluid && showInvalid}
  class:bx--list-box__wrapper--fluid--warning={isFluid && showWarn}
  class:bx--list-box__wrapper--fluid--disabled={isFluid && effectiveDisabled}
  class:bx--list-box__wrapper--fluid--readonly={isFluid && readonly}
  class:bx--list-box__wrapper--fluid--condensed={isFluid && condensed}
  class:bx--list-box__wrapper--sheet={sheet}
  class={rootClass ?? ""}
  style={rootStyle}
  use:dismiss={{
    enabled: open && !sheet,
    type: "click",
    handler: handleOutsideClick,
  }}
  use:fullScreenAction={{
    enabled: sheet,
    onClose: () => close("outside-click"),
    keepFocus: typedSinceOpen,
    getFocusTarget: () => ref,
  }}
>
  {#if labelText || $$slots.labelChildren}
    <label
      for={id}
      class:bx--label={true}
      class:bx--label--disabled={effectiveDisabled}
      class:bx--visually-hidden={hideLabel && !sheet}
      class:bx--label--slotted={isFluid && $$slots.labelChildren}
      use:titleWhenTruncated={{ enabled: isFluid && !$$slots.labelChildren }}
    >
      <slot name="labelChildren">{labelText}</slot>
    </label>
  {/if}
  {#if name && !mixed}
    <input
      type="hidden"
      {name}
      value={hiddenInputValue}
      disabled={effectiveDisabled}
      {form}
    />
  {/if}
  {#if sheet}
    <button
      type="button"
      aria-label={closeText}
      class:bx--list-box__sheet-close={true}
      on:click={() => close("outside-click")}
    >
      <Close size={20} />
    </button>
  {/if}
  <ListBox
    class={comboBoxListBoxClass}
    id={comboId}
    disabled={effectiveDisabled}
    invalid={showInvalid}
    {open}
    size={effectiveSize}
    warn={showWarn}
  >
    {#if $$slots.decorator}
      <Decorator
        class="bx--field-decorator bx--list-box__inner-wrapper--decorator"
        size={effectiveSize}
        state={aiLabelState}
      >
        <slot name="decorator" />
      </Decorator>
    {/if}
    <div
      style={isFluid ? undefined : "display: contents"}
      class:bx--list-box__field--wrapper={isFluid}
      class:bx--list-box__field--wrapper--input-focused={showFieldFocus}
    >
      <!-- svelte-ignore a11y-no-static-element-interactions -->
      <div
        bind:this={fieldRef}
        class:bx--list-box__field={true}
        on:mousedown={(event) => {
          if (quiet) event.preventDefault();
        }}
      >
        {#if sheet}
          <IconSearch size={20} class="bx--list-box__sheet-search" />
        {/if}
        <input
          bind:this={ref}
          use:preserveFocusSelection={selectTextOnFocus && !effectiveDisabled}
          bind:value
          use:formReset={handleFormReset}
          use:requiredInvalid={{
            enabled: required,
            onChange: (missing) => (requiredError = missing),
          }}
          type="text"
          role="combobox"
          tabindex="0"
          autocomplete="off"
          aria-autocomplete={typeahead ? "both" : "list"}
          aria-haspopup="listbox"
          aria-expanded={open ? "true" : "false"}
          aria-activedescendant={highlightedId ?? ""}
          aria-disabled={effectiveDisabled ? "true" : undefined}
          aria-readonly={readonly ? "true" : undefined}
          aria-controls={open ? menuId : undefined}
          aria-invalid={showInvalid ? "true" : undefined}
          aria-errormessage={showInvalid && shownInvalidText
            ? errorId
            : undefined}
          disabled={effectiveDisabled}
          {readonly}
          placeholder={mixed ? mixedText : placeholder}
          {id}
          name={mixed ? undefined : inputName}
          {form}
          required={required && !mixed}
          {...controlProps}
          inputmode={quiet ? "none" : controlProps.inputmode}
          aria-describedby={joinDescribedBy(
            readonly ? readonlyId : null,
            statusDescribedById,
            $$restProps["aria-describedby"],
          )}
          class:bx--text-input={true}
          class:bx--text-input--empty={value === ""}
          on:click={() => {
            if (effectiveDisabled || readonly) return;
            openMenu("click");
          }}
          on:input|capture={(event) => {
            // Autofill picked from another field fills this one without
            // focusing it. Select an exact match here, in the capture phase,
            // so the selection lands before `bind:value` triggers the
            // unfocused-close reset in `afterUpdate`. Without a match, drop
            // any old selection so that reset cannot restore its label over
            // the filled text.
            if (effectiveDisabled || readonly || inputHasFocus()) return;
            const hadSelection = shownId !== undefined;
            const match = findExactMatch(
              options,
              /** @type {HTMLInputElement} */ (event.target).value,
            );
            if (mixed) {
              if (match) choose(match);
              return;
            }
            selectedId = match?.id;
            // A match fires `select` reactively. Dropping a selection is a
            // clear, like Escape and the clear button.
            if (hadSelection && selectedId === undefined) {
              dispatch("clear", event);
            }
          }}
          on:input
          on:input={(event) => {
            // An unfocused fill leaves the menu and focus alone.
            if (!inputHasFocus()) return;

            typedSinceOpen = true;

            if (
              !open &&
              /** @type {HTMLInputElement} */ (event.target).value.length > 0
            ) {
              openMenu("input");
            }

            // Other options match the new text, so the menu shows the first
            // ones. The default filter keeps every option, and its place.
            if (
              open &&
              listRef &&
              (source || filterFn !== defaultShouldFilter)
            ) {
              listScrollTop = 0;
              listRef.scrollTop = 0;
              // Brings a highlight that is past the top back into view.
              prevHighlightedIndex = -1;
            }

            if (!value.length) {
              // Skip `clear()`. It drops `selectedId`, so a later unmatched blur
              // has nothing to restore.
              highlightedIndex = -1;
              highlightOrigin = null;
              openMenu("input");
            }
          }}
          on:keydown
          on:keydown={(event) => {
            // ListBox decides whether Escape propagates, unless Escape clears
            // a value below.
            if (event.key !== "Escape") event.stopPropagation();
            // Keys that belong to an IME composition (Enter commits, Escape
            // cancels, arrows pick a candidate) are not menu keys.
            if (isImeComposition(event)) return;
            if (readonly) return;
            if (
              event.key === "Enter" ||
              event.key === "ArrowDown" ||
              event.key === "ArrowUp"
            ) {
              event.preventDefault();
            }
            if (event.key === "Enter") {
              // Enter on a highlighted disabled option -> the menu stays open.
              if (
                open &&
                highlightOrigin === "keyboard" &&
                highlightedIndex > -1 &&
                filteredItems[highlightedIndex]?.disabled
              ) {
                sayReason(filteredItems[highlightedIndex]);
                return;
              }
              if (showCreateOption && highlightedIndex === createOptionIndex) {
                commitCreate((ref?.value ?? value).trim());
                return;
              }
              const wasOpen = open;
              if (wasOpen) open = false;
              else openMenu("keydown");
              if (
                highlightOrigin === "keyboard" &&
                highlightedIndex > -1 &&
                filteredItems[highlightedIndex]?.id !== shownId
              ) {
                open = false;
                valueBeforeOpen = "";
                if (filteredItems[highlightedIndex]) {
                  value = itemToString(filteredItems[highlightedIndex]);
                  selectedItem = filteredItems[highlightedIndex];
                  choose(selectedItem);
                  if (wasOpen) dispatch("close", { trigger: "select" });
                }
              } else {
                const matchedItem = findExactMatch(
                  filteredItems,
                  ref?.value ?? value,
                );
                if (matchedItem) {
                  open = false;
                  valueBeforeOpen = "";
                  selectedItem = matchedItem;
                  value = itemToString(selectedItem);
                  choose(selectedItem);
                  if (wasOpen) dispatch("close", { trigger: "select" });
                } else if (wasOpen && showCreateOption) {
                  // Novel custom text with no highlight: signal create and
                  // close as `allowCustomValue` always has.
                  dispatch("create", (ref?.value ?? value).trim());
                }
              }
              highlightedIndex = -1;
              highlightOrigin = null;
            } else if (event.key === "Tab") {
              // Commit a keyboard highlight, typeahead suggestion, or exact
              // match first. Tab is not prevented, so focus still advances.
              const committed = commitHighlightedItem();
              const accepted =
                committed || acceptTypeaheadSuggestion() || commitExactMatch();
              if (!accepted) normalizeValue();
              close(accepted ? "select" : "escape-key");
            } else if (
              typeahead &&
              (event.key === "ArrowRight" || event.key === "End") &&
              ref &&
              ref.selectionStart !== ref.selectionEnd &&
              ref.selectionEnd === ref.value.length
            ) {
              // APG inline-both "accept in place": when the ghost completion is
              // shown (a trailing selection extends to the end of the input),
              // ArrowRight/End commits the displayed text into the editable value
              // and collapses the cursor to the end, keeping focus and the open
              // menu. Unlike Enter/Tab it does not select an item or close, and it
              // preserves the user's casing so continued typing still filters.
              event.preventDefault();
              value = /** @type {HTMLInputElement} */ (ref).value;
              tick().then(() => {
                /** @type {HTMLInputElement} */ (ref).setSelectionRange(
                  value.length,
                  value.length,
                );
              });
            } else if (open && (event.key === "Home" || event.key === "End")) {
              // APG editable combobox: Home/End stay native caret keys while
              // the menu is closed. Once open, they move the highlight to the
              // first/last option instead, matching Carbon React's ComboBox
              // (downshift's useCombobox gates the same jump on `isOpen`).
              event.preventDefault();
              highlightedIndex = event.key === "Home" ? 0 : navigableCount - 1;
              highlightOrigin = "keyboard";
            } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              const step = event.key === "ArrowDown" ? 1 : -1;
              if (event.altKey) {
                // APG combobox pattern: Alt+ArrowDown opens a closed menu
                // without moving the highlight; Alt+ArrowUp closes an open one.
                if (event.key === "ArrowDown" && !open) {
                  openMenu("keydown");
                } else if (event.key === "ArrowUp" && open) {
                  close("escape-key");
                }
              } else if (open) {
                change(step);
              } else {
                openMenu("keydown");
                // `filteredItems` recomputes and `afterUpdate` highlights any
                // selected item only after the update flushes; if nothing is
                // highlighted by then, start at the first (ArrowDown) or last
                // (ArrowUp) enabled item.
                tick().then(() => {
                  if (highlightedIndex === -1) change(step);
                });
              }
            } else if (
              open &&
              (event.key === "PageUp" || event.key === "PageDown")
            ) {
              // APG listbox: jump a page of options; a closed menu keeps the default.
              event.preventDefault();
              changePage(event.key === "PageDown" ? 1 : -1);
            } else if (event.key === "Escape") {
              // Dispatch before `clear()` flips `open`, so the guard still sees it open.
              const hadSelection = shownId !== undefined;
              // Clearing a closed field consumes Escape, default included so a
              // native modal `<dialog>` stays open; with nothing to close or
              // clear, it bubbles to an ancestor such as a Modal.
              if (hadSelection || value !== "") {
                event.stopPropagation();
                event.preventDefault();
              }
              close("escape-key");
              // Clearing a selection is a clear, like the clear button.
              if (hadSelection) dispatch("clear", event);
              if (mixed) value = "";
              else resetSelection({}, hadSelection);
            }
          }}
          on:keyup
          on:focus
          on:focus={(event) => {
            if (isFluid) fieldFocused = true;
            if (selectTextOnFocus && !effectiveDisabled) {
              tick().then(() => ref?.select());
            }
            const arrived = focusOpener.focus(event);
            if (openOnFocus && arrived && !effectiveDisabled && !readonly) {
              openMenu("focus");
            }
          }}
          on:blur
          on:blur={(event) => {
            focusOpener.blur(event);
            if (isFluid) fieldFocused = false;
            if (!open || !event.relatedTarget) return;
            if (
              fieldRef?.contains(/** @type {Node} */ (event.relatedTarget)) ||
              listRef?.contains(/** @type {Node} */ (event.relatedTarget))
            ) {
              /** @type {HTMLInputElement} */ (ref).focus();
            }
          }}
          on:paste
        />
        {#if showInvalid}
          <WarningFilled class="bx--list-box__invalid-icon" />
        {/if}
        {#if showWarn}
          <WarningAltFilled
            class="bx--list-box__invalid-icon bx--list-box__invalid-icon--warning"
          />
        {/if}
        {#if value && (sheet || !mixed)}
          <ListBoxSelection
            on:clear={(event) => {
              // Over the whole screen it clears the search. The selection is
              // cleared from the closed field.
              if (sheet) {
                value = "";
                ref?.focus();
                return;
              }
              dispatch("clear", event.detail);
              clear({ open: openOnClear });
            }}
            translateWithId={sheet
              ? () => clearSearchText
              : translateWithIdSelection && translateSelectionId}
            disabled={effectiveDisabled}
            {readonly}
          />
        {/if}
        <ListBoxMenuIcon
          aria-hidden={readonly ? "true" : undefined}
          on:click={() => {
            if (effectiveDisabled || readonly) return;
            if (open) open = false;
            else openMenu("click");
          }}
          {translateWithId}
          {open}
        />
      </div>
    </div>
    {#if open}
      <ListBoxMenu
        aria-label={ariaLabel}
        {id}
        portal={effectivePortalMenu}
        transition={sheet ? false : transition}
        {open}
        anchor={fieldRef}
        {direction}
        {highlightedId}
        {wrapOptions}
        {twoLine}
        aria-busy={busy ? "true" : undefined}
        on:scroll
        on:scroll={handleMenuScroll}
        bind:ref={listRef}
        style={sheet
          ? undefined
          : isWindowed
            ? `max-height: ${menuMaxHeight}; overflow-y: auto;`
            : maxHeight === undefined
              ? effectivePortalMenu
                ? `max-height: ${menuMaxHeight};`
                : undefined
              : `max-height: ${toCssLength(maxHeight)};`}
      >
        <!-- `isVirtualized` comes out of the window state, which a build-time
             specializer can't run. `shouldVirtualize` lets it drop VirtualWindow
             for `virtualize={false}`. -->
        {#if shouldVirtualize && isVirtualized}
          <VirtualWindow
            {totalHeight}
            {offsetY}
            scrollTop={listScrollTop}
            pinned={isPinned}
            measured={isMeasured}
          >
            {#each menuRuns as run (run.key)}
              <ListBoxMenuGroup
                labelledBy={run.groupIndex > -1
                  ? `group-${id}-${run.groupIndex}`
                  : undefined}
              >
                {#each run.rows as item, runIndex (item.id)}
                  {@const rowIndex = run.start + runIndex}
                  {@const actualIndex = groupRows
                    ? groupRows.itemIndexByRow[rowIndex]
                    : rowIndex}
                  {#if isGroupHeader(item)}
                    <!-- Hidden from assistive tech: the enclosing group is named
                         by a hidden label, which stays rendered when a virtualized
                         window leaves this header out. -->
                    <div
                      role="presentation"
                      aria-hidden="true"
                      data-virtual-index={isMeasured ? rowIndex : undefined}
                      class:bx--list-box__menu-group-header={true}
                      class:bx--list-box__menu-group-header--first={rowIndex ===
                        0}
                      on:mousedown={keepFieldFocus}
                    >
                      {#if isItemGroup(item)}
                        <slot
                          name="group"
                          group={item.group}
                          items={item.items}
                        >
                          {item.group}
                        </slot>
                      {:else}
                        {item.group}
                      {/if}
                    </div>
                  {:else}
                    {@const selected = selectedItem?.id === item.id}
                    {@const optionId = `${id}-${item.id}`}
                    {@const indices = foundIndices(found, item)}
                    <ListBoxMenuItem
                      id={optionId}
                      active={shownId === item.id}
                      data-ltr-text={$$slots.default ||
                      hasRtlLetters(itemToString(item))
                        ? undefined
                        : ""}
                      disabled={item.disabled}
                      aria-setsize={optionSetSize}
                      aria-posinset={actualIndex + 1}
                      data-virtual-index={isMeasured ? rowIndex : undefined}
                      on:click={(event) => pickItem(item, event)}
                      on:mousedown={keepFieldFocus}
                    >
                      {#if $$slots.icon}
                        <span
                          class:bx--list-box__menu-item__icon={true}
                          class:bx--list-box__menu-item__icon--left={true}
                        >
                          <HighlightSlot {optionId} let:highlighted>
                            <slot
                              name="icon"
                              {item}
                              index={actualIndex}
                              {selected}
                              {highlighted}
                            />
                          </HighlightSlot>
                        </span>
                      {:else if item.icon}
                        <span
                          class:bx--list-box__menu-item__icon={true}
                          class:bx--list-box__menu-item__icon--left={true}
                        >
                          <svelte:component this={item.icon} />
                        </span>
                      {/if}
                      {#if $$slots.default}
                        <HighlightSlot {optionId} let:highlighted>
                          <slot
                            {item}
                            index={actualIndex}
                            {selected}
                            {highlighted}
                            {indices}
                          />
                        </HighlightSlot>
                      {:else if twoLine || (search && indices.length > 0)}
                        <ListBoxOptionText
                          text={itemToString(item)}
                          {indices}
                          description={secondLine(item)}
                          reason={!!disabledReason(item)}
                        />
                      {:else}
                        {itemToString(item)}
                      {/if}
                      {#if $$slots.iconEnd || $$slots.iconRight}
                        <span
                          class:bx--list-box__menu-item__icon={true}
                          class:bx--list-box__menu-item__icon--right={true}
                        >
                          <HighlightSlot {optionId} let:highlighted>
                            <slot
                              name="iconEnd"
                              {item}
                              index={actualIndex}
                              {selected}
                              {highlighted}
                              ><slot
                                name="iconRight"
                                {item}
                                index={actualIndex}
                                {selected}
                                {highlighted}
                              /></slot
                            >
                          </HighlightSlot>
                        </span>
                      {:else if twoLine && disabledReason(item)}
                        <span
                          class:bx--list-box__menu-item__icon={true}
                          class:bx--list-box__menu-item__icon--right={true}
                          class:bx--list-box__menu-item__icon--locked={true}
                        >
                          <Locked />
                        </span>
                      {:else if selected}
                        <Checkmark
                          class="bx--list-box__menu-item__selected-icon"
                        />
                      {/if}
                    </ListBoxMenuItem>
                  {/if}
                {/each}
              </ListBoxMenuGroup>
            {/each}
          </VirtualWindow>
        {:else}
          {#each menuRuns as run (run.key)}
            <ListBoxMenuGroup
              labelledBy={run.groupIndex > -1
                ? `group-${id}-${run.groupIndex}`
                : undefined}
            >
              {#each run.rows as item, runIndex (item.id)}
                {@const rowIndex = run.start + runIndex}
                {@const index = groupRows
                  ? groupRows.itemIndexByRow[rowIndex]
                  : rowIndex}
                {#if isGroupHeader(item)}
                  <!-- Hidden from assistive tech: the enclosing group is named
                       by a hidden label, which stays rendered when a virtualized
                       window leaves this header out. -->
                  <div
                    role="presentation"
                    aria-hidden="true"
                    data-virtual-index={isMeasured ? rowIndex : undefined}
                    class:bx--list-box__menu-group-header={true}
                    class:bx--list-box__menu-group-header--first={rowIndex ===
                      0}
                    on:mousedown={keepFieldFocus}
                  >
                    {#if isItemGroup(item)}
                      <slot name="group" group={item.group} items={item.items}>
                        {item.group}
                      </slot>
                    {:else}
                      {item.group}
                    {/if}
                  </div>
                {:else}
                  {@const selected = selectedItem?.id === item.id}
                  {@const optionId = `${id}-${item.id}`}
                  {@const indices = foundIndices(found, item)}
                  {@const matchIndex = getFilteredIndex(filteredItems, item.id)}
                  {@const slotIndex = matchIndex ?? index}
                  <ListBoxMenuItem
                    id={optionId}
                    active={shownId === item.id}
                    data-ltr-text={$$slots.default ||
                    hasRtlLetters(itemToString(item))
                      ? undefined
                      : ""}
                    disabled={item.disabled}
                    hidden={hideMode && matchIndex === undefined
                      ? true
                      : undefined}
                    aria-setsize={optionSetSize}
                    aria-posinset={matchIndex === undefined
                      ? undefined
                      : matchIndex + 1}
                    data-virtual-index={isMeasured
                      ? groupRows
                        ? rowIndex
                        : matchIndex
                      : undefined}
                    on:click={(event) => pickItem(item, event)}
                    on:mousedown={keepFieldFocus}
                  >
                    {#if $$slots.icon}
                      <span
                        class:bx--list-box__menu-item__icon={true}
                        class:bx--list-box__menu-item__icon--left={true}
                      >
                        <HighlightSlot {optionId} let:highlighted>
                          <slot
                            name="icon"
                            {item}
                            index={slotIndex}
                            {selected}
                            {highlighted}
                          />
                        </HighlightSlot>
                      </span>
                    {:else if item.icon}
                      <span
                        class:bx--list-box__menu-item__icon={true}
                        class:bx--list-box__menu-item__icon--left={true}
                      >
                        <svelte:component this={item.icon} />
                      </span>
                    {/if}
                    {#if $$slots.default}
                      <HighlightSlot {optionId} let:highlighted>
                        <slot
                          {item}
                          index={slotIndex}
                          {selected}
                          {highlighted}
                          {indices}
                        />
                      </HighlightSlot>
                    {:else if twoLine || (search && indices.length > 0)}
                      <ListBoxOptionText
                        text={itemToString(item)}
                        {indices}
                        description={secondLine(item)}
                        reason={!!disabledReason(item)}
                      />
                    {:else}
                      {itemToString(item)}
                    {/if}
                    {#if $$slots.iconEnd || $$slots.iconRight}
                      <span
                        class:bx--list-box__menu-item__icon={true}
                        class:bx--list-box__menu-item__icon--right={true}
                      >
                        <HighlightSlot {optionId} let:highlighted>
                          <slot
                            name="iconEnd"
                            {item}
                            index={slotIndex}
                            {selected}
                            {highlighted}
                            ><slot
                              name="iconRight"
                              {item}
                              index={slotIndex}
                              {selected}
                              {highlighted}
                            /></slot
                          >
                        </HighlightSlot>
                      </span>
                    {:else if twoLine && disabledReason(item)}
                      <span
                        class:bx--list-box__menu-item__icon={true}
                        class:bx--list-box__menu-item__icon--right={true}
                        class:bx--list-box__menu-item__icon--locked={true}
                      >
                        <Locked />
                      </span>
                    {:else if selected}
                      <Checkmark
                        class="bx--list-box__menu-item__selected-icon"
                      />
                    {/if}
                  </ListBoxMenuItem>
                {/if}
              {/each}
            </ListBoxMenuGroup>
          {/each}
        {/if}
        {#if showCreateOption}
          <ListBoxMenuItem
            id="{id}-{CREATE_OPTION_ID}"
            highlighted={highlightedIndex === createOptionIndex}
            aria-setsize={optionSetSize}
            aria-posinset={optionSetSize}
            on:click={() => commitCreate(trimmedQuery)}
            on:mousedown={keepFieldFocus}
            on:mouseenter={() => {
              highlightedIndex = createOptionIndex;
              highlightOrigin = null;
            }}
          >
            {createOptionLabel}
          </ListBoxMenuItem>
        {/if}
        {#if showEmpty}
          <ListBoxMenuStatus>
            <slot name="empty" {value}>{emptyMessage}</slot>
          </ListBoxMenuStatus>
        {/if}
        {#if open && sourceFailed}
          <ListBoxMenuStatus>{errorText}</ListBoxMenuStatus>
        {/if}
        {#if showLoading}
          <ListBoxMenuStatus>
            <InlineLoading description={loadingText} />
          </ListBoxMenuStatus>
        {/if}
      </ListBoxMenu>
    {/if}
  </ListBox>
  {#if isFluid}
    <hr class:bx--list-box__divider={true} />
  {/if}
  {#if showInvalid && (isFluid || shownInvalidText)}
    <div
      id={errorId}
      class:bx--form-requirement={true}
      role={shownInvalidText ? "alert" : undefined}
    >
      {shownInvalidText || ""}
    </div>
  {/if}
  {#if showWarn && (isFluid || warnText)}
    <div id={warnId} class:bx--form-requirement={true}>{warnText || ""}</div>
  {/if}
  {#if !isFluid && !showInvalid && !showWarn && helperText}
    <div
      id={helperId}
      class:bx--form__helper-text={true}
      class:bx--form__helper-text--disabled={effectiveDisabled}
    >
      {helperText}
    </div>
  {/if}
  {#if readonly}
    <span id={readonlyId} class:bx--visually-hidden={true}>{readonlyText}</span>
  {/if}
  {#if groupRows}
    {#each groupRows.headers as header, groupIndex (header.id)}
      <span id="group-{id}-{groupIndex}" hidden>{header.group}</span>
    {/each}
  {/if}
</div>
