<script>
  /**
   * @event click:outside - Dispatched when a click lands outside the open popover, whether or not it closes it.
   * @property {HTMLElement} target
   */

  /**
   * @event close - Dispatched when an outside click or Escape closes the popover, not when you set `open` to `false`.
   * @type {object}
   * @property {"outside-click" | "escape-key"} trigger
   */

  /**
   * @event {CustomEvent<null>} introstart
   * @event {CustomEvent<null>} introend
   * @event {CustomEvent<null>} outrostart
   * @event {CustomEvent<null>} outroend
   */

  /**
   * Set to `true` to display the popover.
   * @bindable writable
   */
  export let open = false;

  /** Set to `true` to close the popover on an outside click */
  export let closeOnOutsideClick = false;

  /** Set to `true` to close the popover on the Escape key */
  export let closeOnEscape = false;

  /** Set to `true` render a caret */
  export let caret = false;

  /**
   * Specify the alignment of the caret.
   * Prefer the Carbon v11 names (`"top-start"`, `"left-end"`, and so on).
   * On the top and bottom, `start` and `end` name inline sides, so they swap
   * under `dir="rtl"`. The older names (`"top-left"`, `"left-bottom"`, and so
   * on) still work and name physical sides, so they keep their place in RTL.
   * @type {"top" | "top-start" | "top-end" | "bottom" | "bottom-start" | "bottom-end" | "left" | "left-start" | "left-end" | "right" | "right-start" | "right-end" | "top-left" | "top-right" | "bottom-left" | "bottom-right" | "left-bottom" | "left-top" | "right-bottom" | "right-top"}
   */
  export let align = "top";

  /** Set to `false` to remove the drop shadow */
  export let dropShadow = true;

  /** Set to `true` to draw a 1px border around the popover and its caret */
  export let border = false;

  /** Set to `true` to enable the high contrast variant */
  export let highContrast = false;

  /** Set to `true` to use a relative position */
  export let relative = false;

  /**
   * Set to `true` to always render the popover in a portal, or `false` to
   * keep it in place. Left unset, it renders in place and moves to a portal
   * for an open when a box around it (`overflow` other than `visible`) would
   * cut it off. A `relative` popover stays in place.
   * @type {boolean | undefined}
   */
  export let portalPopover = undefined;

  /**
   * Animate the contents as they appear and leave. Set to `true` for
   * Carbon's fade (`fast01`), to fade params (e.g., `{ duration: "fast02" }`)
   * to customize it, or to `{ fn }` to use another transition. The popover
   * does not animate by default. While animated, the contents are in the
   * page only when `open` is `true`, and the popover stays displayed until
   * they have left.
   * When `undefined`, the nearest `Motion` sets it through the `tooltip` role.
   * @type {import("../motion/resolve-transition.js").TransitionProp<import("../motion/transitions.js").FadeParams>}
   */
  export let transition = undefined;

  /**
   * Obtain a reference to the popover element.
   * In a portal, this is the portalled element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  import { createEventDispatcher, onMount, tick } from "svelte";
  import { calendarOf } from "../DatePicker/calendar-registry.js";
  import FloatingPortal from "../Portal/FloatingPortal.svelte";
  import { getMotionDefault } from "../motion/context.js";
  import { resolveTransition } from "../motion/resolve-transition.js";
  import { fade } from "../motion/transitions.js";
  import { dismiss } from "../utils/dismiss.js";
  import {
    clippedBy,
    fitPopoverAlign,
    overflowShift,
    sidePlacement,
  } from "../utils/fit-align.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { isInlineAlign, popoverPlacement } from "../utils/inline-align.js";
  import { isOutsideClick } from "../utils/is-outside-click.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { rafThrottle } from "../utils/raf-throttle.js";
  import { resetFieldSize } from "../utils/reset-field-size.js";
  import { addPooledListener } from "../utils/window-listener-pool.js";

  const dispatch = createEventDispatcher();
  const layoutDirection = getLayoutDirection();
  resetFieldSize();

  /** @type {{ fn: typeof fade; params: import("../motion/transitions.js").FadeParams }} */
  const fadePreset = { fn: fade, params: { duration: "fast01" } };
  const motionDefault = getMotionDefault("tooltip");

  $: ({
    fn: transitionFn,
    params: transitionParams,
    animated,
  } = resolveTransition(transition ?? $motionDefault, fadePreset));

  // An animated popover stays displayed until its contents have left.
  let displayed = open;
  $: if (open) displayed = true;
  else if (!animated) displayed = false;

  function handleOutroEnd() {
    if (!open) displayed = false;
  }

  // The in-place and portalled roots bind their own refs, so a root that is
  // still leaving cannot clear `ref` after its replacement has set it.
  /** @type {null | HTMLDivElement} */
  let inPlaceRef = null;
  /** @type {null | HTMLDivElement} */
  let portalRef = null;
  $: ref = portalled ? portalRef : inPlaceRef;

  // Marks the popover's place while it's portalled. Its parent is the
  // anchor, as it is for the popover in place.
  /** @type {null | HTMLSpanElement} */
  let markerRef = null;

  // Read when the popover opens: nothing reports a `dir` change. A
  // `bind:this` ref in `$:` would re-run it on every update, so a function
  // reads `ref`.
  // eslint-disable-next-line svelte/no-hidden-reactive-inputs -- `ref`, see above
  $: rtl = open && isInlineAlign(align) && readRtl($layoutDirection);

  /** @param {"ltr" | "rtl" | undefined} contextDirection */
  function readRtl(contextDirection) {
    return resolveLayoutDirection(contextDirection, markerRef ?? ref) === "rtl";
  }
  // The physical placement `align` names (`bottom-left`, `left-top`).
  $: alignClass = popoverPlacement(align, rtl);

  // The placement an open popover settles on: `alignClass`, unless it runs
  // past the window or its container there and fits better on the other
  // side or edge. Physical, like `alignClass`. The fit keeps the align it
  // was made for, so a new `align` starts over in the same update.
  /** @type {null | { from: string, to: string }} */
  let fitted = null;
  $: placement = fitted?.from === alignClass ? fitted.to : alignClass;

  // Set for one open when the popover in place turns out to be cut off by a
  // box around it: it moves to a portal instead. Only when `portalPopover`
  // is left unset.
  let portalWhenClipped = false;
  $: portalled =
    !relative &&
    (portalPopover === undefined ? portalWhenClipped : portalPopover);

  // How far the popover slides sideways, in px, when no placement above or
  // below fits the window. Each edge takes the margin that also shrinks the
  // portal around it, so the page doesn't scroll sideways.
  let shift = 0;
  $: marginLeft = shift && edge !== "right" ? `${shift}px` : undefined;
  $: marginRight = shift && edge !== "left" ? `${-shift}px` : undefined;
  $: caretShift = shift ? `${shift}px` : undefined;

  $: if (!open) {
    fitted = null;
    shift = 0;
    portalWhenClipped = false;
  }

  // Fit on open, when the align changes, and once more after a move to a
  // portal. `ref` binds only in the browser, so this never fits during SSR.
  $: if (open && !relative) {
    void alignClass;
    void portalled;
    tick().then(() => fitPlacement());
  }

  // A window resize moves the anchor and changes the room around it, so an
  // open popover fits again, from the placement it has. One listener for
  // every popover, and only while open.
  const refit = rafThrottle(() => void fitPlacement());
  /** @type {null | (() => void)} */
  let stopRefit = null;
  $: if (open && !relative && typeof window !== "undefined") {
    if (!stopRefit) {
      stopRefit = addPooledListener("resize", refit, { passive: true });
    }
  } else {
    stopListening();
  }

  function stopListening() {
    stopRefit?.();
    stopRefit = null;
    refit.cancel();
  }

  onMount(() => stopListening);

  // The anchor's size, for styles that place the popover from its center
  // (Toggletip's caret). In place, 100% of the anchor does that.
  let anchorWidth = 0;
  let anchorHeight = 0;

  // Counts fits, so a fit that waits for the portal gives way to a later
  // one, after a new align or a resize.
  let fits = 0;

  // Measures the popover where it is, at `placement`: `alignClass` on open,
  // the fitted placement on a resize.
  async function fitPlacement(tries = 0) {
    if (!(open && ref)) return;
    const run = ++fits;
    const from = alignClass;
    if (portalled) {
      const anchor = markerRef?.parentElement;
      if (!anchor) return;
      const before = anchor.getBoundingClientRect();
      ({ width: anchorWidth, height: anchorHeight } = before);
      // The portal places its content on the next frame, and once more on
      // the frame after that.
      await nextFrame();
      await nextFrame();
      if (!(open && portalled && ref) || run !== fits) return;
      // The anchor moved while the portal placed the box, as in a resize
      // or the Modal's entrance, so the box may still be where it was.
      // Measure again once the portal has followed. An anchor that never
      // stops gets measured after 10 tries.
      const after = anchor.getBoundingClientRect();
      const moved = after.left !== before.left || after.top !== before.top;
      if (moved && tries < 10) return fitPlacement(tries + 1);
      // The portal picks the side. The edge alignment along it is ours, and
      // so is the move above or below when neither side has room.
      if (!(await clearShift(run))) return;
      const fit = fitPopoverAlign(ref, anchor, placement);
      const [fitSide, fittedEdge] = fit.split("-");
      const next =
        isVertical(fitSide) === isVertical(side)
          ? fittedEdge
            ? `${side}-${fittedEdge}`
            : side
          : fit;
      if (next !== placement) {
        fitted = { from, to: next };
        // The portal follows a new edge on the next frame.
        await tick();
        await nextFrame();
      }
      if (open && ref && run === fits) shift = slide();
      return;
    }
    const anchor = ref.parentElement;
    if (!anchor || !(await clearShift(run))) return;
    const next = fitPopoverAlign(ref, anchor, placement);
    if (next !== placement) {
      fitted = { from, to: next };
      await tick();
    }
    if (!(open && ref) || run !== fits) return;
    shift = slide();
    if (shift) await tick();
    if (portalPopover === undefined && open && ref && clippedBy(ref)) {
      portalWhenClipped = true;
    }
  }

  /**
   * Puts the popover back where its placement has it, to measure it there.
   * Resolves to `false` when a later fit took over.
   * @param {number} run
   */
  async function clearShift(run) {
    if (shift) {
      shift = 0;
      await tick();
    }
    return Boolean(open && ref) && run === fits;
  }

  function slide() {
    if (!ref || !isVertical(side)) return 0;
    const anchor = portalled ? markerRef?.parentElement : ref.parentElement;
    if (!anchor) return 0;
    // An anchor out of view takes its popover along.
    const { left, right } = anchor.getBoundingClientRect();
    const outOfView = right < 0 || left > document.documentElement.clientWidth;
    return outOfView ? 0 : overflowShift(ref);
  }

  /** @param {string} placementSide */
  function isVertical(placementSide) {
    return placementSide === "top" || placementSide === "bottom";
  }

  function nextFrame() {
    return new Promise((resolve) => requestAnimationFrame(resolve));
  }

  // `FloatingPortal` places by side, and by start, center or end along it.
  $: [side, edge] = splitPlacement(placement);

  /**
   * A placement's side, and its edge along it ("" for the center). Every
   * placement starts with its side.
   * @param {string} placement
   * @returns {[side: "top" | "bottom" | "left" | "right", edge: string]}
   */
  function splitPlacement(placement) {
    const [side, edge = ""] = placement.split("-");
    return [/** @type {"top" | "bottom" | "left" | "right"} */ (side), edge];
  }
  /** @type {"start" | "end" | "center"} */
  $: intrinsicAlign =
    edge === "left" || edge === "top"
      ? "start"
      : edge === "right" || edge === "bottom"
        ? "end"
        : "center";

  /**
   * The class list of a portalled popover. A consumer `class` is kept: in
   * Svelte 3 and 4, a `class` in `$$restProps` would replace a static one.
   * The placement class names where the portal put the box, so the caret
   * points at the anchor. Each input is a parameter, so Svelte updates the
   * class when any of them changes.
   * @param {"top" | "bottom" | "left" | "right"} portalSide The side the portal settled on.
   * @param {"start" | "center" | "end"} align
   * @param {string | undefined} className
   */
  function portalClass(portalSide, align, className) {
    return [
      "bx--popover bx--popover--portal bx--popover--open",
      `bx--popover--${sidePlacement(portalSide, align)}`,
      className,
    ]
      .filter(Boolean)
      .join(" ");
  }

  // A DatePicker nested in this popover may portal its calendar to
  // `document.body` (outside `ref`), so a click on it looks like an outside
  // click. Walk the popover's own inputs to check whether the clicked
  // calendar belongs to one of them.
  /** @param {EventTarget | null} target */
  function isDatePickerCalendarClick(target) {
    if (!ref || !(target instanceof Element)) return false;
    const calendar = target.closest(".bx--date-picker__calendar");
    if (!calendar) return false;
    for (const input of ref.querySelectorAll("input")) {
      if (calendarOf(input)?.calendarContainer === calendar) {
        return true;
      }
    }
    return false;
  }

  /** @param {Event} event */
  function handleOutsideClick(event) {
    if (
      open &&
      isOutsideClick(event, ref) &&
      !isDatePickerCalendarClick(event.target)
    ) {
      dispatch("click:outside", { target: event.target });
      if (closeOnOutsideClick) {
        // See `close` in dialog-lifecycle.js: a second write would keep it closed.
        if (open) open = false;
        dispatch("close", { trigger: "outside-click" });
      }
    }
  }

  // Escape is listened for on `window` (via `dismiss`) rather than on the
  // popover itself because focus is often on the trigger, not inside the
  // popover content. Does not `stopPropagation`: other layers (e.g. `Modal`)
  // rely on Escape bubbling to their own handlers.
  /** @param {Event} event */
  function handleEscape(event) {
    if (
      open &&
      closeOnEscape &&
      /** @type {KeyboardEvent} */ (event).key === "Escape"
    ) {
      // Escape that cancels an IME composition is not a close.
      if (isImeComposition(/** @type {KeyboardEvent} */ (event))) return;
      open = false;
      dispatch("close", { trigger: "escape-key" });
    }
  }
