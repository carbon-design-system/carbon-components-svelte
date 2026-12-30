export type FitEntry = {
  id: string;
  kind: "item" | "text" | "divider";
  /** Size along the main axis, in pixels, as of the last time it was shown. */
  width: number;
  /** Higher stays visible longer. */
  priority: number;
  /** Never collapses. */
  pinned: boolean;
  /** How narrow it gets in a tight bar. */
  least?: number;
  /** Goes from a tight bar, the lowest first. */
  lastResort?: number;
};

/**
 * `hidden` are the ids that do not show: the entries that collapse into the
 * "More" menu, the texts with no room, and the dividers that no longer sit
 * between two shown items. `tight` is a bar where that isn't enough.
 */
export function fitActionBar(options: {
  entries: ReadonlyArray<FitEntry>;
  available: number;
  moreWidth: number;
}): { hidden: Set<string>; tight: boolean };

export function sameIds(
  a: ReadonlySet<string>,
  b: ReadonlySet<string>,
): boolean;
