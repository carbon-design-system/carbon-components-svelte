import type { ActionReturn } from "svelte/action";

export type SideNavPage = {
  link: HTMLAnchorElement;
  text: string;
  /** The names of the menus the page is in, from the outermost one. */
  group: string;
  /** The buttons of those menus. */
  triggers: HTMLElement[];
  icon: Element | null;
  current: boolean;
};

export function readPages(root: HTMLElement): SideNavPage[];

type WatchPagesOptions = { enabled: boolean; onChange: () => void };

/** Calls `onChange` when a link comes, goes or changes. */
export function watchPages(
  node: HTMLElement,
  options: WatchPagesOptions,
): ActionReturn<WatchPagesOptions>;

export function isPlainClick(event: MouseEvent): boolean;
