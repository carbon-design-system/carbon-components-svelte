<script>
  /**
   * @restProps {div}
   */

  import { getContext, onMount, tick } from "svelte";
  import Button from "../Button/Button.svelte";
  import BuiltinOverflowMenuHorizontal from "../icons/OverflowMenuHorizontal.svelte";
  import { dismiss } from "../utils/dismiss.js";
  import { focusQuietly, returnFocusOnClose } from "../utils/focus.js";
  import { createFrameJob } from "../utils/frame-batch.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { isOutsideClick } from "../utils/is-outside-click.js";
  import { observeResize } from "../utils/shared-observer.js";
  import { selectorTabbable } from "../utils/trap-focus.js";
  import { shouldCollapseToolbar } from "./toolbar-overflow.js";

  const { OverflowMenuHorizontal = BuiltinOverflowMenuHorizontal } =
    getIconContext();

  const ctx = getContext("carbon:Toolbar") ?? {};
  /** @type {import("svelte/store").Readable<"visible" | "popover"> | undefined} */
  const overflowMode = ctx.overflowMode;
  /** @type {import("svelte/store").Readable<string> | undefined} */
  const moreText = ctx.moreText;
  /** @type {import("svelte/store").Readable<"xs" | "sm" | "default"> | undefined} */
  const toolbarSize = ctx.toolbarSize;

  const panelId = useId("toolbar-content");

  /** @type {Record<"xs" | "sm" | "default", "xs" | "small" | "default">} */
  const TRIGGER_SIZE = { xs: "xs", sm: "small", default: "default" };
  // `Button` marks an icon-only ghost button pressed or not. The trigger is
  // not a toggle.
  const NOT_A_TOGGLE = { "aria-pressed": undefined };

  let batchActionsActive = false;

  /** @type {undefined | (() => void)} */
  let unsubscribe;
  if (ctx?.batchActionsActive) {
    unsubscribe = ctx.batchActionsActive.subscribe(
      /** @param {boolean} value */
      (value) => {
        batchActionsActive = value;
      },
    );
  }

  $: inertProps = batchActionsActive ? { inert: true } : {};
  $: popover = $overflowMode === "popover";

  /** @type {null | HTMLDivElement} */
  let ref = null;
  /** @type {null | HTMLDivElement} */
  let itemsRef = null;
  /** @type {null | HTMLButtonElement | HTMLAnchorElement} */
  let triggerRef = null;

  // The content moved into the popover, and whether the popover shows.
  let collapsed = false;
  let open = false;
  let mounted = false;

  // Sizes the observer last read: the toolbar's room, and the content's
  // width on one row. The content keeps the width it had in the row while
  // it is in the popover, where it lays out in a column.
  /** @type {number | null} */
  let available = null;
  let contentWidth = 0;

  $: ctx.setCollapsed?.(collapsed);
  $: if (!collapsed || batchActionsActive) open = false;
  $: if (!popover) collapsed = false;
  $: syncOverflowVisible(open);
  $: ctx.setRaised?.(open);

  const returnOnClose = returnFocusOnClose(
    () => triggerRef,
    () => itemsRef,
  );
  $: returnOnClose(open);

  // Opening the popover lets it run past the toolbar, and hides the batch
  // actions bar, as an open `ToolbarMenu` does.
  let overflowVisibleSet = false;
  /** @param {boolean} value */
  function syncOverflowVisible(value) {
    if (value === overflowVisibleSet) return;
    overflowVisibleSet = value;
    ctx.setOverflowVisible?.(value);
  }

  /**
   * The minimum inline size of each other control in the toolbar's row: its
   * `min-width`, such as a persistent search's 8rem, or else its width.
   * Out-of-flow parts, such as the batch actions bar, take no room.
   * @returns {number[]}
   */
  function readReserved() {
    const toolbar = ctx.getRef?.();
    if (!toolbar || !ref) return [];
    /** @type {number[]} */
    const reserved = [];
    for (const child of toolbar.children) {
      if (child === ref || !(child instanceof HTMLElement)) continue;
      const style = getComputedStyle(child);
      if (
        style.display === "none" ||
        style.position === "absolute" ||
        style.position === "fixed"
      ) {
        continue;
      }
      const min = Number.parseFloat(style.minWidth);
      reserved.push(min > 0 ? min : child.offsetWidth);
    }
    return reserved;
  }

  /** @param {number[]} reserved */
  function applyFit(reserved) {
    if (!popover || available === null) return;
    const next = shouldCollapseToolbar({
      available,
      reserved,
      content: contentWidth,
      collapsed,
    });
    if (next === collapsed) return;
    const active = document.activeElement;
    const focusInItems = !!active && !!itemsRef?.contains(active);
    const focusOnTrigger = !!active && !!triggerRef?.contains(active);
    collapsed = next;
    tick().then(() => {
      // A control that moves into the closed popover hands focus to the
      // trigger; the trigger, once it is gone, to the first control.
      if (next && focusInItems && triggerRef) {
        focusQuietly(triggerRef, { preventScroll: true });
      } else if (!next && focusOnTrigger) {
        firstTabbable()?.focus({ preventScroll: true });
      }
    });
  }

  // The observer reads sizes; the next frame decides, after every toolbar
  // on the page has been read, so a resize does not loop the observer.
  const fit = createFrameJob([readReserved, applyFit]);

  /** @type {() => void} */
  let stopObserving = () => {};

  /**
   * @param {boolean} active
   * @param {HTMLDivElement | null} items
   */
  function observe(active, items) {
    stopObserving();
    stopObserving = () => {};
    const toolbar = ctx.getRef?.();
    if (!active || !items || !toolbar) {
      available = null;
      contentWidth = 0;
      return;
    }
    const stopToolbar = observeResize(toolbar, (entry) => {
      available = entry.contentBoxSize?.[0]?.inlineSize ?? toolbar.clientWidth;
      fit.schedule();
    });
    const stopItems = observeResize(items, (entry) => {
      // In the popover, the content lays out in a column, or not at all
      // while it is closed: keep the width it had in the row.
      if (!collapsed) {
        const width = entry.borderBoxSize?.[0]?.inlineSize ?? items.offsetWidth;
        if (width > 0) contentWidth = width;
      }
      fit.schedule();
    });
    stopObserving = () => {
      stopToolbar();
      stopItems();
      fit.cancel();
    };
  }

  $: if (mounted) observe(popover, itemsRef);

  onMount(() => {
    mounted = true;
    return () => {
      mounted = false;
      stopObserving();
      unsubscribe?.();
      syncOverflowVisible(false);
      ctx.setRaised?.(false);
    };
  });

  /** @returns {HTMLElement | null} */
  function firstTabbable() {
    return itemsRef?.querySelector(selectorTabbable) ?? null;
  }

  /**
   * Opened from the keyboard, the popover takes focus. Opened with the
   * pointer, focus stays on the trigger, and Tab goes into the popover next.
   * @param {MouseEvent} event
   */
  async function toggle(event) {
    if (open) {
      open = false;
      return;
    }
    open = true;
    if (event.detail !== 0) return;
    await tick();
    const first = firstTabbable();
    if (open && first) focusQuietly(first);
  }

  /** @param {Event} event */
  function handleOutsideClick(event) {
    if (!open || !isOutsideClick(event, ref)) return;
    // A menu or list that a control in the popover opened in a portal.
    if (
      event.target instanceof Element &&
      event.target.closest("[data-floating-portal]")
    ) {
      return;
    }
    open = false;
  }

  /** @param {Event} event */
  function handleEscape(event) {
    const keyEvent = /** @type {KeyboardEvent} */ (event);
    if (
      !open ||
      keyEvent.key !== "Escape" ||
      keyEvent.defaultPrevented ||
      isImeComposition(keyEvent)
    ) {
      return;
    }
    // A control in the popover that opened a layer of its own, such as a
    // menu, takes the first Escape.
    if (itemsRef?.querySelector('[aria-expanded="true"]')) return;
    // `returnOnClose` hands focus from the popover back to the trigger.
    open = false;
  }

  /** @param {FocusEvent} event */
  function handleFocusout(event) {
    if (!open) return;
    const next = event.relatedTarget;
    // Focus that goes nowhere, as after a click on the popover's padding,
    // keeps it open; an outside click closes it.
    if (!(next instanceof Element)) return;
    if (ref?.contains(next) || next.closest("[data-floating-portal]")) return;
    open = false;
  }
