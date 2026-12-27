<script>
  /**
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   */

  /**
   * @event {MouseEvent} click
   * @event {MouseEvent} mousedown
   * @event {FocusEvent} focus
   * @event {FocusEvent} blur
   * @event {MouseEvent} mouseover
   * @event {MouseEvent} mouseenter
   * @event {MouseEvent} mouseleave
   * @event close
   * @type {object}
   * @property {"escape-key" | "outside-click" | "select"} trigger
   */

  /**
   * @event {CustomEvent<null>} introstart
   * @event {CustomEvent<null>} introend
   * @event {CustomEvent<null>} outrostart
   * @event {CustomEvent<null>} outroend
   */

  /** Read before the props, which default to these icons. */
  const {
    ChevronDown = BuiltinChevronDown,
    OverflowMenuVertical = BuiltinOverflowMenuVertical,
  } = getIconContext();

  /**
   * Required. Specify the trigger button text.
   * Alternatively, use the "labelChildren" slot for custom trigger content;
   * `labelText` is still used as the accessible name in that case.
   * When `iconOnly` is `true`, the text is not rendered but remains the
   * trigger's accessible name.
   * @type {string}
   */
  export let labelText;

  /** Set to `true` to render an icon-only trigger */
  export let iconOnly = false;

  /**
   * Specify the icon to render in the icon-only trigger.
   * @type {Icon}
   */
  export let icon = /** @type {Icon} */ (OverflowMenuVertical);

  /**
   * Specify the ARIA label and title for the icon-only trigger's icon.
   * Defaults to `labelText`.
   * @type {string | undefined}
   */
  export let iconDescription = undefined;

  /**
   * Specify the kind of button.
   * Does not apply when `iconOnly` is `true`; the icon-only trigger is
   * always ghost.
   * @type {"primary" | "tertiary" | "ghost"}
   */
  export let kind = "primary";

  /**
   * Specify the size of the trigger button and the menu's row height.
   * Inherits the parent `Form` or `InputGroup` size when unset, otherwise
   * `"md"`.
   * @type {"xs" | "sm" | "md" | "lg" | undefined}
   */
  export let size = undefined;

  /** Set to `true` to disable the trigger button */
  export let disabled = false;

  /**
   * Set the preferred direction the menu opens toward.
   * The menu flips to the opposite direction if there is not enough space.
   * @type {"top" | "bottom"}
   */
  export let direction = "bottom";

  /**
   * Align the menu to the trigger button.
   * `start` and `end` are the trigger's inline start and end, which swap
   * under `dir="rtl"`.
   * A menu that would run past a side of the window takes another
   * alignment for that open.
   * @type {"start" | "center" | "end"}
   */
  export let intrinsicAlign = "start";

  /**
   * Specify the maximum height of the menu.
   * A number is treated as pixels; a string is used as a CSS length.
   * The menu scrolls once its items exceed the height.
   * @type {number | string | undefined}
   */
  export let maxHeight = undefined;

  /**
   * Specify how the items show their `shortcut`: `"muted"` as text, `"soft"`
   * on one tinted background for the whole shortcut.
   * @type {"muted" | "soft"}
   */
  export let shortcutVariant = "muted";

  /**
   * Set to `true` to open the menu.
   * @bindable writable
   */
  export let open = false;

  /**
   * Animate the menu as it opens and closes. Set to `true` for Carbon's fly
   * (`fast01`, 2 px toward the side the menu opens on), to fly params (e.g.,
   * `{ duration: "fast02" }`) to customize it, or to `{ fn }` to use another
   * transition. The menu does not animate by default. When `undefined`, the
   * nearest `Motion` sets it through the `menu` role.
   * @type {import("../motion/resolve-transition.js").TransitionProp<import("../motion/transitions.js").FlyParams>}
   */
  export let transition = undefined;

  /**
   * Obtain a reference to the trigger button HTML element.
   * @type {null | HTMLButtonElement}
   * @bindable readonly
   */
  export let ref = null;

  import { getContext, onMount, setContext } from "svelte";
  import { readable, writable } from "svelte/store";
  import Button from "../Button/Button.svelte";
  import Menu from "../Menu/Menu.svelte";
  import {
    FORM_SIZE_CONTEXT_KEY,
    MENU_OPEN_CONTEXT_KEY,
  } from "../constants/context-keys.js";
  import { BUTTON_SIZE_BY_MENU_SIZE } from "../constants/sizes.js";
  import BuiltinChevronDown from "../icons/ChevronDown.svelte";
  import BuiltinOverflowMenuVertical from "../icons/OverflowMenuVertical.svelte";
  import { blurOnMouseClose } from "../utils/blur-on-mouse-close.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { listenMenuArrowOpen } from "../utils/menu-arrow-open.js";

  /**
   * The overflow menu scale is offset from MenuButton's: its unclassed
   * default is 40px ("md" here) and its largest, "xl", is 48px ("lg" here).
   */
  const ICON_TRIGGER_SIZE_CLASSES = {
    xs: "bx--overflow-menu--xs",
    sm: "bx--overflow-menu--sm",
    md: "",
    lg: "bx--overflow-menu--xl",
  };

  $: triggerClass = [
    "bx--menu-button__trigger",
    effectiveSize === "xs" && "bx--menu-button__trigger--xs",
    open && "bx--menu-button__trigger--open",
    $$restProps.class,
  ]
    .filter(Boolean)
    .join(" ");

  // Turning disabled on while open closes the menu, so no item stays
  // clickable under a disabled trigger. Closing here is not a dismissal, so
  // `close` does not fire.
  $: if (disabled && open) open = false;

  $: iconTriggerClass = [
    ICON_TRIGGER_SIZE_CLASSES[effectiveSize],
    $$restProps.class,
  ]
    .filter(Boolean)
    .join(" ");

  /**
   * @type {(event: MouseEvent) => void}
   */
  function toggle(event) {
    const wasOpen = open;
    open = !open;
    blurOnMouseClose(wasOpen, event, ref);
  }

  // ArrowDown or ArrowUp on the closed trigger opens the menu on its first
  // or last item.
  /** @type {import("svelte/store").Writable<null | "ArrowDown" | "ArrowUp">} */
  const openKey = writable(null);
  setContext(MENU_OPEN_CONTEXT_KEY, openKey);

  /** @type {(key: "ArrowDown" | "ArrowUp") => boolean} */
  function openFromArrow(key) {
    if (open || disabled) return false;
    openKey.set(key);
    open = true;
    return true;
  }

  /** @type {HTMLElement | null} */
  let arrowTrigger = null;
  let stopArrowOpen = () => {};
  /** @param {HTMLElement | null} node */
  function listenToTrigger(node) {
    // A bound ref invalidates on every update; only rebind a new element.
    if (node === arrowTrigger) return;
    stopArrowOpen();
    arrowTrigger = node;
    stopArrowOpen = listenMenuArrowOpen(node, openFromArrow);
  }
  $: listenToTrigger(ref);
  onMount(() => () => stopArrowOpen());

  // An unsized menu button takes the height of the fields beside it.
  /** @type {Record<string, "xs" | "sm" | "lg">} */
  const MENU_SIZE_BY_FORM_SIZE = { xs: "xs", sm: "sm", xl: "lg" };
  const formSize = getContext(FORM_SIZE_CONTEXT_KEY) ?? readable(undefined);
  $: effectiveSize = size ?? MENU_SIZE_BY_FORM_SIZE[$formSize] ?? "md";
