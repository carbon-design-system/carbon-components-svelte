<script>
  /**
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   * @event {null} open
   * @event {null} close
   * @event {CustomEvent<null>} introstart
   * @event {CustomEvent<null>} introend
   * @event {CustomEvent<null>} outrostart
   * @event {CustomEvent<null>} outroend
   * @restProps {div}
   * @slot {{}} triggerChildren - Custom trigger content. Replaces `triggerText`.
   * @deprecated use the `triggerChildren` slot
   * @slot {{}} triggerText
   */

  /** Read before the props, which default to these icons. */
  const { Information = BuiltinInformation } = getIconContext();

  /**
   * Set the alignment of the tooltip relative to the icon.
   * Above and below the icon, `start` and `end` name inline sides, so they
   * swap under `dir="rtl"`.
   * @type {"start" | "center" | "end"}
   */
  export let align = "center";

  /**
   * Set the direction of the tooltip relative to the button.
   * A tooltip that runs past the window's edge opens on the other side when
   * that has room; a side tooltip with room on neither side opens below or
   * above.
   * @type {"top" | "right" | "bottom" | "left"}
   */
  export let direction = "bottom";

  /**
   * Set to `true` to open the tooltip.
   * @type {boolean}
   * @bindable writable
   */
  export let open = false;

  /**
   * Set to `true` to hide the tooltip icon.
   * @type {boolean}
   */
  export let hideIcon = false;

  /**
   * Specify the icon to render for the tooltip button.
   * Defaults to `<Information />`.
   * @type {Icon}
   */
  export let icon = /** @type {Icon} */ (Information);

  /** Specify the ARIA label for the tooltip button */
  export let iconDescription = "Show information";

  /** Specify the icon name attribute */
  export let iconName = "";

  /**
   * Set the button tabindex
   * @type {number | string | undefined}
   */
  export let tabindex = "0";

  /**
   * Set an id for the tooltip.
   * Defaults to `{id}-tooltip`.
   * @type {string}
   */
  export let tooltipId = "";

  /**
   * Set an id for the tooltip button.
   * Defaults to `{id}-trigger`.
   * @type {string}
   */
  export let triggerId = "";

  /**
   * Set the tooltip button text.
   * Alternatively, use the "triggerChildren" slot.
   */
  export let triggerText = "";

  /**
   * Specify the duration in milliseconds to delay before displaying the tooltip.
   * Defaults to the enclosing `TooltipGroup`'s delay, or `100`.
   * @type {number | undefined}
   */
  export let enterDelayMs = undefined;

  /**
   * Specify the duration in milliseconds to delay before hiding the tooltip.
   * Defaults to the enclosing `TooltipGroup`'s delay, or `300`.
   * @type {number | undefined}
   */
  export let leaveDelayMs = undefined;

  /**
   * Obtain a reference to the trigger text HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  /**
   * Obtain a reference to the tooltip HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let refTooltip = null;

  /**
   * Obtain a reference to the icon HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let refIcon = null;

  /**
   * Set to `true` to always render the tooltip in a portal, or `false` to
   * keep it in place. Left unset, the tooltip moves to a portal inside a
   * `Modal`, or when a box around it (`overflow` other than `visible`)
   * would cut it off.
   * @type {boolean | undefined}
   */
  export let portalTooltip = undefined;

  /**
   * Specify a class for the tooltip, to style one tooltip's box. The class
   * is also applied when the tooltip opens in a portal.
   * @type {string | undefined}
   */
  export let tooltipClass = undefined;

  /**
   * Animate the tooltip as it appears and leaves. Set to `true` for Carbon's
   * fade (`fast01`), to fade params (e.g., `{ duration: "fast02" }`) to
   * customize it, or to `{ fn }` to use another transition. The tooltip does
   * not animate by default. A tooltip that opens right after another one in
   * its group closed appears at once, with no fade, and the one it replaces
   * leaves at once too.
   * When `undefined`, the nearest `Motion` sets it through the `tooltip` role.
   * @type {import("../motion/resolve-transition.js").TransitionProp<import("../motion/transitions.js").FadeParams>}
   */
  export let transition = undefined;

  import {
    createEventDispatcher,
    getContext,
    onMount,
    setContext,
    tick,
  } from "svelte";
  import { get, writable } from "svelte/store";
  import FloatingPortal from "../Portal/FloatingPortal.svelte";
  import { MODAL_CONTEXT_KEY } from "../constants/context-keys.js";
  import BuiltinInformation from "../icons/Information.svelte";
  import { getMotionDefault } from "../motion/context.js";
  import { resolveTransition } from "../motion/resolve-transition.js";
  import { fade } from "../motion/transitions.js";
  import { splitAriaNaming } from "../utils/aria-naming.js";
  import { dismiss } from "../utils/dismiss.js";
  import { createOpenCloseDispatcher } from "../utils/dispatch-open-close.js";
  import { joinDescribedBy } from "../utils/field-status.js";
  import { clippedBy, windowShift } from "../utils/fit-align.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { physicalAlign } from "../utils/inline-align.js";
  import {
    getLayoutDirection,
    resolveLayoutDirection,
  } from "../utils/layout-direction.js";
  import { tabindexAttribute } from "../utils/tabindex.js";
  import { getTooltipGroup } from "../utils/tooltip-group.js";
  import { createTooltipHandoff } from "../utils/tooltip-handoff.js";
  import TooltipContent from "./TooltipContent.svelte";

  /** @type {{ fn: typeof fade; params: import("../motion/transitions.js").FadeParams }} */
  const fadePreset = { fn: fade, params: { duration: "fast01" } };
  const motionDefault = getMotionDefault("tooltip");

  $: ({
    fn: transitionFn,
    params: transitionParams,
    animated,
  } = resolveTransition(transition ?? $motionDefault, fadePreset));

  // Set while the tooltip leaves because another one in its group took over
  // by warm handoff, so the group reads as one tooltip moving. The wrapper
  // reads it through getters, as Svelte 3 and 4 read a `transition:` config
  // when each run starts, not when the element mounts.
  let handoffExit = false;

  /** @type {import("../motion/resolve-transition.js").TransitionFunction} */
  function handoffAwareFn(node, params, options) {
    const config = transitionFn(node, params, options);
    return {
      get delay() {
        return handoffExit ? 0 : config.delay;
      },
      get duration() {
        return handoffExit ? 0 : config.duration;
      },
      get easing() {
        return config.easing;
      },
      get css() {
        return handoffExit ? undefined : config.css;
      },
      get tick() {
        return handoffExit ? undefined : config.tick;
      },
    };
  }

  const insideModal = getContext(MODAL_CONTEXT_KEY);
  const layoutDirection = getLayoutDirection();

  const dispatch = createEventDispatcher();

  // Both ids follow `id` (set on the wrapper), so one id pins them. The
  // fallback is drawn at init, the only time a scope can be read.
  let generatedId = $$restProps.id ? "" : useId("tooltip");
  $: if (!$$restProps.id && !generatedId) generatedId = useId("tooltip");
  $: baseId = $$restProps.id || generatedId;
  $: resolvedTooltipId = tooltipId || `${baseId}-tooltip`;
  $: resolvedTriggerId = triggerId || `${baseId}-trigger`;
  const notifyOpenChange = createOpenCloseDispatcher(dispatch);
  /**
   * @type {import("svelte/store").Writable<boolean>}
   */
  const tooltipOpen = writable(open);
  /**
   * Tracks whether the latest open was triggered by mouse hover. TooltipFooter
   * reads this to avoid stealing focus on hover; focus only moves into the
   * footer when the tooltip is opened via keyboard or programmatically.
   * @type {import("svelte/store").Writable<boolean>}
   */
  const openedByHover = writable(false);

  let focusByMouse = false;

  // Set for one open when the in-place tooltip turns out to be cut off by
  // a box around it (a scrolling panel, an `overflow: hidden` card): it
  // moves to a portal instead. Only when `portalTooltip` is left unset.
  let portalWhenClipped = false;
  $: if (!open) portalWhenClipped = false;

  $: effectivePortalTooltip =
    portalTooltip === undefined
      ? !!insideModal || portalWhenClipped
      : portalTooltip;

  // The side the tooltip opens on: `direction`, unless it doesn't fit there
  // and fits on the other side (in place; a portalled tooltip flips itself).
  // A side tooltip that fits on neither side opens below or above instead,
  // where it slides to stay inside the window.
  /** @type {"top" | "bottom" | "left" | "right" | null} */
  let flip = null;
  $: placement = flip ?? direction;

  // How far an above or below tooltip slides to stay inside the window; the
  // caret slides back by as much, so it still points at the trigger.
  let shift = 0;

  /** @type {null | HTMLElement} */
  let refPortalTooltip = null;

  // The in-place and portalled tooltips bind their own refs, so one that is
  // still leaving cannot clear `refTooltip` after its replacement sets it.
  /** @type {null | HTMLDivElement} */
  let refInPlace = null;
  /** @type {null | HTMLDivElement} */
  let refFloating = null;
  $: refTooltip = effectivePortalTooltip ? refFloating : refInPlace;

  $: boxClass = ["bx--tooltip", tooltipClass].filter(Boolean).join(" ");

  setContext("carbon:Tooltip", { tooltipOpen, openedByHover });

  // Hover scheduling shared with the tooltip group: moving here from another
  // group tooltip skips the enter delay.
  const tooltipHandoff = createTooltipHandoff({
    group: getTooltipGroup(),
    enterDelayMs: () => enterDelayMs,
    leaveDelayMs: () => leaveDelayMs,
    rich: true,
  });
  const { instant: tooltipInstant } = tooltipHandoff;

  function handleMouseenter() {
    openedByHover.set(true);
    tooltipHandoff.scheduleEnter(() => {
      open = true;
    });
  }

  function handleMouseleave() {
    tooltipHandoff.scheduleLeave(() => {
      open = false;
    });
  }

  /** @param {KeyboardEvent} event */
  function handleKeydown(event) {
    if (event.key === "Escape") {
      // Escape that cancels an IME composition is not a close.
      if (isImeComposition(event)) return;
      // Let Escape reach a parent (e.g. a Modal) when nothing was dismissed.
      // Preventing the default keeps a native modal `<dialog>` open, since
      // closing is Escape's default action there.
      if (open) {
        event.stopPropagation();
        event.preventDefault();
      }
      // With `hideIcon`, the trigger is `ref` and `refIcon` is never bound.
      (hideIcon ? ref : refIcon)?.focus();
      open = false;
    }
  }

  // A hover-opened tooltip must close on Escape wherever focus is. Runs in
  // the capture phase so it closes before an ancestor (e.g. a Modal) sees
  // Escape, and prevents the default so a native modal `<dialog>` stays
  // open. Focus inside the tooltip is left to `handleKeydown`, so nested
  // widgets still get Escape first.
  /** @param {Event} event */
  function handleWindowKeydown(event) {
    // Escape that cancels an IME composition is not a close.
    if (
      /** @type {KeyboardEvent} */ (event).key !== "Escape" ||
      !open ||
      isImeComposition(/** @type {KeyboardEvent} */ (event))
    )
      return;
    const target = /** @type {Node | null} */ (event.target);
    if (ref?.contains(target) || refTooltip?.contains(target)) return;
    event.stopPropagation();
    event.preventDefault();
    open = false;
  }

  // Bound to both the trigger and the tooltip content (which can hold
  // interactive elements, e.g. a `Link` or `TooltipFooter` button). Using
  // `focusout` instead of `blur` lets a single listener on the content
  // wrapper catch focus leaving any of its descendants, since `blur` doesn't
  // bubble. Without this, tabbing out of content past the trigger's own
  // blur never closes the tooltip, leaving it open indefinitely.
  /** @param {FocusEvent} event */
  function handleFocusout(event) {
    const next = /** @type {Node | null} */ (event.relatedTarget);
    const stillInside = ref?.contains(next) || refTooltip?.contains(next);
    if (!stillInside) {
      open = false;
    }
    focusByMouse = false;
  }

  function handleFocus() {
    if (!focusByMouse) {
      openedByHover.set(false);
      open = true;
    }
  }

  function handleMousedown() {
    focusByMouse = true;
  }

  onMount(() => {
    // A hover-opened tooltip closes when another tooltip takes the active
    // slot. One opened by keyboard stays open so focus inside it isn't
    // lost. Subscribed rather than `$:` so the close can't race this
    // tooltip's own claim when it opens.
    const unsubscribeOthersActive = tooltipHandoff.hidden.subscribe(
      (othersActive) => {
        if (!othersActive) return;
        const handedOff = get(tooltipHandoff.handedOff);
        if (open && get(openedByHover)) {
          handoffExit = handedOff;
          open = false;
        } else if (leaving && handedOff) {
          // Already fading out, and the Svelte outro cannot be shortened:
          // hide the element now, and let the outro finish unseen.
          handoffExit = true;
          for (const node of [refInPlace, refPortalTooltip]) {
            node?.style.setProperty("display", "none");
          }
        }
      },
    );

    return () => {
      unsubscribeOthersActive();
      tooltipHandoff.cancel();
      tooltipHandoff.release();
    };
  });

  function position() {
    if (!(open && !effectivePortalTooltip && ref && refTooltip)) return;
    const direction = placement;
    // Svelte takes `refTooltip.style.x = y` for a change of `refTooltip`,
    // which reruns everything bound to the same object, and so this.
    const node = refTooltip;

    const button = ref.getBoundingClientRect();
    const tooltip = node.getBoundingClientRect();

    let iconWidth = 16;
    let iconHeight = 16;

    if (refIcon) {
      const icon = refIcon.getBoundingClientRect();
      iconWidth = icon.width;
      iconHeight = icon.height;
    }

    // The icon's right edge, from the label's left. The icon ends the label
    // in LTR and starts it in RTL.
    const iconRight =
      refIcon && !hideIcon
        ? refIcon.getBoundingClientRect().right - button.left
        : button.width;

    let offsetX = 0;
    let offsetY = 0;

    switch (direction) {
      case "bottom":
        if (hideIcon) {
          offsetX = -1 * (tooltip.width / 2 - button.width / 2);
        } else {
          offsetX = -1 * (tooltip.width / 2 - iconRight + iconWidth / 2);
        }
        offsetY = iconHeight / 2;
        break;
      case "right":
        offsetX = iconRight + 6;
        break;
      case "left":
        if (hideIcon) {
          offsetX = -1 * (tooltip.width + 6 + 1);
        } else {
          offsetX = -1 * (tooltip.width - iconRight + iconWidth + 8);
        }
        break;
      case "top":
        if (hideIcon) {
          offsetX = -1 * (tooltip.width / 2 - button.width / 2);
        } else {
          // The 1px nudge mirrors too.
          offsetX =
            -1 *
            (tooltip.width / 2 - iconRight + iconWidth / 2 + (rtl ? -1 : 1));
        }
        offsetY = -1 * (tooltip.height + button.height + iconWidth / 2 - 1);
        break;
    }

    // `left` is from the containing block, which starts where the label
    // does only in LTR.
    const container = node.offsetParent;
    const origin = container?.getBoundingClientRect();
    if (container && origin) {
      offsetX += button.left - origin.left - container.clientLeft;
    }

    let top = "";
    if (direction === "left" || direction === "right") {
      const trigger = (
        refIcon && !hideIcon ? refIcon : ref
      ).getBoundingClientRect();
      const center = trigger.top + trigger.height / 2;
      const originTop =
        origin && container ? origin.top + container.clientTop : 0;
      top = `${center - tooltip.height / 2 - originTop}px`;
    }

    node.style.top = top;
    node.style.left = `${offsetX}px`;
    node.style.marginTop = `${offsetY}px`;

    const rect = node.getBoundingClientRect();
    const height = document.documentElement.clientHeight;
    // A tooltip open while scrolled out of view has no window to fit.
    const inView = button.bottom >= 0 && button.top <= height;
    if (
      inView &&
      flip === null &&
      direction === "bottom" &&
      rect.bottom > height
    ) {
      if (button.top - rect.height - iconHeight > 0) {
        flip = "top";
        return;
      }
    } else if (
      inView &&
      flip === null &&
      direction === "top" &&
      rect.top < 0 &&
      button.bottom + rect.height + iconHeight < height
    ) {
      flip = "bottom";
      return;
    } else if (
      inView &&
      flip === null &&
      (direction === "left" || direction === "right")
    ) {
      const side = sideFit(
        direction,
        button,
        rect,
        iconRight,
        iconWidth,
        iconHeight,
      );
      if (side) {
        flip = side;
        return;
      }
    }

    shift =
      direction === "top" || direction === "bottom" ? windowShift(node, 0) : 0;
    node.style.left = `${offsetX + shift}px`;

    if (portalTooltip === undefined && clippedBy(node)) {
      portalWhenClipped = true;
    }
  }

  /**
   * Where a tooltip beside its trigger should open instead, when it runs
   * past the window's edge: the other side if that has room, else below or
   * above. `null` keeps it where it is.
   * @param {"left" | "right"} side The side it's placed on.
   * @param {DOMRect} button
   * @param {DOMRect} rect The tooltip, as placed on `direction`.
   * @param {number} iconRight The icon's right edge, from the label's left.
   * @param {number} iconWidth
   * @param {number} iconHeight
   * @returns {"top" | "bottom" | "left" | "right" | null}
   */
  function sideFit(side, button, rect, iconRight, iconWidth, iconHeight) {
    const width = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;
    // No layout viewport (jsdom), so nothing to fit inside.
    if (width === 0) return null;
    const margin = 8;
    if (rect.left >= margin && rect.right <= width - margin) return null;
    // The edges the tooltip opens from: the icon's, or the label's without one.
    const start = hideIcon ? button.left : button.left + iconRight - iconWidth;
    const end = hideIcon ? button.right : button.left + iconRight;
    const fitsLeft = start - 8 - rect.width >= margin;
    const fitsRight = end + 6 + rect.width <= width - margin;
    if (side === "right" && fitsLeft) return "left";
    if (side === "left" && fitsRight) return "right";
    if (button.bottom + rect.height + iconHeight < height) return "bottom";
    if (button.top - rect.height - iconHeight > 0) return "top";
    return null;
  }

  // A portalled tooltip is placed by `FloatingPortal`, which rewrites the
  // portal's style on every placement (open, scroll, resize); slide the
  // tooltip within it after each.
  function slidePortalTooltip() {
    if (!refPortalTooltip || !refTooltip) return;
    const side = refTooltip.dataset.floatingDirection;
    const next =
      side === "top" || side === "bottom"
        ? windowShift(refPortalTooltip, shift)
        : 0;
    // Each slide restyles the tooltip, not the portal, so this settles; skip
    // sub-pixel changes so a re-placement doesn't re-render for nothing.
    if (Math.abs(next - shift) >= 0.5) shift = next;
  }

  /** @param {HTMLElement} node */
  function watchPortal(node) {
    const observer = new MutationObserver(slidePortalTooltip);
    const portal = node.closest("[data-floating-portal]");
    if (portal) {
      observer.observe(portal, {
        attributes: true,
        attributeFilter: ["style"],
      });
    }
    requestAnimationFrame(slidePortalTooltip);
    return { destroy: () => observer.disconnect() };
  }

  /**
   * Reads `ref` here, not in `$:`: see the repositioning block below.
   * @param {"ltr" | "rtl" | undefined} contextDirection
   */
  function readRtl(contextDirection) {
    return resolveLayoutDirection(contextDirection, ref) === "rtl";
  }

  // Read the direction when the tooltip opens: nothing reports a `dir`
  // change. Above and below the icon, `start` and `end` are inline sides.
  let rtl = false;
  $: if (open) rtl = readRtl($layoutDirection);
  $: sideAlign =
    direction === "top" || direction === "bottom"
      ? physicalAlign(align, rtl)
      : align;

  // Reposition only when the tooltip opens or an input that affects its
  // geometry changes—not on every unrelated re-render of this component
  // (unlike `afterUpdate`, which would force a synchronous reflow each time).
  // The DOM must be committed before measuring, so defer behind `tick()`.
  //
  // `ref`/`refTooltip`/`refIcon` are intentionally NOT read here: they're
  // `bind:this` targets, and Svelte's compiled output re-invalidates a
  // `bind:this` binding on every component update regardless of whether the
  // element identity actually changed, which would make this block refire
  // on every unrelated re-render. `position()` already null-checks them.
  $: if (open && !effectivePortalTooltip) {
    void placement;
    void hideIcon;
    void rtl;
    void sideAlign;
    tick().then(position);
  }

  $: tooltipOpen.set(open);
  $: if (open) tooltipHandoff.claim();
  else tooltipHandoff.release();

  let leaving = false;

  function handleOutroStart() {
    leaving = true;
  }

  function handleOutroEnd() {
    leaving = false;
  }

  // What starts over when a tooltip opens, not as it closes, so one that is
  // leaving keeps its place and its fade. A tooltip that opens by warm
  // handoff (read after the claim above) appears at once, with no fade, unless
  // it is the one that was leaving: that one turns around and fades back in.
  let wasOpen = open;
  let skipFade = false;
  $: {
    if (open && !wasOpen) {
      flip = null;
      shift = 0;
      skipFade = $tooltipInstant && !leaving;
      // A tooltip that turns around mid-exit shows again, and fades back in.
      for (const node of [refInPlace, refPortalTooltip]) {
        node?.style.removeProperty("display");
      }
      handoffExit = false;
      leaving = false;
    }
    wasOpen = open;
  }
  $: animateTooltip = animated && !skipFade;
  $: if (!open) openedByHover.set(false);
  $: notifyOpenChange(open);
  // Naming and description belong on the `role="button"` trigger, not the
  // wrapper. A consumer `aria-describedby` joins the open tooltip id; a
  // consumer `aria-label` or `aria-labelledby` replaces the built-in name.
  $: ({
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    rest: wrapperProps,
  } = splitAriaNaming($$restProps));
  /** @type {import("svelte/elements").HTMLAttributes<HTMLDivElement>} */
  $: buttonProps = {
    role: "button",
    "aria-haspopup": "true",
    id: hideIcon ? resolvedTriggerId : undefined,
    class: hideIcon ? "bx--tooltip__label" : "bx--tooltip__trigger",
    "aria-expanded": open,
    "aria-describedby": joinDescribedBy(
      open ? resolvedTooltipId : undefined,
      ariaDescribedBy,
    ),
    "aria-labelledby":
      ariaLabelledBy ??
      (ariaLabel ? undefined : triggerText ? resolvedTriggerId : undefined),
    "aria-label": ariaLabel ?? (triggerText ? undefined : iconDescription),
    tabindex: tabindexAttribute(tabindex),
    style: hideIcon ? $$restProps.style : undefined,
  };
