// @ts-check
import { onMount } from "svelte";
import { get } from "svelte/store";
import {
  acquireBodyScrollLock,
  releaseBodyScrollLock,
} from "../utils/body-scroll-lock.js";

/** A set of stores indicating whether a modal is open. */
const stores = new Set();

let modalsHoldLock = false;

function updateScrollLock() {
  const anyOpen = [...stores].some((open) => get(open));
  if (anyOpen === modalsHoldLock) return;
  modalsHoldLock = anyOpen;
  if (anyOpen) acquireBodyScrollLock();
  else releaseBodyScrollLock();
}

/**
 * Adds a modal's store to the open modal tracking.
 * Has to be called during component initialization.
 * Modal is automatically removed on destroy.
 * @param {import('svelte/store').Readable<boolean>} openStore
 *   Store that indicates whether the modal is opened.
 */
export function trackModal(openStore) {
  return onMount(() => {
    stores.add(openStore);
    const unsubscribe = openStore.subscribe(updateScrollLock);

    return () => {
      unsubscribe();
      stores.delete(openStore);

      updateScrollLock();
    };
  });
}
