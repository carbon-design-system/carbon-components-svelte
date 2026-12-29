import type { Readable, Subscriber, Unsubscriber } from "svelte/store";
import type { BreakpointSize } from "./breakpoints.js";

/**
 * Context key for a width store that stands in for the window's, set by
 * `UIShellContainer` so breakpoints inside it follow the container.
 */
export declare const BREAKPOINT_WIDTH_CONTEXT: "carbon:BreakpointWidth";

/**
 * Attaches `matchMedia` listeners for every breakpoint and invokes `callback`
 * with the current size immediately, then again on every subsequent change.
 * @param callback - Called with the current breakpoint size.
 * @returns Cleanup function that removes the listeners.
 */
export function observeBreakpoint(
  callback: (size: BreakpointSize) => void,
): () => void;

/**
 * Creates a readable store that returns the current breakpoint size: the
 * window's, or inside a `UIShellContainer`, the container's. Call during
 * component initialization.
 * It also provides functions for creating derived stores used to do comparisons.
 * @param options
 */
export function breakpointObserver(options?: { fallback?: BreakpointSize }): {
  subscribe: (
    this: void,
    run: Subscriber<BreakpointSize | undefined>,
    invalidate?: (value?: BreakpointSize | undefined) => void,
  ) => Unsubscriber;
  /**
   * Returns a store readable store that returns whether the current
   * breakpoint is smaller than size.
   * @param size - Size to compare against.
   */
  smallerThan: (size: BreakpointSize) => Readable<boolean>;
  /**
   * Returns a store readable store that returns whether the current
   * breakpoint is larger than size.
   * @param size - Size to compare against.
   */
  largerThan: (size: BreakpointSize) => Readable<boolean>;
};
