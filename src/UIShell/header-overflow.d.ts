import type { Readable } from "svelte/store";
import type { IconComponent } from "../utils/icon-component.js";

export interface HeaderOverflowEntry {
  /** The control. Clicked from the menu. */
  node: HTMLElement | null;
  /** Falls back to the text of the node. */
  label?: string;
  icon?: IconComponent;
  disabled?: boolean;
  shortcut?: string;
  /**
   * The room to keep, for a control that grows into what there is. Without
   * it, the control is measured.
   */
  rem?: number;
  /** Has a shortcut hint, which goes before any control does. */
  hint?: boolean;
  /** Its `BadgeIndicator`, for "More" and the menu. */
  badge?: { count: number | string | undefined; kind: "error" | "info" };
  /** Instead of a click on the node. */
  activate?: () => void;
  /** Stays in the header. */
  pinned?: boolean;
  /** Higher stays in the header longer. */
  priority?: number;
}

/**
 * Let a header control move into the "More" menu of its `HeaderUtilities`.
 * Call `update` from a `$:` statement. Hide the control while `collapsed`,
 * and return focus to `focusTarget(ref)`: a hidden control can't take it.
 */
export function joinHeaderOverflow(): {
  collapsed: Readable<boolean>;
  /** Leave the shortcut hint out. */
  hintless: Readable<boolean>;
  update: (entry: HeaderOverflowEntry) => void;
  focusTarget: (node: HTMLElement | null) => HTMLElement | null;
};

/** Set on the header to let the product name and `HeaderSwitcher` shrink. */
export const BRAND_MIN_WIDTH: "--ccs-header-brand-min-width";

export function isInFlow(element: Element): boolean;

/** By how much an element runs past either side of the header, in pixels. */
export function overshoot(header: Element, element: Element): number;

/** The room the header has for its utilities, up to `wanted`. */
export function headerRoom(
  header: HTMLElement,
  utilities: HTMLElement,
  wanted: number,
): number;
