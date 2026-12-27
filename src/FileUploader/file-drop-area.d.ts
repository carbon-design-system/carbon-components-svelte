import type { ActionReturn } from "svelte/action";

export type FileDropAreaOptions = {
  /** Set to `false` to listen to nothing. */
  active: boolean;
  /** Take files anywhere in the window, or only on the element. */
  target: "element" | "window";
  /** Refuse files, but still keep the browser from opening them. */
  disabled: boolean;
  /** Files start to hang over the area, or no longer do. */
  onHover: (dataTransfer: DataTransfer | null) => void;
  onDrop: (dataTransfer: DataTransfer | null) => void;
  onPaste: (files: File[]) => void;
};

/**
 * Whether files from outside the page are dragged. An image or a link of a
 * page also counts as a file in Chrome, but carries its HTML.
 */
export function hasFiles(dataTransfer: DataTransfer | null): boolean;

/**
 * Take files that are dropped or pasted anywhere on an element or in the
 * window. Text, links, and files over another drop target or a dialog are
 * left alone.
 */
export function fileDropArea(
  node: HTMLElement,
  options: FileDropAreaOptions,
): ActionReturn<FileDropAreaOptions>;
