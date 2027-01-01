/** Where `el` is in its `offsetParent`, less what a box between has scrolled. */
export function scrolledOffset(el: HTMLElement): { top: number; left: number };

/** The size of `el` without its transform, to a fraction of a pixel. */
export function exactSize(el: HTMLElement): { width: number; height: number };
