<script>
  /**
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   */

  /**
   * @restProps {header}
   * @slot {{}} - Page content rendered after the header. `TabContent` placed here pairs with the `Tabs` in the `tabs` slot.
   * @slot {{}} breadcrumb - A `Breadcrumb` with its `BreadcrumbItem`s.
   * @slot {{}} breadcrumbEnd - Small actions at the end of the breadcrumb row.
   * @slot {{}} titleChildren - Rich title content inside the heading. Overrides `title`.
   * @slot {{}} titleStart - An icon or `UserAvatar` before the title.
   * @slot {{}} titleEnd - A status `Tag`, indicator, or small actions after the title.
   * @slot {{}} description - Longer rich text below the subtitle.
   * @slot {{}} meta - Key facts between the title and the tabs, such as a `DescriptionList`, `BigNumber`s, or a `TagSet`.
   * @slot {{}} tabs - A `Tabs` with its `Tab`s and `TabContent`s.
   * @slot {{}} tabsEnd - Controls at the end of the tabs row, such as a time range `Dropdown`.
   * @slot {{}} actions - A `ButtonSet` or `ActionSet` with its `Button`s.
   */

  /**
   * Specify the page title.
   * @type {string | undefined}
   */
  export let title = undefined;

  /**
   * Specify short eyebrow text above the title, such as the parent section
   * or resource type.
   * @type {string | undefined}
   */
  export let eyebrow = undefined;

  /**
   * Specify an icon to render before the eyebrow text.
   * @type {Icon | undefined}
   */
  export let eyebrowIcon = /** @type {Icon | undefined} */ (undefined);

  /**
   * Specify the page subtitle.
   * @type {string | undefined}
   */
  export let subtitle = undefined;

  /**
   * Set to `true` to stick the header to the top of its nearest scroll
   * container while the page scrolls, offset by `stickyOffset`. Reuses
   * `Box`'s own `position="sticky"` and `top` — see `Box.svelte`.
   *
   * Set to `"compact"` to keep only one row with the title and the
   * `actions`, and the tabs below it. The header scrolls until that much
   * of it is left, and the content under it doesn't move. In a window
   * lower than 480px the tabs scroll away too.
   * @type {boolean | "compact"}
   */
  export let sticky = false;

  /**
   * Set how far from the top of the scroll container a `sticky` header
   * sticks, such as `"3rem"` to clear a UI Shell `Header`. Numbers `0`–`13`
   * use the shared layout scale; strings accept any CSS length.
   *
   * Set to `"stack"` to stick below the UI Shell `Header` (when the page
   * scrolls) and every sticky `PageHeader`, `Toolbar` or `sticky` action
   * element above it in the same scroll container. The offset is measured
   * after mount, so the server renders none.
   * @type {"stack" | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | string}
   */
  export let stickyOffset = 0;

  /**
   * Read whether the `sticky` header is stuck: pinned at `stickyOffset`
   * while content scrolls under it. With `sticky="compact"`, that is while
   * only its one row shows. Always `false` on the server and until
   * the header sticks. While stuck, the header has the
   * `bx--page-header--stuck` class.
   * @bindable readonly
   */
  export let stuck = false;

  /**
   * Set the header background using a Carbon layer token. Use `"layer-01"`
   * to set the header apart from a `"background"` page body.
   * @type {"background" | "layer-01" | "layer-02"}
   */
  export let fill = "background";

  /**
   * Set to `true` to align the header, and the page body in the default
   * slot, with a `Grid`: the same max width, centering, and breakpoint
   * padding as a `Grid`'s container, so the title lines up with a
   * `Column`'s content. In this mode the body is the grid container, so
   * place `Row`s in it directly. Set to `"full-width"` to match a
   * `Grid fullWidth`, which drops the max width.
   * @type {boolean | "full-width"}
   */
  export let grid = false;

  /**
   * Specify the header size. `"sm"` uses a smaller title and tighter
   * vertical spacing, for nested or detail pages.
   * @type {"default" | "sm"}
   */
  export let size = "default";

  /** Set to `true` to hide the border below the header. */
  export let hideDivider = false;

  /**
   * Obtain a reference to the rendered `<header>` element.
   * @type {null | HTMLElement}
   * @bindable readonly
   */
  export let ref = null;

  import { onMount, setContext } from "svelte";
  import Box from "../Box/Box.svelte";
  import Heading from "../Heading/Heading.svelte";
  import Text from "../Text/Text.svelte";
  import { observeResize } from "../utils/shared-observer.js";
  import { stickyContainer } from "../utils/sticky-stack.js";
  import { sticky as stickyAction } from "../utils/sticky.js";
  import { addPooledListener } from "../utils/window-listener-pool.js";
  import PageHeaderBody from "./PageHeaderBody.svelte";

  /**
   * The first `Tabs` slotted into the header, shared with the body.
   * @type {undefined | import("../Tabs/Tabs.svelte").CarbonTabsContext}
   */
  let tabsContext;

  /** @type {null | HTMLDivElement} */
  let bodyRef = null;

  /**
   * The registered `Tabs`' `type`, reported by `Tabs` itself.
   * @type {undefined | "default" | "container"}
   */
  let tabsType;

  setContext("carbon:PageHeader", {
    /**
     * Returns the element holding the tab panels, a setter for the tabs'
     * `type` and an `unregister` for when the tabs are destroyed, or
     * `undefined` when another `Tabs` already registered.
     * @type {(context: import("../Tabs/Tabs.svelte").CarbonTabsContext) => undefined | { getBody: () => HTMLDivElement | null; setType: (type: "default" | "container") => void; unregister: () => void }}
     */
    registerTabs: (context) => {
      if (tabsContext) return undefined;
      tabsContext = context;
      return {
        getBody: () => bodyRef,
        setType: (type) => {
          tabsType = type;
        },
        unregister: () => {
          tabsContext = undefined;
          tabsType = undefined;
        },
      };
    },
    /** @type {() => undefined | import("../Tabs/Tabs.svelte").CarbonTabsContext} */
    getTabs: () => tabsContext,
  });

  /** @type {undefined | ReturnType<typeof stickyAction>} */
  let stickyHandle;

  /** @param {boolean} value */
  function handleStuck(value) {
    stuck = value;
  }

  // `Box`'s scale, in rem. It sets a number as a class, which a `calc()`
  // can't read.
  const SCALE = [0, 0.125, 0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 10];
  const COMPACT_CLASS = "bx--page-header--compact";
  const TUCK = "--ccs-page-header-tuck";

  // How much taller the whole header is than its compact row, in pixels:
  // what scrolls away before the header sticks.
  let tuck = 0;

  /** @type {null | HTMLDivElement} */
  let contentRef = null;

  // Both heights are read in place, since either changes with the content
  // and the width. The header is held at its own height meanwhile: scroll
  // anchoring would move the page by a difference it saw in between.
  function measureTuck() {
    if (!ref || !contentRef) return;
    ref.classList.remove(COMPACT_CLASS);
    const full = ref.getBoundingClientRect().height;
    ref.style.boxSizing = "border-box";
    ref.style.height = `${full}px`;
    ref.classList.add(COMPACT_CLASS);
    const style = getComputedStyle(ref);
    const row =
      contentRef.getBoundingClientRect().height +
      Number.parseFloat(style.paddingTop) +
      Number.parseFloat(style.paddingBottom) +
      Number.parseFloat(style.borderBottomWidth);
    tuck = Math.max(0, full - row);
    ref.style.setProperty(TUCK, `${tuck}px`);
    ref.classList.toggle(COMPACT_CLASS, stuck && tuck > 0);
    ref.style.removeProperty("height");
    ref.style.removeProperty("box-sizing");
  }

  // The rest of the header stays in the page for a screen reader and the
  // Tab key. Focus that lands in it brings it back into view.
  /** @param {FocusEvent} event */
  function revealFocused(event) {
    if (!isCompact || !ref) return;
    let node = /** @type {Element | null} */ (event.target);
    while (node && node !== ref) {
      if (getComputedStyle(node).clipPath === "inset(50%)") {
        const top = ref.getBoundingClientRect().top;
        ref.style.position = "static";
        const distance = ref.getBoundingClientRect().top - top - tuck;
        ref.style.removeProperty("position");
        stickyContainer(ref).scrollBy({ top: distance, behavior: "instant" });
        return;
      }
      node = node.parentElement;
    }
  }

  /** @param {boolean} enabled */
  function syncCompact(enabled) {
    stopCompact();
    stopCompact = () => {};
    const node = ref;
    const content = contentRef;
    if (!enabled || !node || !content) return;
    measureTuck();
    const stops = [
      observeResize(content, measureTuck),
      // A window lower than 480px has no tabs in the row.
      addPooledListener("resize", measureTuck),
    ];
    node.addEventListener("focusin", revealFocused);
    stopCompact = () => {
      for (const stop of stops) stop();
      node.removeEventListener("focusin", revealFocused);
      node.style.removeProperty(TUCK);
      tuck = 0;
    };
  }

  /** @type {() => void} */
  let stopCompact = () => {};
  let mounted = false;

  $: canCompact = sticky === "compact";
  $: isCompact = canCompact && stuck && tuck > 0;
  $: if (mounted) syncCompact(canCompact);

  $: stickyOptions = {
    enabled: !!sticky,
    offset:
      stickyOffset === "stack" ? /** @type {const} */ ("stack") : undefined,
    tuck,
    onChange: handleStuck,
  };
  $: top =
    !sticky || stickyOffset === "stack"
      ? undefined
      : canCompact
        ? `calc(${typeof stickyOffset === "number" ? `${SCALE[stickyOffset]}rem` : stickyOffset} - var(${TUCK}, 0px))`
        : stickyOffset;

  // `Box` renders the root, so the action runs here on its element. It
  // reads the offset from the element, since `Box` maps scale steps to
  // classes.
  onMount(() => {
    stickyHandle = stickyAction(
      /** @type {HTMLElement} */ (ref),
      stickyOptions,
    );
    mounted = true;
    return () => {
      stopCompact();
      stickyHandle?.destroy();
    };
  });

  // The action reads a new `stickyOffset` once it has rendered.
  $: stickyHandle?.update(stickyOptions);

  $: containerTabs = tabsType === "container";

  $: pageHeaderClass = [
    "bx--page-header",
    // Container tabs connect the selected tab to the surface below; a
    // divider would cut between them.
    !hideDivider && !containerTabs && "bx--page-header--divider",
    containerTabs && "bx--page-header--container-tabs",
    stuck && "bx--page-header--stuck",
    isCompact && COMPACT_CLASS,
    size === "sm" && "bx--page-header--sm",
    grid && "bx--page-header--grid",
    grid === "full-width" && "bx--page-header--grid-full-width",
    $$restProps.class,
  ]
    .filter(Boolean)
    .join(" ");