</script>

{#if popover}
  <div
    bind:this={ref}
    class:bx--toolbar-content={true}
    class:bx--toolbar-content--overflow-popover={true}
    class:bx--toolbar-content--collapsed={collapsed}
    {...$$restProps}
    {...inertProps}
    use:dismiss={{
      enabled: open,
      listeners: [
        { type: "click", handler: handleOutsideClick },
        { type: "keydown", handler: handleEscape },
      ],
    }}
    on:focusout={handleFocusout}
  >
    {#if collapsed}
      <Button
        bind:ref={triggerRef}
        kind="ghost"
        size={TRIGGER_SIZE[$toolbarSize ?? "default"]}
        icon={OverflowMenuHorizontal}
        iconDescription={$moreText}
        hideTooltip={open}
        tooltipPosition="bottom"
        tooltipAlignment="end"
        class="bx--toolbar-content__trigger"
        aria-expanded={open ? "true" : "false"}
        aria-controls={panelId}
        {...NOT_A_TOGGLE}
        on:click={toggle}
      />
    {/if}
    <!-- The controls stay in these two boxes in the row and in the popover,
      so moving between them keeps their state and focus. -->
    <div
      class:bx--toolbar-content__wrapper={!collapsed}
      class:bx--popover={collapsed}
      class:bx--popover--drop-shadow={collapsed}
      class:bx--popover--open={collapsed && open}
      class:bx--toolbar-content__popover={collapsed}
      style:max-width={collapsed && available !== null
        ? `${available}px`
        : undefined}
    >
      <div
        bind:this={itemsRef}
        id={panelId}
        role={collapsed ? "group" : undefined}
        aria-label={collapsed ? $moreText : undefined}
        class:bx--toolbar-content__items={!collapsed}
        class:bx--popover-contents={collapsed}
        class:bx--toolbar-content__panel={collapsed}
      >
        <slot />
      </div>
    </div>
  </div>
{:else}
  <div class:bx--toolbar-content={true} {...$$restProps} {...inertProps}>
    <slot />
  </div>
{/if}
