<script>
  /**
   * The one menu that every row of a tree shares. Its options also run from
   * their `shortcut` while it's closed.
   * @event {null} close
   */

  /** Specify the accessible name of the menu */
  export let labelText = "";

  import { createEventDispatcher, setContext } from "svelte";
  import ContextMenu from "../ContextMenu/ContextMenu.svelte";
  import {
    isApplePlatform,
    matchesShortcut,
  } from "../utils/keyboard-shortcut.js";

  const dispatch = createEventDispatcher();

  /** @type {null | HTMLElement} */
  let anchor = null;
  let open = false;

  /**
   * @type {Set<{ shortcut: string; disabled: boolean; run: (event: KeyboardEvent) => void }>}
   */
  const options = new Set();
  setContext("carbon:MenuShortcuts", options);

  /**
   * Opens at a point, with focus on the first option unless a pointer
   * opened it, as ContextMenu does for a `contextmenu` event.
   * @param {{ x: number; y: number; pointer?: boolean }} point
   */
  export function show({ x, y, pointer = false }) {
    anchor?.dispatchEvent(
      new MouseEvent("contextmenu", {
        cancelable: true,
        clientX: x,
        clientY: y,
        button: pointer ? 2 : 0,
      }),
    );
  }

  /**
   * Runs the option with this shortcut.
   * @param {KeyboardEvent} event
   * @returns {boolean} Whether an option has it, enabled or not
   */
  export function runShortcut(event) {
    if (open) return false;
    // A Mac laptop has no Delete key; Finder deletes with Command+Backspace.
    const appleDelete =
      event.key === "Backspace" && event.metaKey && isApplePlatform();
    for (const option of options) {
      if (!option.shortcut) continue;
      if (
        matchesShortcut(event, option.shortcut) ||
        (appleDelete && option.shortcut.toLowerCase() === "delete")
      ) {
        if (!option.disabled) option.run(event);
        return true;
      }
    }
    return false;
  }
</script>

<span bind:this={anchor} hidden></span>
<ContextMenu
  target={anchor}
  bind:open
  {labelText}
  on:close={() => dispatch("close")}
>
  <slot />
</ContextMenu>
