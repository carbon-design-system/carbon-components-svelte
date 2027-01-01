<script>
  /**
   * Specify the toolbar size.
   * If unset, the size is inherited from the parent `DataTable`
   * ("xs" for "compact", "sm" for "short", "default" otherwise).
   * A field in the toolbar is as high as the toolbar (24px, 32px or 48px)
   * unless it has a `size` of its own.
   * Also accepts Carbon v11's `"lg"` (`"default"`).
   * @type {"xs" | "sm" | "default" | "lg" | undefined}
   */
  export let size = undefined;

  /**
   * Specify the ARIA label for the toolbar.
   * Defaults to "data table toolbar" inside a `DataTable`, and to no label
   * outside one.
   * @type {string | undefined}
   */
  export let ariaLabel = undefined;

  /** Set to `true` to keep the toolbar pinned while its scroll container scrolls. */
  export let sticky = false;

  /**
   * Distance from the top edge while stuck. Numbers are treated as pixels;
   * strings may be any CSS length (for example `"3rem"`).
   *
   * If unset, defaults to `0`, or to the fixed UI Shell header height
   * (48px) when a `Header` is rendered on the page, with the `ShellBanner`
   * above it, so the toolbar doesn't stick underneath them. Set explicitly
   * (including `0`) to opt out.
   *
   * Set to `"stack"` to stick below the `Header` (when the page scrolls)
   * and every sticky `PageHeader`, `Toolbar` or `sticky` action element
   * above it in the same scroll container. The offset is measured after
   * mount, so the server renders none.
   * @type {"stack" | number | string | undefined}
   */
  export let stickyOffset = undefined;

  /**
   * Read whether the `sticky` toolbar is stuck: pinned at `stickyOffset`
   * while content scrolls under it. Always `false` on the server and until
   * the toolbar sticks. While stuck, the toolbar has the
   * `bx--table-toolbar--stuck` class.
   * @bindable readonly
   */
  export let stuck = false;

  /**
   * Specify what happens when the controls in `ToolbarContent` don't fit on
   * one row. `"visible"` keeps them in the row, where they shrink.
   * `"popover"` moves the whole `ToolbarContent` into a popover behind a
   * "More" button when the row is narrower than the controls need, and
   * back when it is wide enough. A persistent `ToolbarSearch` placed before
   * `ToolbarContent` stays in the row and shrinks to 8rem first. The server
   * renders every control in the row.
   * @type {"visible" | "popover"}
   */
  export let overflow = "visible";

  /** Specify the name and tooltip of the button that opens the popover. */
  export let moreText = "More";

  /**
   * Read whether `ToolbarContent` is in the popover, with
   * `overflow="popover"`. Always `false` on the server and until the
   * toolbar is measured. Bind it to show labels in the popover that the row
   * hides, such as a `Toggle`'s with `hideLabel={!collapsed}`.
   * @bindable readonly
   */
  export let collapsed = false;

  import { getContext, setContext } from "svelte";
  import { derived, writable } from "svelte/store";
  import { getNavStores } from "../UIShell/nav-store.js";
  import { FORM_SIZE_CONTEXT_KEY } from "../constants/context-keys.js";
  import { toCssLength } from "../utils/css-length.js";
  import { createIdScope } from "../utils/id-scope.js";
  import { normalizeToolbarSize } from "../utils/size-aliases.js";
  import { sticky as stickyAction } from "../utils/sticky.js";

  const { shellBottom } = getNavStores();

  /** @type {null | HTMLElement} */
  let ref = null;

  // `ToolbarContent` draws its popover's id from this scope.
  createIdScope($$restProps.id, "toolbar");

  const dataTableCtx = getContext("carbon:DataTable");
  /** @type {import("svelte/store").Writable<"compact" | "short" | "medium" | "tall" | undefined> | undefined} */
  const tableSize = dataTableCtx?.tableSize;

  /** @type {Record<"compact" | "short" | "medium" | "tall", "xs" | "sm" | "default">} */
  const TOOLBAR_SIZE_BY_TABLE_SIZE = {
    compact: "xs",
    short: "sm",
    medium: "default",
    tall: "default",
  };

  // `$tableSize` is safe when `tableSize` is undefined: Svelte's auto-subscription no-ops on null/undefined stores.
  $: inheritedSize = $tableSize
    ? TOOLBAR_SIZE_BY_TABLE_SIZE[$tableSize]
    : undefined;
  $: effectiveAriaLabel =
    ariaLabel ?? (dataTableCtx ? "data table toolbar" : undefined);
  $: effectiveSize = normalizeToolbarSize(size) ?? inheritedSize ?? "default";
  $: effectiveStickyOffset = stickyOffset ?? $shellBottom;

  /**
   * @type {import("svelte/store").Writable<"xs" | "sm" | "default">}
   */
  const toolbarSize = writable(effectiveSize);
  $: toolbarSize.set(effectiveSize);

  /** @type {import("svelte/store").Readable<"xs" | "sm" | "xl">} */
  const fieldSize = derived(toolbarSize, ($size) =>
    $size === "default" ? "xl" : $size,
  );
  setContext(FORM_SIZE_CONTEXT_KEY, fieldSize);

  /** @type {import("svelte/store").Writable<"visible" | "popover">} */
  const overflowMode = writable(overflow);
  $: overflowMode.set(overflow);

  /** @type {import("svelte/store").Writable<string>} */
  const sharedMoreText = writable(moreText);
  $: sharedMoreText.set(moreText);

  /**
   * @type {import("svelte/store").Writable<boolean>}
   */
  const overflowVisible = writable(false);

  /**
   * @type {import("svelte/store").Writable<boolean>}
   */
  const batchActionsActive = writable(false);

  /** @param {boolean} value */
  function handleStuck(value) {
    stuck = value;
  }

  /** @param {boolean} value */
  function setCollapsed(value) {
    collapsed = value;
  }

  // While `ToolbarContent`'s popover is open, the toolbar stacks above the
  // page that follows it, such as a table's sticky header or another
  // toolbar, so the popover is not drawn under them.
  let raised = false;

  /** @param {boolean} value */
  function setRaised(value) {
    raised = value;
  }

  setContext("carbon:Toolbar", {
    overflowVisible,
    /** @type {(visible: boolean) => void} */
    setOverflowVisible: overflowVisible.set,
    batchActionsActive,
    /** @type {() => HTMLElement | null} */
    getRef: () => ref,
    toolbarSize,
    overflowMode,
    moreText: sharedMoreText,
    setCollapsed,
    setRaised,
  });
</script>

<section
  bind:this={ref}
  tabindex="-1"
  aria-label={effectiveAriaLabel}
  class:bx--table-toolbar={true}
  class:bx--table-toolbar--xs={effectiveSize === "xs"}
  class:bx--table-toolbar--small={effectiveSize === "sm"}
  class:bx--table-toolbar--normal={effectiveSize === "default"}
  class:bx--table-toolbar--sticky={sticky}
  class:bx--table-toolbar--stuck={stuck}
  class:bx--table-toolbar--overflow-popover={overflow === "popover"}
  class:bx--table-toolbar--raised={raised}
  style:overflow={$overflowVisible ? "visible" : undefined}
  style:z-index={raised || sticky ? undefined : 1}
  style:top={sticky && stickyOffset !== "stack"
    ? toCssLength(effectiveStickyOffset)
    : undefined}
  {...$$restProps}
  use:stickyAction={{
    enabled: sticky,
    offset: effectiveStickyOffset,
    onChange: handleStuck,
  }}
>
  <slot />
</section>
