// @ts-check
import { onMount, setContext } from "svelte";
import { writable } from "svelte/store";
import { MENU_OPEN_CONTEXT_KEY } from "../constants/context-keys.js";
import { hasModifierKey } from "./has-modifier-key.js";

/**
 * Let ArrowDown and ArrowUp on a closed menu's trigger open it on its first or
 * last item, as the APG menu button pattern allows. Call it while the
 * component initializes, and `listen` with the trigger whenever it may change.
 *
 * @param {() => boolean} tryOpen Opens the menu, and returns whether it did.
 * The key's default is prevented only then.
 * @returns {{ listen: (trigger: HTMLElement | null) => void }}
 */
export function createMenuArrowOpen(tryOpen) {
  /** @type {import("svelte/store").Writable<null | "ArrowDown" | "ArrowUp">} */
  const openKey = writable(null);
  setContext(MENU_OPEN_CONTEXT_KEY, openKey);

  /** @type {HTMLElement | null} */
  let current = null;

  /** @param {KeyboardEvent} event */
  function onKeydown(event) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    if (hasModifierKey(event)) return;
    if (!tryOpen()) return;
    openKey.set(event.key);
    event.preventDefault();
  }

  /** @param {HTMLElement | null} trigger */
  function listen(trigger) {
    // A bound ref invalidates on every update; only rebind a new element.
    if (trigger === current) return;
    current?.removeEventListener("keydown", onKeydown);
    current = trigger;
    current?.addEventListener("keydown", onKeydown);
  }

  onMount(() => () => listen(null));

  return { listen };
}