</script>

<div
  use:dismiss={{
    enabled: open,
    type: "keydown",
    handler: handleWindowKeydown,
    options: { capture: true },
  }}
  style:position="relative"
  style:z-index={open ? 1 : undefined}
  {...wrapperProps}
  on:mouseleave={handleMouseleave}
>
  {#if !hideIcon}
    <div bind:this={ref} id={resolvedTriggerId} class:bx--tooltip__label={true}>
      <slot name="triggerChildren"
        ><slot name="triggerText">{triggerText}</slot></slot
      >
      <div
        bind:this={refIcon}
        {...buttonProps}
        on:mouseenter={handleMouseenter}
        on:mousedown={handleMousedown}
        on:focus={handleFocus}
        on:focusout={handleFocusout}
        on:keydown={handleKeydown}
      >
        <slot name="icon">
          <svelte:component this={icon} name={iconName} />
        </slot>
      </div>
    </div>
  {:else}
    <div
      bind:this={ref}
      {...buttonProps}
      on:mouseenter={handleMouseenter}
      on:mousedown={handleMousedown}
      on:focus={handleFocus}
      on:focusout={handleFocusout}
      on:keydown={handleKeydown}
    >
      <slot name="triggerChildren"
        ><slot name="triggerText">{triggerText}</slot></slot
      >
    </div>
  {/if}
  {#if open && !effectivePortalTooltip && animateTooltip}
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
      bind:this={refInPlace}
      id={resolvedTooltipId}
      data-floating-menu-direction={placement}
      class={boxClass}
      class:bx--tooltip--shown={true}
      class:bx--tooltip--top={placement === "top"}
      class:bx--tooltip--right={placement === "right"}
      class:bx--tooltip--bottom={placement === "bottom"}
      class:bx--tooltip--left={placement === "left"}
      class:bx--tooltip--align-center={sideAlign === "center"}
      class:bx--tooltip--align-start={sideAlign === "start"}
      class:bx--tooltip--align-end={sideAlign === "end"}
      style:width="max-content"
      transition:handoffAwareFn|local={transitionParams}
      on:introstart
      on:introend
      on:outrostart
      on:outrostart={handleOutroStart}
      on:outroend
      on:outroend={handleOutroEnd}
      on:mouseenter={handleMouseenter}
      on:focusout={handleFocusout}
      on:keydown={handleKeydown}
    >
      <TooltipContent triggerId={resolvedTriggerId} {shift}
        ><slot /></TooltipContent
      >
    </div>
  {:else if open && !effectivePortalTooltip}
    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
      bind:this={refInPlace}
      id={resolvedTooltipId}
      data-floating-menu-direction={placement}
      class={boxClass}
      class:bx--tooltip--shown={open}
      class:bx--tooltip--top={placement === "top"}
      class:bx--tooltip--right={placement === "right"}
      class:bx--tooltip--bottom={placement === "bottom"}
      class:bx--tooltip--left={placement === "left"}
      class:bx--tooltip--align-center={sideAlign === "center"}
      class:bx--tooltip--align-start={sideAlign === "start"}
      class:bx--tooltip--align-end={sideAlign === "end"}
      style:width="max-content"
      on:mouseenter={handleMouseenter}
      on:focusout={handleFocusout}
      on:keydown={handleKeydown}
    >
      <TooltipContent triggerId={resolvedTriggerId} {shift}
        ><slot /></TooltipContent
      >
    </div>
  {/if}
</div>

{#if effectivePortalTooltip}
  <FloatingPortal
    anchor={hideIcon ? ref : refIcon}
    {direction}
    {open}
    gapTop={8}
    gapBottom={10}
    horizontalGapLeft={16}
    horizontalGapRight={6}
    bind:ref={refFloating}
    let:direction={actualDirection}
  >
    <div
      style="display: flex; justify-content: center; align-items: center;"
      use:watchPortal
    >
      {#if animateTooltip}
        <!-- svelte-ignore a11y-no-static-element-interactions -->
        <div
          bind:this={refPortalTooltip}
          id={resolvedTooltipId}
          data-floating-menu-direction={actualDirection}
          class={boxClass}
          class:bx--tooltip--shown={true}
          class:bx--tooltip--top={actualDirection === "top"}
          class:bx--tooltip--right={actualDirection === "right"}
          class:bx--tooltip--bottom={actualDirection === "bottom"}
          class:bx--tooltip--left={actualDirection === "left"}
          class:bx--tooltip--align-center={sideAlign === "center"}
          class:bx--tooltip--align-start={sideAlign === "start"}
          class:bx--tooltip--align-end={sideAlign === "end"}
          style="position: relative; transform: none; display: block; margin-top: 0;"
          style:left="{shift}px"
          transition:handoffAwareFn|global={transitionParams}
          on:introstart
          on:introend
          on:outrostart
          on:outrostart={handleOutroStart}
          on:outroend
          on:outroend={handleOutroEnd}
          on:mouseenter={handleMouseenter}
          on:mouseleave={handleMouseleave}
          on:focusout={handleFocusout}
          on:keydown={handleKeydown}
        >
          <TooltipContent triggerId={resolvedTriggerId} {shift}
            ><slot /></TooltipContent
          >
        </div>
      {:else}
        <!-- svelte-ignore a11y-no-static-element-interactions -->
        <div
          bind:this={refPortalTooltip}
          id={resolvedTooltipId}
          data-floating-menu-direction={actualDirection}
          class={boxClass}
          class:bx--tooltip--shown={open}
          class:bx--tooltip--top={actualDirection === "top"}
          class:bx--tooltip--right={actualDirection === "right"}
          class:bx--tooltip--bottom={actualDirection === "bottom"}
          class:bx--tooltip--left={actualDirection === "left"}
          class:bx--tooltip--align-center={sideAlign === "center"}
          class:bx--tooltip--align-start={sideAlign === "start"}
          class:bx--tooltip--align-end={sideAlign === "end"}
          style="position: relative; transform: none; display: block; margin-top: 0;"
          style:left="{shift}px"
          on:mouseenter={handleMouseenter}
          on:mouseleave={handleMouseleave}
          on:focusout={handleFocusout}
          on:keydown={handleKeydown}
        >
          <TooltipContent triggerId={resolvedTriggerId} {shift}
            ><slot /></TooltipContent
          >
        </div>
      {/if}
    </div>
  </FloatingPortal>
{/if}
