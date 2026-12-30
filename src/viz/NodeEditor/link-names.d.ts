import type { EditorBox, Point } from "./route-links.js";

export type LinkName = Point & {
  /** One, or two for a name that needs them. `y` is that of the first one. */
  lines: string[];
  anchor: "start" | "middle" | "end";
  /** Whether a part of the name is left out. */
  isCut: boolean;
};

/**
 * Where the names of the links stand: over the run into the node, where the
 * links of one port are apart, or else beside the upright run. That of a line
 * that goes around is on its outer side. Each keeps off the nodes, the other
 * names and the other lines, and is cut only where it can't.
 */
export function placeNames(
  lines: ReadonlyArray<ReadonlyArray<Point>>,
  /** Empty for a link without one. */
  names: ReadonlyArray<string>,
  boxes: ReadonlyArray<EditorBox>,
): Array<LinkName | null>;

/** What a name takes, by the estimate of its width. */
export function nameArea(
  name: Pick<LinkName, "x" | "y" | "lines" | "anchor">,
): Point & { width: number; height: number };
