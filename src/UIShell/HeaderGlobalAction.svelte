<script>
  /**
   * @template {import("../utils/icon-component.js").IconComponent} [Icon=any]
   * @extendProps {"../Button/Button.svelte"} ButtonProps
   */

  /** Set to `true` to use the active variant */
  export let isActive = false;

  /**
   * Specify the icon to render.
   * @type {Icon | undefined}
   */
  export let icon = /** @type {Icon | undefined} */ (undefined);

  /**
   * Obtain a reference to the HTML button element.
   * @type {null | HTMLButtonElement}
   * @bindable readonly
   */
  export let ref = null;

  import { setContext } from "svelte";
  import { writable } from "svelte/store";
  import Button from "../Button/Button.svelte";
  import { HEADER_BADGE_CONTEXT_KEY } from "../constants/context-keys.js";
  import { joinHeaderOverflow } from "./header-overflow.js";

  const overflow = joinHeaderOverflow();
  const { collapsed } = overflow;
  /** @type {import("svelte/store").Writable<undefined | { count: number | string | undefined; kind: "error" | "info" }>} */
  const badge = writable(undefined);
  setContext(HEADER_BADGE_CONTEXT_KEY, badge);

  $: overflow.update({
    node: ref,
    label: $$restProps.iconDescription,
    icon,
    disabled: $$restProps.disabled,
    shortcut: $$restProps.shortcut,
    badge: $badge,
  });

  $: buttonClass = [
    "bx--header__action",
    isActive && " bx--header__action--active",
    $collapsed && "bx--header__action--collapsed",
    $$restProps.class,
  ]
    .filter(Boolean)
    .join(" ");
</script>

{#if $$slots.badge}
  <div
    class:bx--btn__badge-wrapper={true}
    class:bx--header__action--collapsed={$collapsed}
  >
    <Button bind:ref {...$$restProps} class={buttonClass} size="lg" on:click>
      <svelte:component this={icon} slot="icon" size={20} />
    </Button>
    <slot name="badge" />
  </div>
{:else}
  <Button bind:ref {...$$restProps} class={buttonClass} on:click>
    <svelte:component this={icon} slot="icon" size={20} />
  </Button>
{/if}
