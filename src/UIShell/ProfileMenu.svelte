<script>
  /**
   * @event open - Dispatched when the user opens the menu.
   * @type {object}
   * @property {"toggle"} trigger
   */

  /**
   * @event close - Dispatched when the user closes the menu, with how, not when you set `isOpen` to `false`.
   * @type {object}
   * @property {"outside-click" | "toggle" | "escape-key" | "select"} trigger
   */

  /** @slot {{}} avatar - Trigger avatar. Falls back to a placeholder. */

  /**
   * Set to `true` to open the menu.
   * @bindable writable
   */
  export let isOpen = false;

  /**
   * Specify the accessible label for the trigger button.
   * @type {string}
   */
  export let iconDescription = "Profile";

  /**
   * Obtain a reference to the trigger button HTML element.
   * @bindable readonly
   * @type {null | HTMLButtonElement}
   */
  export let ref = null;

  /**
   * Animate the menu. Set to `true` for Carbon's slide, to slide params
   * (for example, `{ duration: "slow01" }`) to customize it, or to `{ fn }`
   * to use another transition. By default, the menu does not animate.
   * When `undefined`, the nearest `Motion` sets it through the `panel` role.
   * @type {import("../motion/resolve-transition.js").TransitionProp<import("../motion/transitions.js").SlideParams>}
   */
  export let transition = undefined;

  /** Set to `true` to prevent the menu from closing when clicking outside */
  export let preventCloseOnClickOutside = false;

  /**
   * Set an id for the trigger button. The menu id derives from it as
   * `{id}-menu`, so the server and the browser render the same id.
   * @type {string | undefined}
   */
  export let id = undefined;

  import { createEventDispatcher, setContext, tick } from "svelte";
  import { get } from "svelte/store";
  import UserAvatar from "../UserAvatar/UserAvatar.svelte";
  import { PROFILE_MENU_CONTEXT_KEY } from "../constants/context-keys.js";
  import BuiltinUser from "../icons/User.svelte";
  import { getMotionDefault } from "../motion/context.js";
  import { resolveTransition } from "../motion/resolve-transition.js";
  import { slide } from "../motion/transitions.js";
  import { dismiss } from "../utils/dismiss.js";
  import { createDomNodeRegistry } from "../utils/dom-node-registry.js";
  import { returnFocusOnClose } from "../utils/focus.js";
  import { getIconContext } from "../utils/icon-context.js";
  import { createIdScope } from "../utils/id-scope.js";
  import { isImeComposition } from "../utils/ime-composition.js";
  import { isOutsideClick } from "../utils/is-outside-click.js";
  import { pickEdgeMenuItem } from "../utils/pick-edge-menu-item.js";
  import { verticalListFocus } from "../utils/vertical-list-focus.js";
  import { joinHeaderOverflow } from "./header-overflow.js";

  const dispatch = createEventDispatcher();

  // Slotted `ProfileMenuDetail`s draw their ids from this scope.
  const scopeId = createIdScope(id, "profile-menu");
  $: menuId = `${id ?? scopeId}-menu`;

  const { User = BuiltinUser } = getIconContext();

  const overflow = joinHeaderOverflow();
  const { collapsed } = overflow;

  $: overflow.update({ node: ref, label: iconDescription, icon: User });

  /** @type {null | HTMLDivElement} */
  let refMenu = null;

  const slidePreset = { fn: slide };

  const motionDefault = getMotionDefault("panel");

  $: ({
    fn: transitionFn,
    params: transitionParams,
    animated,
  } = resolveTransition(transition ?? $motionDefault, slidePreset));

  const menuItemRegistry = createDomNodeRegistry();
  /** @type {import("svelte/store").Writable<ReadonlyArray<HTMLElement>>} */
  const menuItems = menuItemRegistry.items;
  /** @type {(node: HTMLElement) => void} */
  const registerMenuItem = menuItemRegistry.register;
  /** @type {(node: HTMLElement) => void} */
  const unregisterMenuItem = menuItemRegistry.unregister;

  setContext(PROFILE_MENU_CONTEXT_KEY, {
    menuItems,
    registerMenuItem,
    unregisterMenuItem,
    select,
  });

  /** @param {"outside-click" | "escape-key" | "select"} trigger */
  function close(trigger) {
    isOpen = false;
    dispatch("close", { trigger });
  }

  // Called by `ProfileMenuItem` once its click handlers have run.
  /** @type {() => void} */
  function select() {
    if (!isOpen) return;
    close("select");
  }

  /** @param {Event} event */
  function handleOutsideClick(event) {
    if (
      isOpen &&
      !preventCloseOnClickOutside &&
      isOutsideClick(event, [ref, refMenu])
    ) {
      close("outside-click");
    }
  }

  /** @param {Event} event */
  function handleKeydown(event) {
    if (isOpen && /** @type {KeyboardEvent} */ (event).key === "Escape") {
      // Escape that cancels an IME composition is not a close.
      if (isImeComposition(/** @type {KeyboardEvent} */ (event))) return;
      close("escape-key");
      overflow.focusTarget(ref)?.focus();
    }
  }

  /** @param {KeyboardEvent} event */
  async function handleTriggerKeydown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) {
        isOpen = true;
        dispatch("open", { trigger: "toggle" });
      }
      await tick();
      menuItemRegistry.flush();
      pickEdgeMenuItem(event.key, get(menuItems))?.focus();
    }
  }

  // Closing unmounts the panel, so focus inside it (e.g. on an item whose
  // handler set `isOpen` to false) would fall to <body>.
  const syncFocusReturn = returnFocusOnClose(
    () => overflow.focusTarget(ref),
    () => refMenu,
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
  aria-controls={isOpen ? menuId : undefined}
  aria-label={iconDescription}
  {id}
  class:bx--header__action={true}
  class:bx--header__action--active={isOpen}
  class:bx--profile-menu__trigger={true}
  class:bx--header__action--collapsed={$collapsed}
  {...$$restProps}
  on:click
  on:click={async (event) => {
    const wasOpen = isOpen;
    isOpen = !isOpen;
    dispatch(isOpen ? "open" : "close", { trigger: "toggle" });
    if (!wasOpen && isOpen && event.detail === 0) {
      await tick();
      menuItemRegistry.flush();
      get(menuItems)[0]?.focus();
    }
  }}
  on:keydown={handleTriggerKeydown}
>
  <span class:bx--profile-menu__avatar={true}>
    <slot name="avatar"><UserAvatar size="md" /></slot>
  </span>
</button>
{#if isOpen && animated}
  <div
    bind:this={refMenu}
    use:verticalListFocus={{ selector: ".bx--profile-menu__item" }}
    id={menuId}
    role="group"
    aria-label={iconDescription}
    class:bx--profile-menu={true}
    transition:transitionFn|local={transitionParams}
  >
    <slot />
  </div>
{:else if isOpen}
  <div
    bind:this={refMenu}
    use:verticalListFocus={{ selector: ".bx--profile-menu__item" }}
    id={menuId}
    role="group"
    aria-label={iconDescription}
    class:bx--profile-menu={true}
  >
    <slot />
  </div>
{/if}
