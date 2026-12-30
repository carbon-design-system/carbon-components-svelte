export type Point = { x: number; y: number };

export type Port = {
  id: string;
  kind: "in" | "out";
  side: "top" | "right" | "bottom" | "left";
  /** The name of its links, unless they have their own. */
  label?: string;
};

export type EditorBox = {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  ports: ReadonlyArray<Port>;
};

/** Where a line meets a node, and the way out of it. */
export type End = Point & { dx: number; dy: number };

/** A port on the side of its node. Those of a side share it evenly. */
export function portPoint(
  box: EditorBox,
  name: string | undefined,
  /** Of the port to take without a name. */
  kind: "in" | "out",
): End;

/**
 * The corners of each line. Those of one port turn at the same place, and
 * others don't turn on top of them. A line goes around the nodes in its way.
 * One that runs back has a way of its own.
 */
export function routeLinks(
  boxes: ReadonlyArray<EditorBox>,
  links: ReadonlyArray<{ from: End; to: End; name?: string }>,
): Point[][];
