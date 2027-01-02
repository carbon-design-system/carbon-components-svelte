<script>
  /**
   * @template {TreeSelectNode<any>} [Node=TreeSelectNode<any>]
   */

  /**
   * @template [Id=(string|number)]
   * @typedef {object} TreeSelectNode
   * @property {Id} id
   * @property {string} text
   * @property {boolean} [disabled] - Whether the node is disabled
   * @property {boolean} [hasChildren] - Whether the node has children that have not been loaded yet. Renders an expander without a `nodes` array; expanding it calls `loadChildren`.
   * @property {TreeSelectNode<Id>[]} [nodes]
   */

  /**
   * @template [Id=(string|number)]
   * @typedef {object} TreeSelectCheckChange
   * @property {ReadonlyArray<Id>} checkedIds - The full set of checked node ids after the change
   * @property {Array<Id>} added - Node ids checked since the previous change
   * @property {Array<Id>} removed - Node ids unchecked since the previous change
   * @property {ReadonlyArray<Id>} indeterminateIds - The partially checked node ids after the change
   */

  /**
   * @event select
   * @type {object}
   * @property {Node["id"]} selectedId
   * @property {Node} selectedNode
   */

  /**
   * @event check:change
   * @type {TreeSelectCheckChange<Node["id"]>}
   */

  /**
   * @event {{ node: Node; expanded: boolean; }} toggle
   * @event {{ node: Node; nodes: ReadonlyArray<Node>; }} load
   * @event {{ node: Node; error: unknown; }} load:error
   * @event {KeyboardEvent | MouseEvent} clear
   * @event {{ trigger: "click" | "keydown" | "input" | "programmatic" }} open
   * @event {{ trigger: "escape-key" | "outside-click" | "select" }} close
   * @slot {{ value: string; }} empty
   * @restProps {button | input}
   */

  /**
   * Set the nodes to render. A node's `nodes` are its children.
   * @type {ReadonlyArray<Node>}
   */
  export let nodes = [];

  /**
   * Specify how nodes are chosen. `"single"` picks one node. `"checkbox"`
   * renders a tri-state checkbox on every node and picks many, as
   * `TreeView`'s `selectionMode="checkbox"` does.
   * @type {"single" | "checkbox"}
   */
  export let selectionMode = "single";

  /**
   * Specify the selected node id in `selectionMode="single"`.
   * @type {Node["id"] | undefined}
   * @bindable writable
   */
  export let selectedId = undefined;

  /**
   * The ids from the top of the tree to the selected node, in
   * `selectionMode="single"`. Empty while the node isn't in the tree.
   * @type {ReadonlyArray<Node["id"]>}
   * @bindable readonly
   */
  export let path = [];

  /**
   * Specify which nodes can be selected in `selectionMode="single"`.
   * `"leaf"` makes a parent only expand and collapse.
   * @type {"any" | "leaf"}
   */
  export let selectable = "any";

  /**
   * Specify how the menu shows the nodes. `"columns"` has one column for each
   * open level, and the closed field shows the names above the selected node
   * too. It needs `selectionMode="single"`. In a window without room for two
   * columns, the menu is a tree.
   * @type {"tree" | "columns"}
   */
  export let layout = "tree";

  /**
   * The node ids that are checked in `selectionMode="checkbox"`. Resolved
   * the way `TreeView` resolves them: with `checkMode="deep"` a checked
   * parent lists every non-disabled descendant, and a parent whose children
   * are all checked is checked itself. While a lazy parent has not loaded,
   * an id that matches no node stays checked, so a saved check on a node
   * that has not loaded yet is kept.
   * @type {ReadonlyArray<Node["id"]>}
   * @bindable writable
   */
  export let checkedIds = [];

  /**
   * The node ids that are partially checked in `selectionMode="checkbox"`.
   * Derived from `checkedIds`; writes to this prop are overwritten.
   * @type {ReadonlyArray<Node["id"]>}
   * @bindable readonly
   */
  export let indeterminateIds = [];

  /**
   * In `selectionMode="checkbox"`, how far a check propagates:
   * - `'node'`: only the clicked node
   * - `'deep'`: the node plus all non-disabled descendants, with ancestors
   *   deriving an indeterminate state (default)
   * @type {"node" | "deep"}
   */
  export let checkMode = "deep";

  /**
   * Which checked nodes the field reports as text or tags, and submits with
   * `name`. With `"parent"` a fully checked branch reads as one entry: its
   * topmost node. `"leaf"` lists only nodes without children, `"all"` lists
   * every checked node. `checkMode="node"` always lists every checked node.
   * @type {"parent" | "leaf" | "all"}
   */
  export let showChecked = "parent";

  /**
   * Specify how the checked nodes show. `"names"` puts the names in the closed
   * field, as many as fit and then "+N". `"tags"` also lists each one as a
   * dismissible tag below the field.
   * @type {"names" | "tags"}
   */
  export let selectionDisplay = "names";

  /**
   * Specify the name of a branch whose nodes are all checked. With
   * `layout="columns"` and `selectable="any"`, it also names the first row of
   * a branch's column, which selects the branch.
   * @type {(text: string) => string}
   */
  export let allText = function allText(text) {
    return `${text} (all)`;
  };

  /**
   * Specify the text at the end of a branch: how many of its `total` nodes
   * without children are checked. Not called for a branch that has not loaded
   * all of its nodes. Return `""` to show none.
   * `locale` is the one of `setLocaleContext`.
   * @type {(checked: number, total: number, locale?: string) => string}
   */
  export let branchCountText = function branchCountText(
    checked,
    total,
    locale,
  ) {
    return checked > 0 && checked < total
      ? `${checked.toLocaleString(locale)} of ${total.toLocaleString(locale)}`
      : total.toLocaleString(locale);
  };

  /**
   * Specify the text at the end of the menu. `count` is the number of checked
   * nodes without children. `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let selectionSummaryText = function selectionSummaryText(
    count,
    locale,
  ) {
    return count === 0
      ? "None selected"
      : `${count.toLocaleString(locale)} selected`;
  };

  /** Specify the text of the button at the end of the menu that clears the selection */
  export let clearText = "Clear";

  /**
   * With `selectionDisplay="tags"`, `"wrap"` shows every tag on as many rows
   * as needed, and `"collapse"` keeps one row and collapses the rest into a
   * "+N" button.
   * @type {"wrap" | "collapse"}
   */
  export let tagOverflow = "wrap";

  /**
   * With `selectionDisplay="tags"`, the most tags to mount. Further entries
   * stay selected and listed in the field, and one non-dismissible tag counts
   * them. Each tag registers with `TagSet`, so thousands cost seconds.
   */
  export let tagLimit = 100;

  /**
   * Specify the text of the tag that counts the entries past `tagLimit`.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let tagLimitText = function tagLimitText(count, locale) {
    return `+${count.toLocaleString(locale)} more`;
  };

  /**
   * With `selectionDisplay="tags"`, the accessible name prefix of each
   * tag's remove button.
   */
  export let removeTagText = "Remove";

  /**
   * Specify the node ids that are expanded in the menu.
   * Opening the menu expands the ancestors of the selected node.
   * With `layout="columns"`, one branch per level is open.
   * @type {ReadonlyArray<Node["id"]>}
   * @bindable writable
   */
  export let expandedIds = [];

  /**
   * Override the label of a node.
   * @type {(node: Node) => string}
   */
  export let nodeToString = function nodeToString(node) {
    return String(node.text ?? node.id);
  };

  /**
   * Load a lazy parent's children when it first expands. A node is lazy
   * when it has `hasChildren: true` and no `nodes`. While the promise is
   * pending the expander shows a spinner; if it rejects the node collapses
   * and expanding it again retries. The nodes you return are overlaid on
   * `nodes`, which is never mutated.
   * @type {((node: Node) => Promise<ReadonlyArray<Node>>) | undefined}
   */
  export let loadChildren = undefined;

  /**
   * Set to `true` to search the tree in the field. The nodes found are a flat
   * list, each with the names above it on a second line.
   */
  export let filterable = false;

  /**
   * The text in the search field.
   * In `selectionMode="single"` it holds the selected node's label while
   * the menu is closed.
   * @bindable writable
   */
  export let value = "";

  /**
   * Specify how the nodes are searched. By default a node is found by the
   * words of its own name and the names above it, in any order.
   * @type {(nodes: ReadonlyArray<Node>, query: string, options: { itemToString: (node: Node) => string, moreText: (node: Node) => string }) => import("../utils/match-words.js").ItemSearchResult<Node>}
   */
  export let search = matchWords;

  /**
   * Build the line above the nodes when `search` offers similar names only.
   * @type {(value: string) => string}
   */
  export let similarText = function similarText(value) {
    return `No match for "${value}". Similar:`;
  };

  /** Specify the placeholder of the search field. */
  export let placeholder = "";

  /**
   * Specify the size of the field.
   * Inherits the parent `Form` size when unset.
   * Also accepts Carbon v11's `"md"` (the 40px default, which overrides a
   * `Form` size). `"lg"` and `"xl"` are both 48px.
   * @type {"xs" | "sm" | "md" | "lg" | "xl" | undefined}
   */
  export let size = undefined;

  /**
   * Specify the type of tree select.
   * @type {"default" | "inline"}
   */
  export let type = "default";

  /**
   * Specify the direction of the menu.
   * @type {"bottom" | "top"}
   */
  export let direction = "bottom";

  /**
   * Set to `true` to open the menu.
   * @bindable writable
   */
  export let open = false;

  /** Set to `true` to disable the field */
  export let disabled = false;

  /** Specify the label text */
  export let labelText = "";

  /** Set to `true` to indicate an invalid state */
  export let invalid = false;

  /** Specify the invalid state text */
  export let invalidText = "";

  /** Set to `true` to indicate a warning state */
  export let warn = false;

  /** Specify the warning state text */
  export let warnText = "";

  /** Specify the helper text */
  export let helperText = "";

  /** Set to `true` to use the read-only variant */
  export let readonly = false;

  /**
   * Specify the assistive text announced to screen readers when read-only.
   * Exposed because VoiceOver does not announce `aria-readonly`.
   */
  export let readonlyText = "Read-only";

  /**
   * Set to `true` to show a clear button when something is selected, and to
   * clear it with Delete or Backspace. In `selectionMode="checkbox"` the menu
   * ends with a button that does so.
   */
  export let clearable = false;

  /**
   * Specify the assistive text advertising the keyboard shortcut that clears
   * the selection. Only used when something can be cleared.
   */
  export let clearSelectionText =
    "To clear the selection, press Delete or Backspace";

  /**
   * Specify the text announced when the selection is cleared.
   */
  export let selectionClearedText = "Selection cleared";

  /**
   * Set to `true` to reopen the menu after clearing the selection.
   */
  export let openOnClear = false;

  /**
   * Set to `true` to use the fluid variant.
   * Inherited from the parent `FluidForm` context.
   * Cannot be combined with the inline variant.
   */
  export let fluid = false;

  /**
   * Set to `true` to render condensed menu items in the fluid variant.
   */
  export let condensed = false;

  /**
   * Specify the text shown in the field when nothing is selected.
   * @type {string | undefined}
   */
  export let label = undefined;

  /** Set to `true` to visually hide the label text */
  export let hideLabel = false;

  /**
   * Override the chevron icon label based on the open state.
   * @type {((id: import("../ListBox/ListBoxMenuIcon.svelte").ListBoxMenuIconTranslationId) => string) | undefined}
   */
  export let translateWithId = undefined;

  /**
   * Override the label of the clear button.
   * @type {((id: "clearAll" | "clearSelection") => string) | undefined}
   */
  export let translateWithIdSelection = undefined;

  /**
   * Enable windowing for large trees. By default a tree of more than 100
   * nodes renders only the rows in view. Set `virtualize={false}` to render
   * every visible row, `virtualize={true}` to always window, or pass an
   * object (`itemHeight`, `containerHeight`, `overscan`, `threshold`) to
   * tune it.
   * @type {undefined | boolean | { itemHeight?: number, containerHeight?: number, overscan?: number, threshold?: number, maxItems?: number, optimizeFastScroll?: boolean }}
   */
  export let virtualize = undefined;

  /**
   * Specify the message shown in the open menu when no node matches.
   * Screen readers hear it through the status live region.
   * Set to `""` to show no message.
   */
  export let emptyText = "No results";

  /**
   * Specify the text announced for the number of nodes a search finds.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let filterResultsText = function filterResultsText(count, locale) {
    if (count === 0) return "No results";
    return count === 1 ? "1 result" : `${count.toLocaleString(locale)} results`;
  };

  /**
   * Specify the text announced for the number of checked nodes.
   * `locale` is the one of `setLocaleContext`.
   * @type {(count: number, locale?: string) => string}
   */
  export let selectionCountText = function selectionCountText(count, locale) {
    return count === 1
      ? "1 item selected"
      : `${count.toLocaleString(locale)} items selected`;
  };

  /**
   * Specify the text announced while a lazy node loads.
   * @type {(node: Node) => string}
   */
  export let loadingNodeText = function loadingNodeText(node) {
    return `Loading ${node.text}`;
  };

  /**
   * Specify the text announced when a lazy node fails to load. It also
   * describes the node's row and shows as a tooltip on its error icon.
   * @type {(node: Node) => string}
   */
  export let loadErrorText = function loadErrorText(node) {
    return `Could not load ${node.text}. Expand it to try again.`;
  };

  /**
   * Set to `true` to show a loading row after the nodes, such as while the
   * first level loads. Marks the menu `aria-busy`.
   */
  export let loading = false;

  /** Specify the text of the loading row */
  export let loadingText = "Loading...";

  /**
   * Set to `true` to always render the menu in a portal, or `false` to
   * keep it in place. Left unset, the menu moves to a portal inside a
   * Modal, or when a box around it would cut it off.
   * @type {boolean | undefined}
   */
  export let portalMenu = undefined;

  /** Set an id for the field */
  export let id = useId("tree-select");

  /**
   * Specify a name attribute for native form submission. Mounts one hidden
   * input per entry: the selected id, or the checked ids `showChecked`
   * reports. Omitted when the field is disabled.
   * @type {string | undefined}
   */
  export let name = undefined;

  /**
   * Specify the id of a form element outside the component to associate the
   * hidden `name` inputs with.
   * @type {string | undefined}
   */
  export let form = undefined;

  /**
   * Set to `true` to require a selection. A wrapping `<form>` blocks
   * submission while nothing is selected, and the field shows its invalid
   * state with `requiredInvalidText`.
   */
  export let required = false;

  /** Specify the invalid state text shown when a required field blocks submission. */
  export let requiredInvalidText = "Select an item";

  /**
   * Obtain a reference to the field button.
   * @bindable readonly
   * @type {null | HTMLButtonElement}
   */
  export let ref = null;

  /**
   * Obtain a reference to the search input.
   * @bindable readonly
   * @type {null | HTMLInputElement}
   */
  export let inputRef = null;

  /**
   * Obtain a reference to the menu element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let listRef = null;

  import {
    afterUpdate,
    createEventDispatcher,
    getContext,
    onMount,
    tick,
  } from "svelte";
  import InlineLoading from "../InlineLoading/InlineLoading.svelte";
  import ListBoxMenuStatus from "../ListBox/ListBoxMenuStatus.svelte";
  import ListBoxMenuSummary from "../ListBox/ListBoxMenuSummary.svelte";
  import ListBoxRequiredInput from "../ListBox/ListBoxRequiredInput.svelte";
  import {
    ListBox,
    ListBoxField,
    ListBoxMenu,
    ListBoxMenuIcon,
    ListBoxSelection,
  } from "../ListBox/index.js";
  import {
    getMenuItemHeight,
    MENU_PAGE_STEP,
    shouldVirtualizeMenu,
  } from "../ListBox/list-box-utils.js";
  import { foundIndices } from "../ListBox/menu-search.js";
  import {
    createMenuCloseHandler,
    createMenuOpenHandler,
    createStatusAnnouncer,
  } from "../ListBox/menu-status.js";
  import {
    createMenuWindow,
    scheduleHighlightScroll,
  } from "../ListBox/menu-window.js";
  import MultiSelectNames from "../MultiSelect/MultiSelectNames.svelte";
  import Tag from "../Tag/Tag.svelte";
  import TagSet from "../TagSet/TagSet.svelte";
  import VirtualWindow from "../VirtualList/VirtualWindow.svelte";
  import {
    FORM_CONTEXT_KEY,
    FORM_SIZE_CONTEXT_KEY,
    MODAL_CONTEXT_KEY,
  } from "../constants/context-keys.js";
  import BuiltinWarningAltFilled from "../icons/WarningAltFilled.svelte";
  import BuiltinWarningFilled from "../icons/WarningFilled.svelte";
  import { sameItemSet } from "../utils/array-set-ops.js";
  import { clampIndex } from "../utils/clamp-index.js";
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
  import { getLayoutDirection, inlineKey } from "../utils/layout-direction.js";
  import { getLocaleContext } from "../utils/locale-context.js";
  import { matchWords } from "../utils/match-words.js";
  import { fitMenuToWindow, menuSide } from "../utils/menu-placement.js";
  import { hasRtlLetters } from "../utils/rtl-letters.js";
  import { scrollIntoViewWithin } from "../utils/scroll-into-view-within.js";
  import { observeResize } from "../utils/shared-observer.js";
  import {
    resolveCheckboxState,
    toggleCheckboxNode,
  } from "../utils/tree-checkbox-state.js";
  import {
    createTypeaheadBuffer,
    isTypeaheadKey,
    typeaheadIndex,
  } from "../utils/typeahead.js";
  import { resetVirtualScrollOnClose } from "../utils/virtualize.js";
  import { addPooledListener } from "../utils/window-listener-pool.js";
  import TreeSelectColumn from "./TreeSelectColumn.svelte";
  import TreeSelectPath from "./TreeSelectPath.svelte";
  import TreeSelectRow from "./TreeSelectRow.svelte";
  import { columnLayout, menuBox } from "./column-layout.js";
  import { SEPARATOR } from "./fit-path.js";
  import {
    ancestorIds,
    columnsOf,
    countLeaves,
    diffIds,
    flatRows,
    flattenVisible,
    indexTree,
    isUnloaded,
    sameIds,
    selectedRowIndex,
    shownCheckedIds,
    unresolvedIds,
    withLoadedChildren,
  } from "./tree-select-rows.js";

  const {
    WarningAltFilled = BuiltinWarningAltFilled,
    WarningFilled = BuiltinWarningFilled,
  } = getIconContext();

  const dispatch = createEventDispatcher();

  // Restored when the owning form resets.
  const initialSelectedId = selectedId;
  const initialCheckedIds = checkedIds;

  /** In pixels, as in css/_list-box-menu-status.scss */
  const SUMMARY_HEIGHT = 40;

  // A disabled `<fieldset>` around the component disables it too.
  let inDisabledFieldset = false;
  $: effectiveDisabled = disabled || inDisabledFieldset;
  const insideModal = getContext(MODAL_CONTEXT_KEY);
  const formContext = getContext(FORM_CONTEXT_KEY);
  /** @type {undefined | import("svelte/store").Readable<undefined | "xs" | "sm" | "md" | "xl">} */
  const formSize = getContext(FORM_SIZE_CONTEXT_KEY);
  const layoutDirection = getLayoutDirection();
  const localeContext = getLocaleContext();
  $: effectiveSize = size ?? $formSize;

  // Set for one open when the in-place menu turns out to be cut off by a
  // box around it: the menu moves to a portal instead.
  let portalWhenClipped = false;
  $: if (!open) portalWhenClipped = false;

  $: effectivePortalMenu =
    portalMenu === undefined ? !!insideModal || portalWhenClipped : portalMenu;

  /** @type {"top" | "bottom" | null} */
  let measuredSide = null;
  $: placement = measuredSide ?? direction;
  $: inline = type === "inline";
  // An inline menu is at least 18rem wide. One that runs past the window's
  // side lines up with the field's other edge, or narrows to fit.
  /** @type {"start" | "end"} */
  let menuAlign = "start";
  /** @type {number | null} */
  let menuWidth = null;
  $: if (open && (inline || !effectivePortalMenu)) {
    void direction;
    void columnsWidth;
    void effectivePortalMenu;
    tick().then(placeMenu);
  } else {
    measuredSide = null;
    menuAlign = "start";
    menuWidth = null;
  }

  async function placeMenu() {
    const anchor = filterable ? fieldRef : ref;
    if (!(open && listRef && anchor)) return;
    // The columns have a width and a place of their own.
    if (inline && !showsColumns && menuWidth === null) {
      ({ align: menuAlign, width: menuWidth } = fitMenuToWindow(
        listRef,
        anchor,
        menuAlign,
      ));
    }
    if (effectivePortalMenu) return;
    const mayPortal = portalMenu === undefined;
    if (mayPortal && clippedBy(listRef)) {
      portalWhenClipped = true;
      return;
    }
    const side = menuSide(anchor, listRef, direction);
    if (side === placement) return;
    measuredSide = side;
    await tick();
    if (mayPortal && open && listRef && clippedBy(listRef)) {
      portalWhenClipped = true;
    }
  }

  /** @type {null | HTMLDivElement} */
  let fieldRef = null;
  /** @type {null | HTMLDivElement} */
  let wrapperRef = null;
  /** @type {null | HTMLDivElement} */
  let tagsRef = null;
  let fieldFocused = false;
  let requiredError = false;
  let highlightedIndex = -1;
  let highlightOrigin = /** @type {"keyboard" | "pointer" | null} */ (null);
  let prevHighlightedRow = -1;
  let listScrollTop = 0;
  let statusText = "";
  let destroyed = false;
  /** Children `loadChildren` returned, by parent id. */
  let loadedChildren = /** @type {Map<Node["id"], ReadonlyArray<Node>>} */ (
    new Map()
  );
  /** The lazy parents that are loading, or failed to. */
  let loadStates = /** @type {Map<Node["id"], "loading" | "error">} */ (
    new Map()
  );
  /** A node to highlight once the rows that hold it exist. */
  /** @type {Node["id"] | undefined} */
  let pendingHighlightId;
  /** A branch whose column takes the highlight once it is there. */
  /** @type {Node["id"] | undefined} */
  let pendingColumnId;
  /** @type {null | HTMLDivElement} */
  let columnsRef = null;
  /** What the menu last scrolled sideways for. */
  let followed = {
    last: /** @type {Node["id"] | undefined} */ (undefined),
    width: 0,
    index: -1,
  };
  /** @type {import("../ListBox/menu-window.js").MenuWindowState} */
  let menuState;

  const typeahead = createTypeaheadBuffer();
  const menuWindow = createMenuWindow({
    getContainer: () => listRef,
    onScrollTop: (scrollTop) => {
      listScrollTop = scrollTop;
    },
    onState: (state) => {
      menuState = state;
    },
  });

  const { openMenu, sync: syncOpenEvent } = createMenuOpenHandler({
    getOpen: () => open,
    setOpen: (v) => (open = v),
    dispatch,
  });
  /** @type {(trigger: "escape-key" | "outside-click" | "select") => void} */
  const close = createMenuCloseHandler({
    getOpen: () => open,
    setOpen: (v) => (open = v),
    dispatch,
  });

  onMount(() => {
    updateColumnRoom();
    const stops = [addPooledListener("resize", updateColumnRoom)];
    if (wrapperRef) stops.push(observeResize(wrapperRef, updateColumnRoom));
    return () => {
      destroyed = true;
      for (const stop of stops) stop();
      typeahead.clear();
      menuWindow.destroy();
    };
  });

  $: checkbox = selectionMode === "checkbox";
  $: single = !checkbox;
  $: wantsColumns = layout === "columns" && single;

  let columnRoom = readColumnRoom();

  function readColumnRoom() {
    const field = (filterable ? fieldRef : ref)?.closest(".bx--list-box");
    const page = field ? document.documentElement : undefined;
    return columnLayout({
      field: field?.getBoundingClientRect() ?? {
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
      },
      viewport: {
        width: page?.clientWidth ?? 0,
        height: page?.clientHeight ?? 0,
      },
      rtl: field ? getComputedStyle(field).direction === "rtl" : false,
      rowHeight: getMenuItemHeight(effectiveSize, { fluid: hasFluidMenuItems }),
      fitsField: type !== "inline",
    });
  }

  function updateColumnRoom() {
    if (open && wantsColumns) columnRoom = readColumnRoom();
  }
  $: cascade = checkMode !== "node";
  $: menuId = `menu-${id}`;
  $: ({ helperId, errorId, warnId, readonlyId } = buildFieldIds(id));
  $: selectionId = `selection-${id}`;
  $: entriesId = `entries-${id}`;
  $: isFluid = !inline && (fluid || !!formContext?.isFluid);
  $: showFieldFocus = !isFluid && (fieldFocused || open);
  $: showFluidFieldFocus = isFluid && (fieldFocused || open);
  $: fluidNeutral =
    isFluid && !showInvalid && !showWarn && !effectiveDisabled && !readonly;
  $: fluidHoverable = isFluid && !effectiveDisabled && !readonly;
  $: hasFluidMenuItems = isFluid && !condensed && !effectivePortalMenu;

  // Derived below. Typed loosely: a node is the consumer's own shape.
  /** @type {ReadonlyArray<any>} */
  let viewNodes;
  /** @type {ReturnType<typeof indexTree<any>>} */
  let treeIndex;
  /** @type {any} */
  let selectedNode;
  /** @type {Array<any>} */
  let shownEntries;
  /** @type {Array<import("./tree-select-rows.js").TreeSelectRow<any>>} */
  let rows;
  /** @type {Array<import("./tree-select-rows.js").TreeSelectRow<any>>} */
  let itemsToRender;
  /** @type {undefined | import("./tree-select-rows.js").TreeSelectRow<any>} */
  let highlightedRow;
  /** @type {"xs" | "sm" | "default"} */
  let tagSize;
  /** @type {ReturnType<typeof columnsOf<any>>["columns"]} */
  let columns;
  /** @type {Array<any>} */
  let openIds;
  /** @type {typeof columns} */
  const noColumns = [];
  const NO_COLUMNS = { columns: noColumns, openIds: [] };

  // The consumer's tree with any lazily loaded children laid over it.
  $: viewNodes = withLoadedChildren(nodes, loadedChildren);
  $: treeIndex = indexTree(viewNodes);

  // Checkbox state: the same resolution `TreeView` runs. No check on whether
  // `nodes` or `checkedIds` is a new array: a host can change them in place.
  $: if (checkbox) {
    const state = resolveChecked(checkedIds, viewNodes, treeIndex);
    // The order alone is no reason to write: in Svelte 5 a prop the component
    // wrote no longer follows a parent that changes its array in place.
    if (!sameItemSet(checkedIds, new Set(state.checkedIds))) {
      checkedIds = state.checkedIds;
    }
    if (!sameIds(state.indeterminateIds, indeterminateIds)) {
      indeterminateIds = state.indeterminateIds;
    }
  } else if (indeterminateIds.length > 0) {
    indeterminateIds = [];
  }
  $: checkedSet = new Set(checkedIds);
  $: indeterminateSet = new Set(indeterminateIds);
  $: expandedSet = new Set(expandedIds);

  $: selectedNode =
    single && selectedId !== undefined
      ? (treeIndex.byId.get(selectedId) ?? undefined)
      : undefined;
  $: selectedText = selectedNode ? nodeToString(selectedNode) : "";
  $: {
    const nextPath = selectedNode
      ? [...ancestorIds(selectedNode.id, treeIndex), selectedNode.id]
      : [];
    if (!sameIds(path, nextPath)) path = nextPath;
  }

  // Ids that name nodes a lazy parent has not loaded yet. They stay
  // selected and submit with the form until their nodes load.
  $: pendingIds = checkbox
    ? unresolvedIds(checkedIds, treeIndex, clearedParents(checkedIds))
    : selectedId !== undefined && !selectedNode
      ? unresolvedIds([selectedId], treeIndex)
      : [];

  // Entries the field reports: tags, text and form values.
  $: shownIds = checkbox
    ? inTreeOrder(
        shownCheckedIds(checkedIds, cascade ? showChecked : "all", treeIndex),
        treeIndex,
      )
    : selectedNode
      ? [selectedNode.id]
      : [];
  $: shownEntries = shownIds
    .map((entryId) => treeIndex.byId.get(entryId))
    .filter((node) => node !== undefined);
  $: formEntries = shownEntries.filter((node) => !node.disabled);
  $: hasFormValue = formEntries.length > 0 || pendingIds.length > 0;
  $: hasSelection = shownEntries.length > 0;

  // How many nodes without children are checked, for each branch and in all.
  $: leafCounts =
    checkbox && cascade ? countLeaves(viewNodes, checkedSet) : null;
  $: checkedCount =
    pendingIds.length + (leafCounts ? leafCounts.checked : checkedIds.length);
  $: entryNames = checkbox
    ? shownEntries.map((node) =>
        entryName(node, leafCounts, nodeToString, allText),
      )
    : [];

  // The search text is a query once the user edits it. Single mode shows the
  // selected label in the same input, which is not one.
  $: searching =
    open &&
    filterable &&
    value.trim() !== "" &&
    !(single && value === selectedText);
  // A list in place of the tree: with their ancestors, the hits are far apart.
  $: found = searching
    ? search(
        searchableNodes(treeIndex, single && selectable === "leaf"),
        value.trim(),
        {
          itemToString: nodeToString,
          moreText: (node) => placeOf(node, treeIndex, nodeToString),
        },
      )
    : null;
  $: showsColumns = open && wantsColumns && columnRoom.fits && !found;
  // Plain assignments, for the reason given at `isVirtualized` below.
  $: opened = showsColumns
    ? columnsOf(/** @type {any} */ (viewNodes), expandedSet, {
        way: path,
        whole: selectable === "any",
      })
    : NO_COLUMNS;
  $: columns = opened.columns;
  $: openIds = opened.openIds;
  $: columnStarts = startsOf(columns);
  $: columnsBox = menuBox(columnRoom, columns.length);
  $: columnsWidth = showsColumns ? columnsBox.width : 0;
  $: rows = open
    ? found
      ? flatRows(/** @type {any} */ (found.items))
      : showsColumns
        ? columns.flatMap((column) => column.rows)
        : flattenVisible(/** @type {any} */ (viewNodes), expandedSet)
    : [];
  $: hasNoRows = open && !loading && rows.length === 0;
  $: showEmpty = hasNoRows && ($$slots.empty || emptyText !== "");

  // The rows showing are what gets windowed, not the whole tree: a tree of
  // 5,000 nodes with a few branches open is a short list.
  // A column has a window of its own.
  $: shouldVirtualize =
    !showsColumns && shouldVirtualizeMenu({ items: rows, virtualize });
  $: menuState = menuWindow.update({
    items: /** @type {any[]} */ (rows),
    shouldVirtualize,
    virtualize,
    size: effectiveSize,
    fluid: hasFluidMenuItems,
    twoLine: searching,
    scrollTop: listScrollTop,
  });
  $: itemsToRender = rowsToRender(menuState);
  // Plain assignments: Svelte 3 compiles a destructuring one to also announce
  // each prop it derives from, and a parent bound to `expandedIds` then loops.
  $: isVirtualized = menuState.isVirtualized;
  $: offsetY = menuState.offsetY;
  $: totalHeight = menuState.totalHeight;
  $: menuMaxHeight = menuState.menuMaxHeight;
  $: isWindowed = menuState.isWindowed;
  $: isPinned = menuState.isPinned;

  // Opening and closing reset the highlight. The assignments are inline, not
  // in a helper, so the statements below that read what they write run after.
  let prevOpen = false;
  $: if (open !== prevOpen) {
    prevOpen = open;
    highlightedIndex = -1;
    highlightOrigin = null;
    pendingHighlightId = undefined;
    pendingColumnId = undefined;
    if (open) {
      if (wantsColumns) columnRoom = readColumnRoom();
      if (single && selectedNode) {
        // Show the selection: open every branch above it, and highlight it
        // once the rows that hold it exist.
        const above = ancestorIds(selectedNode.id, treeIndex);
        if (wantsColumns && columnRoom.fits) {
          const isBranch =
            selectedNode.nodes?.length > 0 || isUnloaded(selectedNode);
          if (isBranch && selectable === "any") {
            above.push(selectedNode.id);
            loadAfterUpdate(selectedNode);
          }
          if (!sameIds(expandedIds, above)) expandedIds = above;
        } else {
          expandedIds = [...new Set([...expandedIds, ...above])];
        }
        pendingHighlightId = selectedNode.id;
      }
    } else {
      // Closing puts the selection back in the search input after a search
      // that picked nothing. Only on the transition: typing into a closed
      // input is what opens it.
      if (filterable) value = single ? selectedText : "";
      prevHighlightedRow = -1;
      listScrollTop = resetVirtualScrollOnClose();
      typeahead.clear();
      menuWindow.reset();
    }
  }
  $: if (open || prevOpen) tick().then(syncOpenEvent);

  $: {
    const next = reconcileHighlight(
      rows,
      pendingHighlightId,
      pendingColumnId,
      highlightedIndex,
      highlightOrigin,
    );
    highlightedIndex = next.index;
    highlightOrigin = next.origin;
    pendingHighlightId = next.pending;
    pendingColumnId = next.pendingColumn;
  }
  $: highlightedRow =
    highlightedIndex > -1 ? rows[highlightedIndex] : undefined;
  $: highlightedId = highlightedRow
    ? rowDomId(
        highlightedRow.node.id,
        id,
        treeIndex,
        highlightedRow.whole === true,
      )
    : undefined;
  $: highlightedColumn =
    highlightedIndex === -1
      ? -1
      : columns.findIndex(
          (column, depth) =>
            highlightedIndex < columnStarts[depth] + column.rows.length,
        );
  $: keyIndex = highlightOrigin === "keyboard" ? highlightedIndex : -1;
  $: followColumns(columns[columns.length - 1]?.parent, columnsWidth, keyIndex);
  afterUpdate(() => {
    prevHighlightedRow = scheduleHighlightScroll({
      open,
      shouldVirtualize,
      highlightedIndex,
      prevHighlightedIndex: prevHighlightedRow,
      listRef,
      menuWindow,
    });
  });

  // A window of rows scrolls by itself, and so does a list of what a search
  // found.
  $: if (
    open &&
    !(shouldVirtualize || searching || showsColumns) &&
    highlightedIndex > -1 &&
    highlightOrigin === "keyboard"
  ) {
    showRow(highlightedIndex);
  }

  /** @param {number} index */
  async function showRow(index) {
    await tick();
    // Also ends it on the server.
    if (!listRef) return;
    const row = listRef.querySelectorAll('[role="treeitem"]')[index];
    if (row instanceof HTMLElement) scrollIntoViewWithin(row, '[role="tree"]');
  }

  /**
   * The rows of the window `menuWindow` resolved. It types them loosely, since
   * it serves menus of any option shape.
   * @param {{ itemsToRender: unknown[] }} state
   * @returns {typeof rows}
   */
  function rowsToRender(state) {
    return /** @type {typeof rows} */ (state.itemsToRender);
  }

  /**
   * @param {ReadonlyArray<Node["id"]>} ids
   * @param {ReturnType<typeof indexTree>} index
   */
  function inTreeOrder(ids, index) {
    return [...ids].sort(
      (a, b) =>
        (index.ordinalById.get(a) ?? 0) - (index.ordinalById.get(b) ?? 0),
    );
  }

  /**
   * The names above a node, from the top.
   * @param {Node} node
   * @param {ReturnType<typeof indexTree>} index
   * @param {typeof nodeToString} toText
   */
  function placeOf(node, index, toText) {
    return ancestorIds(node.id, index)
      .map((ancestorId) =>
        toText(/** @type {Node} */ (index.byId.get(ancestorId))),
      )
      .join(", ");
  }

  /**
   * @param {ReturnType<typeof indexTree>} index
   * @param {boolean} leavesOnly
   * @returns {Node[]}
   */
  function searchableNodes(index, leavesOnly) {
    const all = /** @type {Node[]} */ ([...index.byId.values()]);
    return leavesOnly
      ? all.filter((node) => !(node.nodes?.length || node.hasChildren))
      : all;
  }

  /**
   * @param {Node} node
   * @param {ReturnType<typeof countLeaves> | null} counts
   * @param {typeof nodeToString} toText
   * @param {typeof allText} toAllText
   */
  function entryName(node, counts, toText, toAllText) {
    const text = toText(node);
    const count = counts?.byId.get(node.id);
    return count && count.total > 1 && count.checked === count.total
      ? toAllText(text)
      : text;
  }

  /**
   * @param {Node["id"]} nodeId
   * @param {ReturnType<typeof countLeaves> | null} counts
   * @param {typeof branchCountText} toText
   * @param {string | undefined} locale
   */
  function branchCount(nodeId, counts, toText, locale) {
    const count = counts?.byId.get(nodeId);
    return count?.complete ? toText(count.checked, count.total, locale) : "";
  }

  /** @type {typeof rows} */
  let prevRows = [];

  /**
   * Keep the highlight on the same node when the rows change under it, as a
   * search does, and land it on a node a pending open asked for. An index
   * cached against the old rows would otherwise point at some other node.
   * @param {typeof rows} nextRows
   * @param {Node["id"] | undefined} pendingId
   * @param {Node["id"] | undefined} columnId A branch to enter, once open.
   * @param {number} index
   * @param {"keyboard" | "pointer" | null} origin
   */
  function reconcileHighlight(nextRows, pendingId, columnId, index, origin) {
    let nextIndex = index;
    let nextOrigin = origin;
    let nextPending = pendingId;
    let nextColumn = columnId;
    const entered =
      columnId === undefined
        ? -1
        : nextRows.findIndex((row) => row.parentId === columnId);
    if (entered > -1) {
      nextIndex = entered;
      nextOrigin = "keyboard";
      nextColumn = undefined;
    } else if (pendingId !== undefined) {
      if (nextRows.length > 0) {
        nextIndex = selectedRowIndex(nextRows, pendingId);
        nextOrigin = nextIndex > -1 ? "keyboard" : null;
        nextPending = undefined;
      }
    } else if (nextRows !== prevRows && index > -1) {
      const keep = prevRows[index];
      nextIndex = nextRows.findIndex(
        (row) => row.node.id === keep?.node.id && row.whole === keep.whole,
      );
      // A branch without children has no column of its own any more.
      if (nextIndex === -1 && keep?.whole) {
        nextIndex = selectedRowIndex(nextRows, keep.node.id);
      }
      if (nextIndex === -1) nextOrigin = null;
    }
    if (nextIndex >= nextRows.length) {
      nextIndex = -1;
      nextOrigin = null;
    }
    prevRows = nextRows;
    return {
      index: nextIndex,
      origin: nextOrigin,
      pending: nextPending,
      pendingColumn: nextColumn,
    };
  }

  /**
   * The place of each column's first row in `rows`.
   * @param {typeof columns} list
   */
  function startsOf(list) {
    let start = 0;
    return list.map((column) => {
      const own = start;
      start += column.rows.length;
      return own;
    });
  }

  /**
   * Show the last column when it opens or the width of the menu changes, and
   * the highlighted one when a key moves the highlight. The pointer must not
   * scroll the menu away from itself.
   * @param {Node | null | undefined} parent The branch of the last column.
   * @param {number} width
   * @param {number} index The row with the highlight of the keyboard, or -1.
   */
  function followColumns(parent, width, index) {
    const last = parent?.id;
    const isMoved = index > -1 && index !== followed.index;
    const isChanged = last !== followed.last || width !== followed.width;
    followed = { last, width, index };
    if (isMoved || isChanged) {
      showColumn(index > -1 ? highlightedColumn : columns.length - 1);
    }
  }

  /**
   * Scroll the menu sideways to a column.
   * @param {number} index
   */
  async function showColumn(index) {
    await tick();
    const column = columnsRef?.children[index];
    if (!(columnsRef && column)) return;
    const box = column.getBoundingClientRect();
    const view = columnsRef.getBoundingClientRect();
    if (box.left < view.left) columnsRef.scrollLeft += box.left - view.left;
    else if (box.right > view.right) {
      columnsRef.scrollLeft += box.right - view.right;
    }
  }

  /** The rows the keys move between: all of them, or those of one column. */
  function keyRange() {
    if (!showsColumns) return { start: 0, end: rows.length };
    const column = Math.max(0, highlightedColumn);
    const start = columnStarts[column] ?? 0;
    return { start, end: start + (columns[column]?.rows.length ?? 0) };
  }

  /**
   * Highlight a row from the keyboard.
   * @param {number} index
   */
  function highlightByKey(index) {
    highlightedIndex = index;
    highlightOrigin = "keyboard";
    pendingColumnId = undefined;
  }

  /**
   * @param {Node["id"]} nodeId
   * @param {string} instanceId
   * @param {ReturnType<typeof indexTree>} index
   * @param {boolean} [whole] The row that stands for the whole branch.
   */
  function rowDomId(nodeId, instanceId, index, whole = false) {
    const rowId = `${instanceId}-node-${index.ordinalById.get(nodeId)}`;
    return whole ? `${rowId}-all` : rowId;
  }

  // Single mode shows the selection in the search input, and closing the
  // menu puts it back after a search that picked nothing.
  let seededValue = false;
  let prevSelectedText = "";
  $: {
    if (filterable && single) {
      if (!seededValue) {
        seededValue = true;
        if (value === "" && selectedText) value = selectedText;
      } else if (selectedText !== prevSelectedText) {
        value = selectedText;
      }
    }
    prevSelectedText = selectedText;
  }

  $: ({ showInvalid, showWarn } = resolveValidationVisibility({
    invalid: invalid || requiredError,
    warn,
    disabled: effectiveDisabled,
    readonly,
  }));
  $: if (!required || hasFormValue) requiredError = false;
  $: shownInvalidText =
    requiredError && !invalid ? requiredInvalidText : invalidText;
  $: canClear = !readonly && hasSelection && (checkbox || clearable);
  $: hasClearDescription = canClear && !effectiveDisabled;
  $: statusDescribedById = resolveStatusDescribedBy({
    showInvalid,
    showWarn,
    helperText,
    invalidText: shownInvalidText,
    warnText,
    isFluid,
    errorId: errorId ?? "",
    warnId: warnId ?? "",
    helperId,
  });
  $: fieldDescribedById = joinDescribedBy(
    readonly ? readonlyId : null,
    entryNames.length > 0 || showsPathOverSearch ? entriesId : null,
    hasClearDescription ? selectionId : null,
    statusDescribedById,
    $$restProps["aria-describedby"],
  );
  $: menuAriaLabel =
    $$restProps["aria-label"] ?? (labelText || "Choose a node");
  $: tagSize =
    effectiveSize === "xs" || effectiveSize === "sm"
      ? effectiveSize
      : "default";

  // The search input shows the typed text, and no names while it is in use.
  $: showsNames = checkbox && entryNames.length > 0;
  $: showsNamesOverSearch = showsNames && filterable && !open && !value;
  let namesCut = false;
  $: namesTitle = showsNames && namesCut ? entryNames.join(", ") : undefined;
  $: pathNames =
    wantsColumns && selectedNode
      ? path.map((nodeId) =>
          nodeToString(/** @type {Node} */ (treeIndex.byId.get(nodeId))),
        )
      : [];
  $: pathText = pathNames.join(SEPARATOR);
  $: showsPathOverSearch =
    pathNames.length > 0 && filterable && !open && value === selectedText;
  // The last line takes no room from the options.
  $: menuRoom = checkbox
    ? `calc(${menuMaxHeight} + ${SUMMARY_HEIGHT / 16}rem)`
    : menuMaxHeight;

  $: menuWidthStyle =
    menuWidth === null
      ? ""
      : `min-width: ${menuWidth}px; max-width: ${menuWidth}px;`;
  $: columnsStyle = `box-sizing: border-box; min-width: ${columnsBox.width}px; height: ${columnRoom.height}px; max-height: none; margin-inline-start: ${columnsBox.shift}px; overflow: hidden;`;

  const announceStatus = createStatusAnnouncer((text) => (statusText = text));
  $: if (hasNoRows && emptyText) announceStatus(emptyText);
  let prevResultCount = -1;
  $: if (searching) {
    const count = rows.length;
    if (count !== prevResultCount) {
      prevResultCount = count;
      const message = filterResultsText(count, $localeContext.locale);
      if (count > 0) {
        announceStatus(
          found?.similar ? `${similarText(value.trim())} ${message}` : message,
        );
      }
    }
  } else {
    prevResultCount = -1;
  }

  $: kindClass = checkbox
    ? "bx--multi-select"
    : filterable
      ? "bx--combo-box"
      : "bx--dropdown";
  $: treeSelectListBoxClass = [
    "bx--tree-select",
    kindClass,
    inline && "bx--tree-select--inline",
    inline && checkbox && "bx--multi-select--inline",
    inline && !checkbox && !filterable && "bx--dropdown--inline",
    checkbox && filterable && "bx--combo-box",
    checkbox && filterable && "bx--multi-select--filterable",
    !checkbox && !filterable && showInvalid && "bx--dropdown--invalid",
    !checkbox && !filterable && showWarn && "bx--dropdown--warning",
    !checkbox && !filterable && open && "bx--dropdown--open",
    !checkbox && !filterable && readonly && "bx--dropdown--readonly",
    !checkbox && filterable && showWarn && "bx--combo-box--warning",
    !checkbox && filterable && readonly && "bx--combo-box--readonly",
    checkbox && showInvalid && "bx--multi-select--invalid",
    checkbox && readonly && "bx--multi-select--readonly",
    placement === "top" && "bx--list-box--up",
    filterable && value && "bx--list-box--clearable",
    !filterable && canClear && single && "bx--list-box--clearable",
    !filterable && canClear && single && "bx--dropdown--clearable",
    open && highlightedId != null && "bx--list-box--option-highlighted",
    effectiveSize === "xs" && !checkbox && !filterable && "bx--dropdown--xs",
    effectiveSize === "sm" && !checkbox && !filterable && "bx--dropdown--sm",
    effectiveSize === "lg" && !checkbox && !filterable && "bx--dropdown--lg",
    effectiveSize === "xl" && !checkbox && !filterable && "bx--dropdown--xl",
    effectiveDisabled && !checkbox && !filterable && "bx--dropdown--disabled",
  ]
    .filter(Boolean)
    .join(" ");

  /**
   * Clear the selection programmatically.
   * By default, focuses the field afterwards. Set `options.focus` to `false`
   * to prevent that, or `options.open` to `true` to open the menu.
   * @type {(options?: { focus?: boolean; open?: boolean; }) => Promise<void>}
   * @example
   * ```svelte
   * <TreeSelect bind:this={treeSelect} {nodes} />
   * <button on:click={() => treeSelect.clear()}>Clear</button>
   * ```
   */
  export async function clear(options = {}) {
    if (readonly || !hasSelection) return;
    if (checkbox) {
      applyChecked([]);
    } else {
      selectedId = undefined;
    }
    open = false;
    announceStatus(selectionClearedText);
    await tick();
    if (options.open === true) open = true;
    if (options.focus !== false) (filterable ? inputRef : ref)?.focus();
  }

  /** @param {CustomEvent<MouseEvent | KeyboardEvent>} event */
  function clearSearch(event) {
    if (single && hasSelection) {
      dispatch("clear", event.detail);
      clear({ open: openOnClear });
      return;
    }
    value = "";
    open = false;
    // `bind:value` writes the DOM value without firing "input", so a
    // consumer's `on:input` would miss this clear.
    if (inputRef) {
      inputRef.value = "";
      inputRef.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }

  /** @param {KeyboardEvent} event */
  function clearFromKeyboard(event) {
    if (readonly || !canClear) return;
    event.preventDefault();
    dispatch("clear", event);
    clear({ open: openOnClear });
  }

  /**
   * The button in the menu clears the selection and stays there for the next.
   * @param {CustomEvent<MouseEvent>} event
   */
  function clearFromMenu(event) {
    if (readonly) return;
    dispatch("clear", event.detail);
    applyChecked([]);
    announceStatus(selectionClearedText);
  }

  function handleFormReset() {
    selectedId = initialSelectedId;
    checkedIds = initialCheckedIds;
  }

  /**
   * Resolve a seed of checked ids against the tree. Ids of nodes a lazy
   * parent has not loaded stay at the end, so a saved check survives until
   * its node loads.
   * @param {ReadonlyArray<Node["id"]>} seed
   * @param {ReadonlyArray<Node>} tree
   * @param {ReturnType<typeof indexTree>} index
   */
  function resolveChecked(seed, tree, index) {
    const ids =
      uncheckedUnloadedIds.size > 0 ? dropUncheckedSubtrees(seed, index) : seed;
    const state = resolveCheckboxState(tree, ids, { cascade });
    const pending = unresolvedIds(ids, index, clearedParents(ids));
    if (pending.length === 0) return state;
    return { ...state, checkedIds: [...state.checkedIds, ...pending] };
  }

  /**
   * Lazy parents the user unchecked before their children loaded, directly
   * or through an ancestor, with `checkMode="deep"`. That uncheck covers the
   * whole subtree, so saved checks under them are dropped once the children
   * load, or at once when no other unloaded parent could hold them.
   * @type {Set<Node["id"]>}
   */
  const uncheckedUnloadedIds = new Set();

  /**
   * Records the unloaded lazy parents in `list` and their subtrees as
   * unchecked, and adds every id visited to `visited`.
   * @param {ReadonlyArray<import("./tree-select-rows.js").TreeSelectBaseNode>} list
   * @param {Set<Node["id"]>} [visited]
   */
  function markUncheckedUnloaded(list, visited) {
    for (const node of list) {
      visited?.add(node.id);
      if (isUnloaded(node)) uncheckedUnloadedIds.add(node.id);
      if (Array.isArray(node.nodes)) markUncheckedUnloaded(node.nodes, visited);
    }
  }

  /**
   * Drops the checks under each unchecked lazy parent whose children have
   * loaded, unless the parent was checked again before they arrived.
   * @param {ReadonlyArray<Node["id"]>} ids
   * @param {ReturnType<typeof indexTree>} index
   * @returns {ReadonlyArray<Node["id"]>}
   */
  function dropUncheckedSubtrees(ids, index) {
    const checked = new Set(ids);
    /** @type {Set<Node["id"]>} */
    const dropped = new Set();
    for (const parentId of [...uncheckedUnloadedIds]) {
      const node = index.byId.get(parentId);
      if (node && isUnloaded(node)) continue;
      uncheckedUnloadedIds.delete(parentId);
      if (node?.nodes && !checked.has(parentId)) {
        markUncheckedUnloaded(node.nodes, dropped);
      }
    }
    return dropped.size > 0 ? ids.filter((id) => !dropped.has(id)) : ids;
  }

  /**
   * Unchecked lazy parents that still hold no check, so they cannot hold a
   * saved one either. Checking a parent again cancels its entry.
   * @param {ReadonlyArray<Node["id"]>} ids
   * @returns {Set<Node["id"]>}
   */
  function clearedParents(ids) {
    if (uncheckedUnloadedIds.size === 0) return uncheckedUnloadedIds;
    const checked = new Set(ids);
    return new Set(
      [...uncheckedUnloadedIds].filter((parentId) => !checked.has(parentId)),
    );
  }

  /**
   * Toggles a check from a user action. A deep uncheck also clears the
   * saved checks under any unloaded parent it covers.
   * @param {Node} node
   * @param {boolean} checked
   */
  function applyToggle(node, checked) {
    if (!checked && cascade) markUncheckedUnloaded([node]);
    applyChecked(
      toggleCheckboxNode(viewNodes, checkedIds, node.id, checked, { cascade }),
    );
  }

  /** @param {ReadonlyArray<Node["id"]>} seed */
  function applyChecked(seed) {
    const state = resolveChecked(seed, viewNodes, treeIndex);
    const { added, removed } = diffIds(checkedIds, state.checkedIds);
    checkedIds = state.checkedIds;
    indeterminateIds = state.indeterminateIds;
    if (added.length > 0 || removed.length > 0) {
      dispatch("check:change", {
        checkedIds: state.checkedIds,
        added,
        removed,
        indeterminateIds: state.indeterminateIds,
      });
      announceStatus(
        selectionCountText(
          checkedCountOf(state.checkedIds),
          $localeContext.locale,
        ),
      );
    }
  }

  /** @param {ReadonlyArray<Node["id"]>} ids */
  function checkedCountOf(ids) {
    return cascade ? countLeaves(viewNodes, new Set(ids)).checked : ids.length;
  }

  /** @param {Node} node */
  function toggleCheck(node) {
    if (readonly || node.disabled) return;
    applyToggle(node, !checkedSet.has(node.id));
  }

  /** @param {Node} node */
  function selectNode(node) {
    if (readonly || node.disabled) return;
    if (node.id === selectedId) {
      open = false;
      return;
    }
    selectedId = node.id;
    dispatch("select", { selectedId: node.id, selectedNode: node });
    close("select");
  }

  /**
   * @param {Node["id"]} nodeId
   * @param {boolean} expanded
   */
  function setExpanded(nodeId, expanded) {
    if (searching) return;
    const node = treeIndex.byId.get(nodeId);
    if (!node || expandedIds.includes(nodeId) === expanded) return;
    expandedIds = expanded
      ? [...expandedIds, nodeId]
      : expandedIds.filter((expandedId) => expandedId !== nodeId);
    dispatch("toggle", { node, expanded });
    if (expanded) loadNode(node);
  }

  /**
   * Open a branch in its column, in place of the branch open there.
   * @param {Node} node
   * @param {boolean} enter Move the highlight into the new column.
   */
  function openBranch(node, enter) {
    const way = [...ancestorIds(node.id, treeIndex), node.id];
    const before = openIds;
    if (!sameIds(expandedIds, way)) expandedIds = way;
    const closed = treeIndex.byId.get(
      before.find((nodeId, depth) => nodeId !== way[depth]),
    );
    if (closed) dispatch("toggle", { node: closed, expanded: false });
    if (!before.includes(node.id)) dispatch("toggle", { node, expanded: true });
    if (enter) pendingColumnId = node.id;
    loadNode(node);
  }

  /** @param {Node} node */
  async function loadAfterUpdate(node) {
    await tick();
    // Not on the server.
    if (wrapperRef) loadNode(node);
  }

  /** @param {Node} node */
  async function loadNode(node) {
    const isLazy =
      node.hasChildren === true && !(node.nodes && node.nodes.length > 0);
    if (!loadChildren || !isLazy || loadedChildren.has(node.id)) return;
    if (loadStates.get(node.id) === "loading") return;
    setLoadState(node.id, "loading");
    announceStatus(loadingNodeText(node));
    try {
      const children = (await loadChildren(node)) ?? [];
      if (destroyed) return;
      loadedChildren = new Map(loadedChildren).set(node.id, children);
      setLoadState(node.id, undefined);
      dispatch("load", { node, nodes: children });
      announceStatus(filterResultsText(children.length, $localeContext.locale));
    } catch (error) {
      if (destroyed) return;
      setLoadState(node.id, "error");
      if (pendingColumnId === node.id) pendingColumnId = undefined;
      // The column of a branch that can be selected keeps the row for it.
      if (!(showsColumns && selectable === "any")) {
        expandedIds = expandedIds.filter(
          (expandedId) => expandedId !== node.id,
        );
      }
      dispatch("load:error", { node, error });
      announceStatus(loadErrorText(node));
    }
  }

  /**
   * @param {Node["id"]} nodeId
   * @param {"loading" | "error" | undefined} state
   */
  function setLoadState(nodeId, state) {
    const next = new Map(loadStates);
    if (state) next.set(nodeId, state);
    else next.delete(nodeId);
    loadStates = next;
  }

  /**
   * What Enter, Space or a click does to a row.
   * @param {import("./tree-select-rows.js").TreeSelectRow<Node>} row
   * @param {boolean} fromKeyboard
   */
  function activateRow(row, fromKeyboard) {
    const node = treeIndex.byId.get(row.node.id);
    if (!node || node.disabled) return;
    if (checkbox) toggleCheck(node);
    else if (showsColumns && row.expandable) openBranch(node, fromKeyboard);
    else if (selectable === "leaf" && row.expandable) {
      setExpanded(node.id, !row.expanded);
    } else selectNode(node);
  }

  /**
   * @param {Event} event
   * @param {import("./tree-select-rows.js").TreeSelectRow<Node>} row
   */
  function handleRowClick(event, row) {
    // A label synthesizes a second click on its checkbox; without this the
    // toggle would run twice and net to no change.
    event.preventDefault();
    if (row.node.disabled) {
      event.stopPropagation();
      return;
    }
    highlightedIndex = rows.indexOf(row);
    pendingColumnId = undefined;
    activateRow(row, false);
  }

  /** @param {number} index */
  function highlightByPointer(index) {
    const row = rows[index];
    if (!row || row.node.disabled) return;
    highlightedIndex = index;
    highlightOrigin = "pointer";
    pendingColumnId = undefined;
  }

  /** @param {number} step */
  function change(step) {
    const { start, end } = keyRange();
    if (end === start) return;
    const from = highlightedIndex === -1 ? -1 : highlightedIndex - start;
    highlightByKey(start + clampIndex(from, step, end - start));
  }

  /** @param {1 | -1} step */
  function changePage(step) {
    change(step * MENU_PAGE_STEP);
  }

  /** @param {string} character */
  function typeaheadSearch(character) {
    const { start, end } = keyRange();
    if (end === start) return;
    const index = typeaheadIndex({
      items: rows.slice(start, end),
      query: typeahead.push(character),
      itemToString: (row) => nodeToString(row.node),
      isDisabled: (row) => Boolean(row.node.disabled),
      index: highlightedIndex === -1 ? -1 : highlightedIndex - start,
    });
    highlightByKey(index === -1 ? -1 : start + index);
  }

  /**
   * Run `move` once an opening menu has rendered its rows.
   * @param {() => void} move
   */
  function whenOpen(move) {
    if (open) {
      move();
      return;
    }
    openMenu("keydown");
    tick().then(move);
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    // Keys that belong to an IME composition are not menu keys.
    if (isImeComposition(event)) return;
    if (effectiveDisabled) return;
    const key = inlineKey(
      event.key,
      $layoutDirection,
      /** @type {Element} */ (event.currentTarget),
    );

    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      const step = key === "ArrowDown" ? 1 : -1;
      if (event.altKey) {
        if (key === "ArrowDown" && !open) openMenu("keydown");
        else if (key === "ArrowUp" && open) close("escape-key");
        return;
      }
      if (open) {
        change(step);
      } else {
        openMenu("keydown");
        // Opening highlights the selected node; start from an end only
        // when it left nothing highlighted.
        tick().then(() => {
          if (highlightedIndex === -1) change(step);
        });
      }
      return;
    }
    if ((key === "ArrowRight" || key === "ArrowLeft") && open && !searching) {
      const row = highlightedRow;
      if (!row) return;
      event.preventDefault();
      if (showsColumns) {
        if (key === "ArrowLeft") {
          if (row.parentId != null) {
            highlightByKey(
              rows.findIndex(
                (above) => above.node.id === row.parentId && !above.whole,
              ),
            );
          }
        } else if (row.expandable) activateRow(row, true);
        return;
      }
      if (key === "ArrowRight") {
        if (!row.expandable) return;
        if (row.expanded) change(1);
        else setExpanded(row.node.id, true);
      } else if (row.expanded) {
        setExpanded(row.node.id, false);
      } else if (row.parentId != null) {
        highlightedIndex = rows.findIndex(
          (candidate) => candidate.node.id === row.parentId,
        );
        highlightOrigin = "keyboard";
      }
      return;
    }
    if (key === "Enter" || (key === " " && !filterable)) {
      event.preventDefault();
      if (!open) {
        openMenu("keydown");
      } else if (highlightedRow && highlightOrigin === "keyboard") {
        activateRow(highlightedRow, true);
      } else if (key === "Enter") {
        close("escape-key");
      }
      return;
    }
    if (key === "Tab") {
      close("escape-key");
      return;
    }
    if (key === "Escape") {
      close("escape-key");
      return;
    }
    if (open && (key === "PageUp" || key === "PageDown")) {
      event.preventDefault();
      changePage(key === "PageDown" ? 1 : -1);
      return;
    }
    if (!filterable && (key === "Home" || key === "End")) {
      event.preventDefault();
      whenOpen(() => {
        const { start, end } = keyRange();
        if (end > start) highlightByKey(key === "Home" ? start : end - 1);
      });
      return;
    }
    if (!filterable && (key === "Delete" || key === "Backspace")) {
      clearFromKeyboard(event);
      return;
    }
    if (filterable && key === "Delete" && value === "") {
      clearFromKeyboard(event);
      return;
    }
    if (!filterable && isTypeaheadKey(event)) {
      event.preventDefault();
      const character = event.key;
      if (open) typeaheadSearch(character);
      else {
        openMenu("keydown");
        tick().then(() => typeaheadSearch(character));
      }
    }
  }

  /** @param {CustomEvent<{ tag: { value?: Node["id"] } }>} event */
  function handleTagClose({ detail }) {
    if (effectiveDisabled || readonly) return;
    const tagId = detail.tag.value;
    if (tagId === undefined) return;
    const node = treeIndex.byId.get(tagId);
    if (!node) return;
    const hadFocus = tagsRef?.contains(document.activeElement);
    applyToggle(node, false);
    // With no tag left to take focus, hand it back to the field.
    if (hadFocus && checkedIds.length === 0) {
      tick().then(() => (filterable ? inputRef : ref)?.focus());
    }
  }

  /** @param {Event} event */
  function handleOutsideInteraction(event) {
    if (
      open &&
      isOutsideClick(event, [wrapperRef, effectivePortalMenu && listRef])
    ) {
      close("outside-click");
    }
  }

  /** @param {Event} event */
  function handleMenuScroll(event) {
    const target = /** @type {HTMLElement} */ (event.target);
    listScrollTop = target.scrollTop;
    menuWindow.noteScroll(target.scrollTop);
  }

  function handleFieldClick() {
    if (effectiveDisabled) return;
    if (open) open = false;
    else openMenu("click");
  }

  // A consumer class and style go on the root, so a margin moves the whole
  // field. The class falls back to "", since Svelte 3 and 4 render an unset
  // class as "undefined" on the server.
  $: ({ class: rootClass, style: rootStyle, ...controlProps } = $$restProps);
