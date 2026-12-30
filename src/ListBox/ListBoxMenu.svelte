<script>
  /**
   * @restProps {div}
   * @event {CustomEvent<null>} introstart
   * @event {CustomEvent<null>} introend
   * @event {CustomEvent<null>} outrostart
   * @event {CustomEvent<null>} outroend
   */

  /** Set an id for the top-level element */
  export let id = useId("list-box-menu");

  /**
   * Obtain a reference to the HTML element.
   * @bindable readonly
   * @type {null | HTMLDivElement}
   */
  export let ref = null;

  /**
   * Set to `true` to put the `search` slot above the options, in a dialog
   * around both.
   * @type {boolean}
   */
  export let search = false;

  /**
   * Set to `true` to put the `footer` slot below the options, in an element
   * around both.
   * @type {boolean}
   */
  export let footer = false;

  /**
   * With `search` or `footer`, the style of the options. `style` goes on the
   * element around them.
   * @type {string | undefined}
   */
  export let optionsStyle = undefined;

  /**
   * Set to `true` to render the menu in a portal,
   * allowing it to escape containers with `overflow: hidden`.
   * @type {boolean}
   */
  export let portal = false;

  /**
   * Set to `true` to open the floating portal.
   * Only used when `portal` is `true`.
   * @type {boolean}
   */
  export let open = false;

  /**
   * Specify the anchor element to position the portal relative to.
   * Only used when `portal` is `true`.
   * @type {null | HTMLElement}
   */
  export let anchor = null;

  /**
   * Specify the direction of the menu.
   * Only used when `portal` is `true`.
   * @type {"bottom" | "top"}
   */
  export let direction = "bottom";

  /**
   * Specify which edge of the field the menu lines up with when it is wider
   * than the field, as the inline `Dropdown` menu is. `"end"` opens the menu
   * toward the start side instead of past the field's end.
   * @type {"start" | "end"}
   */
  export let align = "start";

  /**
   * Class applied to a wrapper element inside the portal.
   * Only used when `portal` is `true`.
   * @type {string | undefined}
   */
  export let portalHostClass = undefined;

  /**
   * Set to `true` to let an option's label wrap onto as many lines as it
   * needs instead of being truncated with an ellipsis.
   * @type {boolean}
   */
  export let wrapOptions = false;

  /**
   * Set to `true` when an option has a second line, which gives every option
   * the height of two.
   * @type {boolean}
   */
  export let twoLine = false;

  /**
   * Set to `true` when the menu ends with a `ListBoxMenuSummary`.
   * @type {boolean}
   */
  export let summary = false;

  /**
   * DOM id of the highlighted option (`{instanceId}-{item.id}`).
   * Applied as a two-node class change so `{#each}` does not re-run
   * every `ListBoxMenuItem` on ArrowDown.
   * @type {undefined | null | string}
   */
  export let highlightedId = undefined;

  /**
   * When `false`, skip scrolling the highlighted option into view
   * (pointer hover already has the item on screen).
   * @type {boolean}
   */
  export let highlightScroll = true;

  /**
   * Animate the menu as it opens and closes. Set to `true` for Carbon's
   * slide at `fast02` (a fade at `fast02` when `portal` is `true`), to
   * params (e.g., `{ duration: "moderate01" }`) to customize it, or to
   * `{ fn }` to use another transition. The menu does not animate by default.
   * When `undefined`, the nearest `Motion` sets it through the `menu` role.
   * @type {import("../motion/resolve-transition.js").TransitionProp<import("../motion/transitions.js").SlideParams>}
   */
  export let transition = undefined;

  import { setContext } from "svelte";
  import FloatingPortal from "../Portal/FloatingPortal.svelte";
  import { getMotionDefault } from "../motion/context.js";
  import { resolveTransition } from "../motion/resolve-transition.js";
  import { fade, slide } from "../motion/transitions.js";
  import { useId } from "../utils/id-scope.js";
  import ListBoxMenuContent from "./ListBoxMenuContent.svelte";
  import {
    createHighlightCursor,
    HIGHLIGHT_CURSOR_KEY,
  } from "./highlight-cursor.js";

  // Carbon's `.bx--list-box__menu` animates `max-height` at `fast02`. A portal
  // measures the menu to place it and to pick a side, so a menu that grows
  // from zero height would open below a field and jump above it once it no
  // longer fits, and one that opens upward would shrink away from its field.
  // In a portal the preset fades instead, which leaves the size alone.
  // The parent's `{#if open}` adds and removes the menu, so the directive is
  // global.
  /** @type {{ fn: import("../motion/resolve-transition.js").TransitionFunction; params: import("../motion/transitions.js").SlideParams }} */
  const slidePreset = { fn: slide, params: { duration: "fast02" } };
  /** @type {{ fn: import("../motion/resolve-transition.js").TransitionFunction; params: import("../motion/transitions.js").SlideParams }} */
  const fadePreset = { fn: fade, params: { duration: "fast02" } };

  const motionDefault = getMotionDefault("menu");

  $: ({
    fn: transitionFn,
    params: transitionParams,
    animated,
  } = resolveTransition(
    transition ?? $motionDefault,
    portal ? fadePreset : slidePreset,
  ));

  /** @type {ReturnType<typeof import("./highlight-cursor.js").createHighlightCursor>} */
  const highlightCursor = createHighlightCursor();
  setContext(HIGHLIGHT_CURSOR_KEY, highlightCursor);

  $: highlightCursor.set(highlightedId, { scroll: highlightScroll });
</script>

{#if portal}
  <FloatingPortal {anchor} {direction} {open}>
    <div
      class={portalHostClass}
      class:bx--list-box__menu-host--align-end={align === "end"}
    >
      <ListBoxMenuContent
        bind:ref
        {search}
        {footer}
        {optionsStyle}
        {id}
        alignEnd={align === "end"}
        {wrapOptions}
        {twoLine}
        {summary}
        positionStatic
        {animated}
        {transitionFn}
        {transitionParams}
        {...$$restProps}
        on:scroll
        on:mouseleave
        on:introstart
        on:introend
        on:outrostart
        on:outroend
      >
        <slot name="search" slot="search" />
        <slot name="footer" slot="footer" />
        <slot />
      </ListBoxMenuContent>
    </div>
  </FloatingPortal>
{:else}
  <ListBoxMenuContent
    bind:ref
    {search}
    {footer}
    {optionsStyle}
    {id}
    alignEnd={align === "end"}
    {wrapOptions}
    {twoLine}
    {summary}
    {animated}
    {transitionFn}
    {transitionParams}
    {...$$restProps}
    on:scroll
    on:mouseleave
    on:introstart
    on:introend
    on:outrostart
    on:outroend
  >
    <slot name="search" slot="search" />
    <slot name="footer" slot="footer" />
    <slot />
  </ListBoxMenuContent>
{/if}