</script>

{#if portalled}
  <span bind:this={markerRef} hidden></span>
  {#if open && markerRef?.parentElement}
    <FloatingPortal
      anchor={markerRef.parentElement}
      direction={side}
      {open}
      intrinsicWidth
      {intrinsicAlign}
      let:direction={portalSide}
    >
      <div
        bind:this={portalRef}
        use:dismiss={{
          enabled: open,
          listeners: [
            { type: "click", handler: handleOutsideClick },
            { type: "keydown", handler: handleEscape },
          ],
        }}
        {...$$restProps}
        class={portalClass(
          portalSide ?? side,
          intrinsicAlign,
          $$restProps.class,
        )}
        class:bx--popover--caret={caret}
        class:bx--popover--high-contrast={highContrast}
        class:bx--popover--drop-shadow={dropShadow}
        class:bx--popover--border={border}
        style:--ccs-popover-anchor-width="{anchorWidth}px"
        style:--ccs-popover-anchor-height="{anchorHeight}px"
        style:--ccs-popover-shift={caretShift}
        style:margin-left={marginLeft}
        style:margin-right={marginRight}
      >
        {#if animated}
          <div
            class:bx--popover-contents={true}
            transition:transitionFn|global={transitionParams}
            on:introstart
            on:introend
            on:outrostart
            on:outroend
            on:outroend={handleOutroEnd}
          >
            <slot />
          </div>
        {:else}
          <div class:bx--popover-contents={true}><slot /></div>
        {/if}
      </div>
    </FloatingPortal>
  {/if}
{:else}
  <div
    bind:this={inPlaceRef}
    use:dismiss={{
      enabled: open,
      listeners: [
        { type: "click", handler: handleOutsideClick },
        { type: "keydown", handler: handleEscape },
      ],
    }}
    class:bx--popover={true}
    class:bx--popover--caret={caret}
    class:bx--popover--high-contrast={highContrast}
    class:bx--popover--drop-shadow={dropShadow}
    class:bx--popover--border={border}
    class:bx--popover--top={placement === "top"}
    class:bx--popover--top-left={placement === "top-left"}
    class:bx--popover--top-right={placement === "top-right"}
    class:bx--popover--bottom={placement === "bottom"}
    class:bx--popover--bottom-left={placement === "bottom-left"}
    class:bx--popover--bottom-right={placement === "bottom-right"}
    class:bx--popover--left={placement === "left"}
    class:bx--popover--left-bottom={placement === "left-bottom"}
    class:bx--popover--left-top={placement === "left-top"}
    class:bx--popover--right={placement === "right"}
    class:bx--popover--right-bottom={placement === "right-bottom"}
    class:bx--popover--right-top={placement === "right-top"}
    class:bx--popover--open={displayed}
    class:bx--popover--relative={relative}
    style:position={relative ? "relative" : undefined}
    style:--ccs-popover-shift={caretShift}
    style:margin-left={marginLeft}
    style:margin-right={marginRight}
    {...$$restProps}
  >
    {#if open && animated}
      <div
        class:bx--popover-contents={true}
        transition:transitionFn|local={transitionParams}
        on:introstart
        on:introend
        on:outrostart
        on:outroend
        on:outroend={handleOutroEnd}
      >
        <slot />
      </div>
    {:else if !animated}
      <div class:bx--popover-contents={true}><slot /></div>
    {/if}
  </div>
{/if}
