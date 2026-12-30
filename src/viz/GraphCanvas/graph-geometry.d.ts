import type { Layered, LayeredNode } from "../utils/layout-layered.js";

type Point = { x: number; y: number };

/** A line through its corners that ends in the arrow head. */
export function lineOf(points: ReadonlyArray<Point>): string;

export function headOf(points: ReadonlyArray<Point>): string;

/** The node at a point, and whether that is on the count at its corner. */
export function nodeAt(
  nodes: ReadonlyArray<LayeredNode>,
  x: number,
  y: number,
): { index: number; isCount: boolean };

/**
 * What a key does, as in `TreeChart`: up and down go through all nodes, right
 * goes to what a node leads to, and left folds it or goes back.
 */
export function graphKey(
  key: string,
  layout: Pick<Layered, "nodes" | "links">,
  at: number,
): { to: number } | "fold" | null;