</script>

<div
  bind:this={wrapperRef}
  use:dismiss={{
    enabled: open,
    type: ["click", "focusin"],
    handler: handleOutsideInteraction,
  }}
  use:fieldsetDisabled={(value) => (inDisabledFieldset = value)}
  use:formReset={handleFormReset}
  class:bx--tree-select__wrapper={true}
  class:bx--list-box__wrapper={true}
  class:bx--multi-select__wrapper={checkbox}
  class:bx--list-box__wrapper--inline={inline}
  class:bx--dropdown__wrapper--inline={inline && !checkbox && !filterable}
  class:bx--multi-select__wrapper--inline={inline && (checkbox || filterable)}
  class:bx--list-box__wrapper--fluid={isFluid}
  class:bx--list-box__wrapper--fluid--neutral={fluidNeutral}
  class:bx--list-box__wrapper--fluid--hoverable={fluidHoverable}
  class:bx--list-box__wrapper--fluid--invalid={isFluid && showInvalid}
  class:bx--list-box__wrapper--fluid--warning={isFluid && showWarn}
  class:bx--list-box__wrapper--fluid--disabled={isFluid && effectiveDisabled}
  class:bx--list-box__wrapper--fluid--readonly={isFluid && readonly}
  class:bx--list-box__wrapper--fluid--condensed={isFluid && condensed}
  class:bx--multi-select--filterable__wrapper={isFluid &&
    checkbox &&
    filterable}
  class={rootClass ?? ""}
  style={rootStyle}
