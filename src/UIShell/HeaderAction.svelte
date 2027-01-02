<script>
  /**
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   * @slot {{}} badge - A `BadgeIndicator` over the icon while the panel is closed.
   */

  /**
   * @event open - Dispatched when the user opens the panel.
   * @type {object}
   * @property {"toggle"} trigger
   */

  /**
   * @event close - Dispatched when the user closes the panel, with how, not when you set `isOpen` to `false`.
   * @type {object}
   * @property {"outside-click" | "toggle" | "escape-key" | "select"} trigger
   */

  /** Read before the props, which default to these icons. */
  const { Close = BuiltinClose, Switcher = BuiltinSwitcher } = getIconContext();

  /**
   * Set to `true` to open the panel.
   * @bindable writable
   */
  export let isOpen = false;

  /**
   * Specify the icon to render when the action panel is closed.
   * @type {Icon}
   */
  export let icon = /** @type {Icon} */ (Switcher);

  /**
   * Specify the icon to render when the action panel is open.
   * @type {Icon}
   */
  export let closeIcon = /** @type {Icon} */ (Close);

  /**
   * Specify the text displayed next to the icon.
   * Alternatively, use the named slot "textChildren".
   * @type {string | undefined}
   * @example
   * ```svelte
   * <HeaderAction>
   *   <div slot="textChildren">Custom Text</div>
   * </HeaderAction>
   * ```
   */
  export let text = undefined;

  /**
   * Specify an icon tooltip. The tooltip will not be displayed
   * if either the `text` prop or a named slot="textChildren" is used.
   * @type {string | undefined}
   */
  export let iconDescription = undefined;

  /**
   * Set the alignment of the tooltip relative to the icon.
   * Only applies when `iconDescription` is provided.
   * @type {"start" | "center" | "end"}
   */
  export let tooltipAlignment = "center";

  /**
   * Set to `true` to hide the tooltip of an icon-only action.
   * The action keeps `iconDescription` as its accessible name.
   */
  export let hideTooltip = false;

  /**
   * Specify a class for the icon-only tooltip, to style one action's
   * tooltip.
   * @type {string | undefined}
   */
  export let tooltipClass = undefined;

  /**
   * Obtain a reference to the button HTML element.
   * @bindable readonly
   * @type {null | HTMLButtonElement}
   */
  export let ref = null;

  /**
   * Animate the panel. Set to `true` for Carbon's slide, to slide params
   * (e.g., `{ duration: "slow01" }`) to customize it, or to `{ fn }` to use
   * another transition. The panel does not animate by default.
   * When `undefined`, the nearest `Motion` sets it through the `panel` role.
   * @type {import("../motion/resolve-transition.js").TransitionProp<import("../motion/transitions.js").SlideParams>}
   */
  export let transition = undefined;

  /** Set to `true` to prevent the panel from closing when clicking outside */
  export let preventCloseOnClickOutside = false;

  /**
   * Set to `true` to hang the panel below the button, as tall as its content.
   * By default, it takes the whole height at the side of the window. Below
   * 672px, an anchored panel is as wide as the window.
   */
  export let anchored = false;

  /**
   * Set an id for the trigger button element. Also used to label the panel.
   * The panel's id derives from it as `{id}-panel`.
   */
  export let id = useId("header-action");

  import { createEventDispatcher, onMount, setContext, tick } from "svelte";
  import { writable } from "svelte/store";
  import { HEADER_BADGE_CONTEXT_KEY } from "../constants/context-keys.js";
  import BuiltinClose from "../icons/Close.svelte";
  import BuiltinSwitcher from "../icons/Switcher.svelte";
  import { getMotionDefault } from "../motion/context.js";
  import { resolveTransition } from "../motion/resolve-transition.js";
  import { slide } from "../motion/transitions.js";
  import { createAnchoredTooltip } from "../utils/anchored-tooltip.js";
  import { dismiss } from "../utils/dismiss.js";
  import { overflowShift } from "../utils/fit-align.js";
  import { focusQuietly, returnFocusOnClose } from "../utils/focus.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope, useId } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { isOutsideClick } from "../utils/is-outside-click.js";
  import { noop } from "../utils/noop.js";
  import { getTooltipGroup } from "../utils/tooltip-group.js";
  import { anchorPanel } from "./anchor-panel.js";
  import { joinHeaderOverflow } from "./header-overflow.js";

  const dispatch = createEventDispatcher();

  createIdScope(id);

  const overflow = joinHeaderOverflow();
  const { collapsed } = overflow;
  /** @type {import("svelte/store").Writable<undefined | { count: number | string | undefined; kind: "error" | "info" }>} */
  const badge = writable(undefined);
  setContext(HEADER_BADGE_CONTEXT_KEY, badge);

  $: overflow.update({
    node: ref,
    label: text || iconDescription,
    icon: $$slots.icon ? undefined : icon,
    disabled: $$restProps.disabled,
    badge: $badge,
  });

  /** @type {null | HTMLDivElement} */
  let refPanel = null;

  const slidePreset = { fn: slide };

  const motionDefault = getMotionDefault("panel");

  $: ({
    fn: transitionFn,
    params: transitionParams,
    animated,
  } = resolveTransition(transition ?? $motionDefault, slidePreset));

  $: hasIconOnly = iconDescription && !(text || $$slots.textChildren);
  $: hasTooltip = hasIconOnly && !hideTooltip;

  // Only one tooltip shows at a time: hovering one header action while
  // another is focused hides the focused one's tooltip (mirrors Button).
  // Escape hides it until the next hover or focus. There is none while the
  // panel is open.
  const tooltip = createAnchoredTooltip({
    group: getTooltipGroup(),
    enabled: () => !!hasTooltip && !isOpen,
    enterDelayMs: () => 0,
  });
  const {
    open: tooltipOpen,
    hidden: tooltipHidden,
    instant: tooltipInstant,
  } = tooltip;

  let detachTooltip = noop;

  $: {
    detachTooltip();
    detachTooltip = ref ? tooltip.attach(ref) : noop;
  }

  $: if (!hasTooltip || isOpen) tooltip.hide();

  $: if ($tooltipOpen) tick().then(keepTooltipInWindow);

  function keepTooltipInWindow() {
    const node = /** @type {HTMLElement | null | undefined} */ (
      ref?.querySelector(":scope > .bx--assistive-text")
    );
    if (!node) return;
    node.style.translate = "";
    const shift = overflowShift(node);
    if (shift) node.style.translate = `${shift}px`;
  }

  onMount(() => {
    return () => {
      detachTooltip();
      tooltip.destroy();
    };
  });

  $: buttonClass = [
    hasIconOnly && "bx--btn",
    hasTooltip && "bx--tooltip__trigger bx--tooltip--a11y",
    hasTooltip && "bx--btn--icon-only--bottom",
    hasTooltip && `bx--tooltip--align-${tooltipAlignment}`,
    hasTooltip && $tooltipHidden && "bx--tooltip--hidden",
    // Holds the tooltip through the leave delay after the pointer leaves.
    hasTooltip && $tooltipOpen && "bx--tooltip--visible",
    hasTooltip && $tooltipInstant && "bx--tooltip--instant",
    $$restProps.class,
  ]
    .filter(Boolean)
    .join(" ");

  /** @param {Event} event */
  function handleOutsideClick(event) {
    if (
      isOpen &&
      !preventCloseOnClickOutside &&
      isOutsideClick(event, [ref, refPanel])
    ) {
      isOpen = false;
      dispatch("close", { trigger: "outside-click" });
    }
  }

  /** @param {Event} event */
  function handleKeydown(event) {
    if (isOpen && /** @type {KeyboardEvent} */ (event).key === "Escape") {
      // Escape that cancels an IME composition is not a close.
      if (isImeComposition(/** @type {KeyboardEvent} */ (event))) return;
      isOpen = false;
      dispatch("close", { trigger: "escape-key" });
      const trigger = overflow.focusTarget(ref);
      if (trigger) focusQuietly(trigger);
    }
  }

  // Called by `HeaderPanelLink` once its click handlers have run.
  /** @type {() => void} */
  function select() {
    if (!isOpen) return;
    isOpen = false;
    dispatch("close", { trigger: "select" });
  }

  setContext("carbon:HeaderAction", { select });

  // Closing unmounts the panel, so focus inside it (e.g. on an item whose
  // handler set `isOpen` to false) would fall to <body>.
  const syncFocusReturn = returnFocusOnClose(
    () => overflow.focusTarget(ref),
    () => refPanel,
  );
  $: syncFocusReturn(isOpen);