</script>

<Box
  {...$$restProps}
  bind:ref
  tag="header"
  {fill}
  position={sticky ? "sticky" : undefined}
  {top}
  class={pageHeaderClass}
>
  <div bind:this={contentRef} class:bx--page-header__content={true}>
    {#if $$slots.breadcrumb || $$slots.breadcrumbEnd}
      <div class:bx--page-header__breadcrumb-row={true}>
        <slot name="breadcrumb" />{#if $$slots.breadcrumbEnd}
          <div class:bx--page-header__breadcrumb-end={true}>
            <slot name="breadcrumbEnd" />
          </div>
        {/if}
      </div>
    {/if}

    <div class:bx--page-header__title-row={true}>
      <div class:bx--page-header__title-group={true}>
        {#if eyebrow}
          <Text
            tag="div"
            type="label-01"
            color="secondary"
            class="bx--page-header__eyebrow"
          >
            {#if eyebrowIcon}
              <svelte:component this={eyebrowIcon} />
            {/if}
            <span>{eyebrow}</span>
          </Text>
        {/if}
        {#if title || $$slots.titleChildren || $$slots.titleStart || $$slots.titleEnd}
          <div class:bx--page-header__title-line={true}>
            {#if $$slots.titleStart}
              <div class:bx--page-header__title-start={true}>
                <slot name="titleStart" />
              </div>
            {/if}
            {#if title || $$slots.titleChildren}
              <Heading
                type={size === "sm" ? "heading-03" : "heading-04"}
                class="bx--page-header__title"
              >
                <slot name="titleChildren">{title}</slot>
              </Heading>
            {/if}
            {#if $$slots.titleEnd}
              <div class:bx--page-header__title-end={true}>
                <slot name="titleEnd" />
              </div>
            {/if}
          </div>
        {/if}
        {#if subtitle}
          <Text
            type="body-compact-01"
            color="secondary"
            class="bx--page-header__subtitle"
          >
            {subtitle}
          </Text>
        {/if}
        {#if $$slots.description}
          <Text tag="div" type="body-01" class="bx--page-header__description">
            <slot name="description" />
          </Text>
        {/if}
      </div>
      {#if $$slots.actions}
        <div class:bx--page-header__actions={true}>
          <slot name="actions" />
        </div>
      {/if}
    </div>

    {#if $$slots.meta}
      <div class:bx--page-header__meta={true}>
        <slot name="meta" />
      </div>
    {/if}

    {#if $$slots.tabs || $$slots.tabsEnd}
      <div
        class:bx--page-header__tabs-row={true}
        class:bx--page-header__tabs-row--with-end={$$slots.tabsEnd}
      >
        <slot name="tabs" />{#if $$slots.tabsEnd}
          <div class:bx--page-header__tabs-end={true}>
            <slot name="tabsEnd" />
          </div>
        {/if}
      </div>
    {/if}
  </div>
</Box>

{#if $$slots.default}
  <PageHeaderBody bind:ref={bodyRef}>
    <slot />
  </PageHeaderBody>
{/if}