</script>

{#if iconOnly}
  <button
    bind:this={ref}
    type="button"
    {disabled}
    class:bx--overflow-menu={true}
    class:bx--overflow-menu--open={open}
    class:bx--menu-button__trigger={true}
    {...$$restProps}
    class={iconTriggerClass}
    aria-haspopup="menu"
    aria-expanded={open ? "true" : "false"}
    aria-label={$$restProps["aria-label"] ?? labelText}
    on:mousedown|preventDefault
    on:click
    on:click={toggle}
    on:focus
    on:blur
    on:mouseover
    on:mouseenter
    on:mouseleave
  >
    <svelte:component
      this={icon}
      aria-label={iconDescription ?? labelText}
      title={iconDescription ?? labelText}
      class="bx--overflow-menu__icon"
    />
  </button>
{:else}
  <Button
    bind:ref
    {kind}
    size={BUTTON_SIZE_BY_MENU_SIZE[effectiveSize]}
    {disabled}
    icon={ChevronDown}
    iconPosition="end"
    {...$$restProps}
    class={triggerClass}
    aria-haspopup="menu"
    aria-expanded={open}
    aria-label={$$restProps["aria-label"] ?? labelText}
    on:mousedown={(event) => event.preventDefault()}
    on:mousedown
    on:click
    on:click={toggle}
    on:focus
    on:blur
    on:mouseover
    on:mouseenter
    on:mouseleave
  >
    <slot name="labelChildren">{labelText}</slot>
  </Button>
{/if}

<Menu
  anchor={ref}
  {direction}
  {intrinsicAlign}
  size={effectiveSize}
  {maxHeight}
  {shortcutVariant}
  {transition}
  intrinsicWidth
  bind:open
  {labelText}
  data-carbon-menu-button-icon-only={iconOnly ? true : undefined}
  on:close
  on:introstart
  on:introend
  on:outrostart
  on:outroend
>
  <slot />
</Menu>
