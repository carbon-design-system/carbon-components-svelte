import type { Writable } from "svelte/store";

type GetElement = () => Element | null | undefined;

/** The open modal dialogs, in the order they opened. */
export const openDialogs: Writable<GetElement[]>;

/** Returns a function to call once focus is back on the page. */
export function addOpenDialog(getElement: GetElement): () => void;

/** Whether a modal dialog keeps the user from `node`. */
export function isBehindDialog(
  dialogs: GetElement[],
  node: Element | null,
): boolean;
