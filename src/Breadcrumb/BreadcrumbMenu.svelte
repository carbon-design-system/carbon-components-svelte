<script>
  // Internal: the neighbors of a `BreadcrumbItem` with a `menu`. The trigger
  // is an arrow, or the default slot.

  /**
   * @restProps {button}
   */

  /**
   * @type {ReadonlyArray<{ id: string; text: string; href?: string; icon?: any }>}
   */
  export let items = [];

  /** @type {string | undefined} */
  export let selectedId = undefined;

  /** @type {"page" | "true"} */
  export let current = "true";

  /** @type {boolean} */
  export let open = false;

  import { createEventDispatcher, setContext } from "svelte";
  import OverflowMenu from "../OverflowMenu/OverflowMenu.svelte";
  import OverflowMenuItem from "../OverflowMenu/OverflowMenuItem.svelte";
  import BuiltinCheckmark from "../icons/Checkmark.svelte";
  import BuiltinChevronDown from "../icons/ChevronDown.svelte";
  import { getIconContext } from "../utils/icon-context.js";

  const { Checkmark = BuiltinCheckmark, ChevronDown = BuiltinChevronDown } =
    getIconContext();

  const dispatch = createEventDispatcher();

  // Opens like any overflow menu, not with the caret of one placed in a
  // breadcrumb by hand.
  setContext("carbon:BreadcrumbItem", undefined);

  /**
   * @param {MouseEvent} event
   * @param {{ id: string; text: string; href?: string; icon?: any }} item
   */
  function select(event, item) {
    // The browser opens the link in a new tab or window.
    if (item.href && (event.ctrlKey || event.metaKey || event.shiftKey)) return;
    const goes = dispatch(
      "select",
      { selectedId: item.id, selectedItem: item },
      { cancelable: true },
    );
    if (!goes) event.preventDefault();
  }
</script>

<OverflowMenu
  size="sm"
  portalMenu
  maxHeight="15.5rem"
  menuOptionsClass="bx--breadcrumb-item__menu-options"
  bind:open
  {...$$restProps}
>
  <slot slot="menu"><ChevronDown /></slot>
  {#each items as item (item.id)}
    <OverflowMenuItem
      text={item.text}
      href={item.href}
      icon={item.icon}
      iconEnd={item.id === selectedId ? Checkmark : undefined}
      primaryFocus={item.id === selectedId}
      aria-current={item.id === selectedId ? current : undefined}
      on:click={(event) => select(event.detail, item)}
    />
  {/each}
</OverflowMenu>
