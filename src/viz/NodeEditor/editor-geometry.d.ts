import type { Box, Size } from "../utils/stage-view.js";
import type { EditorBox, Point } from "./route-links.js";

/** A node with its row, and its id as the row has it. */
export type NodeBox = EditorBox & { key: string | number; row: any };

/** How the rows say where nodes are and what is linked. */
export type ReadPlaces<N, L> = {
  ends: (row: L) => {
    source: string;
    target: string;
    sourcePort?: string;
    targetPort?: string;
  };
  /** Or `null` for a node without a place. */
  place: (row: N) => Point | null;
};

/** What the keys or the pointer are at. */
export type Spot = { kind: "node" | "link"; id: string };

export type ArrangeOptions = {
  isVertical: boolean;
  nodeWidth: number;
  nodeHeight: number;
  /** The grid places snap to, or 0. */
  snap: number;
  /** The widest name of a link, which gets room between the ranks. */
  nameWidth?: number;
  origin?: Point;
};

/** From left to right, and from top to bottom where they start together. */
export function sortBoxes<T extends Point>(
  boxes: ReadonlyArray<T>,
  isVertical: boolean,
): T[];

export function snapTo(value: number, step: number): number;

/** What all of the drawing takes, with room around it. */
export function boundsOf(
  boxes: ReadonlyArray<Box>,
  lines: ReadonlyArray<ReadonlyArray<Point>>,
  pad: number,
): Box;

/** The node at a point. The last one is on top. */
export function boxAt(
  boxes: ReadonlyArray<EditorBox>,
  point: Point,
): EditorBox | undefined;

export function isIn(box: Box, point: Point): boolean;

/** The port nearest to a point, if one is near. */
export function portAt<T extends { end: Point }>(
  ports: ReadonlyArray<T>,
  point: Point,
  scale: number,
): T | undefined;

/** The line at a point. */
export function lineAt<T extends { points: ReadonlyArray<Point> }>(
  lines: ReadonlyArray<T>,
  point: Point,
  scale: number,
): T | undefined;

export function areaOf(a: Point, b: Point): Box;

export function isOver(a: Box, b: Box): boolean;

/** The first free place for a node, from one on down. */
export function findPlace(
  place: Point,
  size: Size,
  boxes: ReadonlyArray<EditorBox>,
  snap: number,
): Point;

/** A place for each node, in ranks. */
export function arrange(
  ids: ReadonlyArray<string>,
  links: ReadonlyArray<{ source: string; target: string }>,
  options: ArrangeOptions,
): Map<string, Point>;

/**
 * Where a key goes: up and down through all nodes, and left and right along
 * the links, which are stops too. On a link, up and down go to the others of
 * the node it comes from.
 */
export function goByKey(
  key: string,
  nodes: ReadonlyArray<string>,
  links: ReadonlyArray<{ id: string; source: string; target: string }>,
  at: Spot | null,
): Spot | null;

/** The distance of the dots at a scale, so they never run together. */
export function dotsAt(grid: number, scale: number): number;