>
  {#if name}
    {#each formEntries as node (node.id)}
      <input
        type="hidden"
        {name}
        value={node.id}
        disabled={effectiveDisabled}
        {form}
      />
    {/each}
    {#each pendingIds as pendingId (pendingId)}
      <input
        type="hidden"
        {name}
        value={pendingId}
        disabled={effectiveDisabled}
        {form}
      />
    {/each}
    {#if single && !hasFormValue}
      <input
        type="hidden"
        {name}
        value=""
        disabled={effectiveDisabled}
        {form}
      />
    {/if}
  {/if}
  {#if labelText || $$slots.labelChildren}
    <label
      for={id}
      class:bx--label={true}
      class:bx--label--disabled={effectiveDisabled}
      class:bx--visually-hidden={hideLabel}
      class:bx--label--slotted={isFluid && $$slots.labelChildren}
    >
      <slot name="labelChildren">{labelText}</slot>
    </label>
  {/if}
  <ListBox
    class={treeSelectListBoxClass}
    type={inline ? "inline" : "default"}
    disabled={effectiveDisabled}
    invalid={showInvalid}
    invalidText={isFluid ? "" : shownInvalidText}
    invalidId={errorId}
    {open}
    size={effectiveSize}
    warn={showWarn}
    warnText={isFluid ? "" : warnText}
    {warnId}
  >
    <!-- A single-mode search puts the icons after its input, as ComboBox
         does, so the rule that moves them clear of the clear button applies. -->
    {#if !(filterable && single)}
      {#if showInvalid}
        <WarningFilled class="bx--list-box__invalid-icon" />
      {/if}
      {#if showWarn}
        <WarningAltFilled
          class="bx--list-box__invalid-icon bx--list-box__invalid-icon--warning"
        />
      {/if}
    {/if}
    {#if filterable}
      <div
        style={isFluid ? undefined : "display: contents"}
        class:bx--list-box__field--wrapper={isFluid}
        class:bx--list-box__field--wrapper--input-focused={showFluidFieldFocus}
      >
        <div
          bind:this={fieldRef}
          class:bx--list-box__field={true}
          class:bx--list-box__field--wrapper--input-focused={!isFluid &&
            showFieldFocus}
        >
          {#if showsNamesOverSearch}
            <MultiSelectNames
              overlay
              locale={$localeContext.locale}
              names={entryNames}
              bind:cut={namesCut}
            />
          {/if}
          {#if showsPathOverSearch}
            <TreeSelectPath overlay names={pathNames} />
          {/if}
          <input
            bind:this={inputRef}
            bind:value
            aria-invalid={showInvalid ? "true" : undefined}
            aria-required={required ? "true" : undefined}
            title={showsPathOverSearch
              ? pathText
              : showsNamesOverSearch
                ? namesTitle
                : undefined}
            {...controlProps}
            role="combobox"
            tabindex="0"
            autocomplete="off"
            aria-autocomplete="list"
            aria-haspopup={searching ? "listbox" : "tree"}
            aria-expanded={open ? "true" : "false"}
            aria-activedescendant={highlightedId}
            aria-disabled={effectiveDisabled ? "true" : undefined}
            aria-readonly={readonly ? "true" : undefined}
            aria-controls={open ? menuId : undefined}
            aria-describedby={fieldDescribedById}
            class:bx--text-input={true}
            class:bx--text-input--empty={value === ""}
            on:click={() => {
              if (effectiveDisabled) return;
              openMenu("click");
            }}
            on:keydown
            on:keydown={(event) => {
              // Escape stays with `ListBox`, which stops it only when the
              // menu closes so an ancestor Modal stays open.
              if (event.key !== "Escape") event.stopPropagation();
              handleKeydown(event);
            }}
            on:input
            on:input={() => {
              if (!effectiveDisabled && !readonly) openMenu("input");
            }}
            on:keyup
            on:focus
            on:focus={() => {
              fieldFocused = true;
            }}
            on:blur
            on:blur={() => {
              fieldFocused = false;
            }}
            on:paste
            disabled={effectiveDisabled}
            {readonly}
            placeholder={showsNamesOverSearch ? undefined : placeholder}
            {id}
          />
          {#if single && showInvalid}
            <WarningFilled class="bx--list-box__invalid-icon" />
          {/if}
          {#if single && showWarn}
            <WarningAltFilled
              class="bx--list-box__invalid-icon bx--list-box__invalid-icon--warning"
            />
          {/if}
          {#if value && !readonly}
            <ListBoxSelection
              on:clear={clearSearch}
              translateWithId={translateWithIdSelection}
              disabled={effectiveDisabled}
              {readonly}
            />
          {/if}
          <ListBoxMenuIcon
            on:click={(event) => {
              if (effectiveDisabled) return;
              event.stopPropagation();
              handleFieldClick();
            }}
            {translateWithId}
            {open}
          />
        </div>
      </div>
    {:else}
      <!-- MultiSelect draws its focus ring on this wrapper; Dropdown's field
           carries it itself, so the wrapper only exists for fluid there. -->
      <div
        style={checkbox || isFluid ? undefined : "display: contents"}
        class:bx--list-box__field--wrapper={checkbox || isFluid}
        class:bx--list-box__field--wrapper--input-focused={checkbox || isFluid
          ? isFluid
            ? showFluidFieldFocus
            : showFieldFocus
          : false}
      >
        <ListBoxField
          aria-invalid={showInvalid || undefined}
          aria-required={required || undefined}
          title={namesTitle}
          {...controlProps}
          class={single && canClear
            ? "bx--list-box__field bx--list-box__field--clearable"
            : "bx--list-box__field"}
          role="combobox"
          tabindex="0"
          aria-haspopup="tree"
          aria-expanded={open ? "true" : "false"}
          aria-activedescendant={highlightedId}
          aria-controls={open ? menuId : undefined}
          aria-describedby={fieldDescribedById}
          bind:ref
          on:focus={() => {
            fieldFocused = true;
          }}
          on:click={handleFieldClick}
          on:keydown={(event) => {
            if (effectiveDisabled) return;
            // The native button would synthesize a click from these keys.
            if (
              event.key === " " ||
              event.key === "Enter" ||
              event.key === "ArrowUp" ||
              event.key === "ArrowDown"
            ) {
              event.preventDefault();
            }
            handleKeydown(event);
          }}
          on:blur={() => {
            fieldFocused = false;
          }}
          {id}
          disabled={effectiveDisabled}
          {readonly}
        >
          {#if showsNames}
            <MultiSelectNames
              locale={$localeContext.locale}
              names={entryNames}
              bind:cut={namesCut}
            />
          {:else if pathNames.length > 0}
            <span
              class:bx--list-box__label={true}
              class:bx--tree-select__path-label={true}
              title={pathText}
            >
              <span class:bx--visually-hidden={true}>{pathText}</span>
              <TreeSelectPath names={pathNames} fitsText={inline} />
            </span>
          {:else}
            <span
              class:bx--list-box__label={true}
              class:bx--list-box__label--rtl={hasRtlLetters(
                selectedText || label || "",
              )}
              title={selectedText || undefined}
              >{selectedText || label || ""}</span
            >
          {/if}
          {#if single && canClear}
            <ListBoxSelection
              on:clear
              on:clear={() => clear({ open: openOnClear })}
              translateWithId={translateWithIdSelection}
              disabled={effectiveDisabled}
              {readonly}
            />
          {/if}
          <ListBoxMenuIcon {open} {translateWithId} />
        </ListBoxField>
      </div>
    {/if}
    {#if required}
      <ListBoxRequiredInput
        hasValue={hasFormValue}
        disabled={effectiveDisabled}
        {readonly}
        focusTarget={filterable ? inputRef : ref}
        {form}
        on:invalid={() => (requiredError = true)}
        on:reset={() => (requiredError = false)}
      />
    {/if}
    {#if open}
      <ListBoxMenu
        role={searching ? "listbox" : "tree"}
        aria-label={menuAriaLabel}
        {id}
        portal={effectivePortalMenu}
        portalHostClass="{kindClass} bx--tree-select bx--list-box--expanded{inline
          ? ' bx--tree-select--inline bx--list-box--inline'
          : ''}"
        {open}
        anchor={filterable ? fieldRef : ref}
        {direction}
        align={showsColumns ? "start" : menuAlign}
        {highlightedId}
        twoLine={searching}
        summary={checkbox}
        highlightScroll={highlightOrigin !== "pointer" && !showsColumns}
        aria-multiselectable={checkbox ? "true" : undefined}
        aria-readonly={readonly ? "true" : undefined}
        aria-busy={loading ? "true" : undefined}
        on:scroll
        on:scroll={handleMenuScroll}
        on:mouseleave={() => {
          highlightedIndex = -1;
          highlightOrigin = null;
        }}
        bind:ref={listRef}
        style={showsColumns
          ? columnsStyle
          : isWindowed
            ? `max-height: ${menuRoom}; overflow-y: auto; ${menuWidthStyle}`
            : effectivePortalMenu || checkbox
              ? `max-height: ${menuRoom}; ${menuWidthStyle}`
              : menuWidthStyle || undefined}
      >
        {#if found?.similar}
          <ListBoxMenuStatus>{similarText(value.trim())}</ListBoxMenuStatus>
        {/if}
        {#if showsColumns}
          <!-- The space below the rows of a column must not take the focus from
               the field either. -->
          <!-- svelte-ignore a11y-no-static-element-interactions -->
          <div
            bind:this={columnsRef}
            class:bx--tree-select__columns={true}
            on:mousedown|preventDefault
          >
            {#each columns as column, depth (column.parent ? column.parent.id : null)}
              {@const parentId = column.parent
                ? rowDomId(column.parent.id, id, treeIndex)
                : undefined}
              {@const start = columnStarts[depth]}
              <TreeSelectColumn
                rows={column.rows}
                id={parentId ? `${parentId}-column` : undefined}
                labelledBy={parentId ? `${parentId}-text` : undefined}
                width={columnRoom.columnWidth}
                height={columnRoom.height}
                size={effectiveSize}
                fluidRows={hasFluidMenuItems}
                {virtualize}
                highlightedIndex={depth === highlightedColumn &&
                highlightOrigin === "keyboard"
                  ? highlightedIndex - start
                  : -1}
                initialIndex={column.rows.findIndex(
                  (row) => row.expanded || row.node.id === selectedId,
                )}
                on:scroll
                let:row
              >
                {@const nodeId = row.node.id}
                {@const rowId = rowDomId(nodeId, id, treeIndex, row.whole)}
                {@const text = nodeToString(row.node)}
                {@const loadState = row.whole
                  ? undefined
                  : loadStates.get(nodeId)}
                <TreeSelectRow
                  {row}
                  column
                  treeId={id}
                  ordinal={treeIndex.ordinalById.get(nodeId)}
                  optionId={rowId}
                  ownsId={row.expanded && columns.length > depth + 1
                    ? `${rowId}-column`
                    : undefined}
                  text={row.whole ? allText(text) : text}
                  selected={selectedId === nodeId &&
                    (selectable !== "any" || !row.expandable)}
                  {readonly}
                  {loadState}
                  errorText={loadState === "error"
                    ? loadErrorText(row.node)
                    : ""}
                  on:click={(event) => handleRowClick(event, row)}
                  on:mouseenter={() => highlightByPointer(rows.indexOf(row))}
                />
                <svelte:fragment slot="end">
                  {#if depth === 0 && showEmpty}
                    <ListBoxMenuStatus>
                      <slot name="empty" {value}>{emptyText}</slot>
                    </ListBoxMenuStatus>
                  {/if}
                  {#if depth === 0 && loading}
                    <ListBoxMenuStatus>
                      <InlineLoading description={loadingText} />
                    </ListBoxMenuStatus>
                  {/if}
                </svelte:fragment>
              </TreeSelectColumn>
            {/each}
          </div>
        {:else if isVirtualized}
          <VirtualWindow
            {totalHeight}
            {offsetY}
            scrollTop={listScrollTop}
            pinned={isPinned}
          >
            {#each itemsToRender as row (row.node.id)}
              {@const nodeId = row.node.id}
              <TreeSelectRow
                {row}
                treeId={id}
                ordinal={treeIndex.ordinalById.get(nodeId)}
                optionId={rowDomId(nodeId, id, treeIndex)}
                text={nodeToString(row.node)}
                {checkbox}
                checked={checkedSet.has(nodeId)}
                indeterminate={indeterminateSet.has(nodeId)}
                selected={selectedId === nodeId}
                {readonly}
                flat={searching}
                indices={foundIndices(found, row.node)}
                place={searching
                  ? placeOf(row.node, treeIndex, nodeToString)
                  : ""}
                count={searching
                  ? ""
                  : branchCount(
                      nodeId,
                      leafCounts,
                      branchCountText,
                      $localeContext.locale,
                    )}
                loadState={loadStates.get(nodeId)}
                errorText={loadStates.get(nodeId) === "error"
                  ? loadErrorText(row.node)
                  : ""}
                on:click={(event) => handleRowClick(event, row)}
                on:mousedown={(event) => {
                  // Keep focus on the field so screen readers don't
                  // re-announce it on every row click.
                  event.preventDefault();
                }}
                on:mouseenter={() => highlightByPointer(rows.indexOf(row))}
                on:toggle={() => setExpanded(nodeId, !row.expanded)}
              />
            {/each}
          </VirtualWindow>
        {:else}
          {#each itemsToRender as row (row.node.id)}
            {@const nodeId = row.node.id}
            <TreeSelectRow
              {row}
              treeId={id}
              ordinal={treeIndex.ordinalById.get(nodeId)}
              optionId={rowDomId(nodeId, id, treeIndex)}
              text={nodeToString(row.node)}
              {checkbox}
              checked={checkedSet.has(nodeId)}
              indeterminate={indeterminateSet.has(nodeId)}
              selected={selectedId === nodeId}
              {readonly}
              flat={searching}
              indices={foundIndices(found, row.node)}
              place={searching
                ? placeOf(row.node, treeIndex, nodeToString)
                : ""}
              count={searching
                ? ""
                : branchCount(
                    nodeId,
                    leafCounts,
                    branchCountText,
                    $localeContext.locale,
                  )}
              loadState={loadStates.get(nodeId)}
              errorText={loadStates.get(nodeId) === "error"
                ? loadErrorText(row.node)
                : ""}
              on:click={(event) => handleRowClick(event, row)}
              on:mousedown={(event) => {
                event.preventDefault();
              }}
              on:mouseenter={() => highlightByPointer(rows.indexOf(row))}
              on:toggle={() => setExpanded(nodeId, !row.expanded)}
            />
          {/each}
        {/if}
        {#if showEmpty && !showsColumns}
          <ListBoxMenuStatus>
            <slot name="empty" {value}>{emptyText}</slot>
          </ListBoxMenuStatus>
        {/if}
        {#if loading && !showsColumns}
          <ListBoxMenuStatus>
            <InlineLoading description={loadingText} />
          </ListBoxMenuStatus>
        {/if}
        {#if checkbox}
          <ListBoxMenuSummary
            text={selectionSummaryText(checkedCount, $localeContext.locale)}
            clearText={canClear ? clearText : ""}
            on:clear={clearFromMenu}
          />
        {/if}
      </ListBoxMenu>
    {/if}
  </ListBox>
  {#if isFluid}
    <hr class:bx--list-box__divider={true} />
  {/if}
  {#if isFluid && showInvalid}
    <div
      id={errorId}
      class:bx--form-requirement={true}
      role={shownInvalidText ? "alert" : undefined}
    >
      {shownInvalidText || ""}
    </div>
  {/if}
  {#if isFluid && showWarn}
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
  {#if checkbox && selectionDisplay === "tags" && shownEntries.length > 0}
    <div
      bind:this={tagsRef}
      class:bx--multi-select__tags={true}
      class:bx--multi-select__tags--collapse={tagOverflow === "collapse"}
    >
      <TagSet
        id="{id}-tags"
        navigation="roving"
        multiline={tagOverflow === "wrap"}
        overflowMode="popover"
        size={tagSize}
        on:close:tag={handleTagClose}
      >
        {#each shownEntries.slice(0, tagLimit) as node (node.id)}
          <Tag
            filter={!readonly}
            disabled={effectiveDisabled || !!node.disabled}
            value={node.id}
            title={removeTagText}
            maxWidth="13rem">{nodeToString(node)}</Tag
          >
        {/each}
        {#if shownEntries.length > tagLimit}
          <Tag type="outline"
            >{tagLimitText(
              shownEntries.length - tagLimit,
              $localeContext.locale,
            )}</Tag
          >
        {/if}
      </TagSet>
    </div>
  {/if}
  {#if readonly}
    <span id={readonlyId} class:bx--visually-hidden={true}>{readonlyText}</span>
  {/if}
  {#if entryNames.length > 0}
    <span id={entriesId} class:bx--visually-hidden={true}
      >{selectionCountText(checkedCount, $localeContext.locale)}: {entryNames
        .slice(0, 10)
        .join(", ")}</span
    >
  {/if}
  {#if showsPathOverSearch}
    <span id={entriesId} class:bx--visually-hidden={true}>{pathText}</span>
  {/if}
  {#if hasClearDescription}
    <span id={selectionId} class:bx--visually-hidden={true}
      >{clearSelectionText}</span
    >
  {/if}
  <!-- Live region for selection announcements. Always rendered (even while
       empty) so assistive tech registers the region before its text changes. -->
  <span role="status" aria-live="polite" class:bx--visually-hidden={true}
    >{statusText}</span
  >
</div>