</script>

<button
  bind:this={ref}
  use:dismiss={{
    enabled: isOpen,
    listeners: [
      { type: "click", handler: handleOutsideClick },
      { type: "keydown", handler: handleKeydown },
    ],
  }}
  type="button"
  aria-expanded={isOpen ? "true" : "false"}
  aria-controls={isOpen ? `${id}-panel` : undefined}
  {id}
  class:bx--header__action={true}
  class:bx--header__action--active={isOpen}
  class:bx--header__action--anchored={anchored && isOpen}
  class:bx--header__action--text={text}
  class:bx--header__action--collapsed={$collapsed}
  {...$$restProps}
  class={buttonClass}
  on:click
  on:click={() => {
    isOpen = !isOpen;
    dispatch(isOpen ? "open" : "close", { trigger: "toggle" });
  }}
>
  {#if hasIconOnly}
    <span class={["bx--assistive-text", tooltipClass].filter(Boolean).join(" ")}
      >{iconDescription}</span
    >
  {/if}
  {#if isOpen}
    <slot name="closeIcon">
      <svelte:component this={closeIcon} size={20} />
    </slot>
  {:else}
    <slot name="icon"><svelte:component this={icon} size={20} /></slot>
    <slot name="badge" />
  {/if}
  <slot name="textChildren">
    {#if text}
      <span class:bx--header__action-text={true}>{text}</span>
    {/if}
  </slot>
</button>
{#if isOpen && animated}
  <div
    bind:this={refPanel}
    use:anchorPanel={anchored ? overflow.focusTarget(ref) : null}
    id="{id}-panel"
    role="region"
    aria-labelledby={id}
    class:bx--header-panel={true}
    class:bx--header-panel--expanded={true}
    class:bx--header-panel--anchored={anchored}
    transition:transitionFn|local={transitionParams}
  >
    <slot />
  </div>
{:else if isOpen}
  <div
    bind:this={refPanel}
    use:anchorPanel={anchored ? overflow.focusTarget(ref) : null}
    id="{id}-panel"
    role="region"
    aria-labelledby={id}
    class:bx--header-panel={true}
    class:bx--header-panel--expanded={true}
    class:bx--header-panel--anchored={anchored}
  >
    <slot />
  </div>
{/if}
