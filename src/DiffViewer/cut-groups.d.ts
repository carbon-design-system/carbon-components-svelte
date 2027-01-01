import type { DiffDetail, DiffGroup, DiffLine, DiffPart } from "./diff-rows.js";

/** The room of what isn't drawn, or `undefined` for what is. */
interface Space {
  key: string;
  height: number;
}

export type DrawnLine =
  | (DiffLine & { unit?: number; height?: undefined })
  | (Space & { row?: undefined });

export type DrawnPart<Item extends DiffDetail> =
  | (Space & { kind: "space"; place?: number })
  | { kind: "code"; key: string; lines: DrawnLine[] }
  | (Exclude<DiffPart<Item>, { kind: "code" }> & { unit?: number });

export interface DrawnGroup<Item extends DiffDetail> {
  index: number | string;
  parts: DrawnPart<Item>[];
  /** The height of the groups that it stands for. */
  height?: number;
}

/** The rows of the diff as it is drawn, from top to bottom. */
export interface DiffLayout {
  isGrid: boolean;
  /** The first row of each group, and the end. */
  starts: number[];
  /** What each row is, in any layout of the same diff. */
  keys: number[];
  /** The width of each row's text. */
  columns: number[];
  indents: number[];
  details: number[];
  folds: number[];
  unitOfKey: Map<number, number>;
  /** The row that a line is in, folded or not. */
  unitOfRow: number[];
}

export interface LineMetrics {
  lineHeight: number;
  /** How many columns fit in a row. `Infinity` where lines don't wrap. */
  room: number;
}

/** The key of a line. */
export function keyOfRow(row: number): number;

/** The index of the diff row that a key belongs to. */
export function rowOfKey(key: number): number;

/**
 * Number the rows of a diff.
 * @param isGrid - Whether both sides are beside each other.
 */
export function layOutGroups(
  groups: DiffGroup<DiffDetail>[],
  isGrid: boolean,
): DiffLayout;

/** The top of each row, and the height of all. */
export function measureOffsets(
  layout: DiffLayout,
  heights: ReadonlyMap<number, number>,
  metrics: LineMetrics,
): number[];

/** The text that takes the most room. */
export function findLongest(rows: { text: string }[]): string;

/** The row at `y`. */
export function findUnit(offsets: number[], y: number): number;

/** The groups with the given rows alone, and room for the others. */
export function cutGroups<Item extends DiffDetail>(
  groups: DiffGroup<Item>[],
  layout: DiffLayout,
  offsets: number[],
  units: Iterable<number>,
): DrawnGroup<Item>[];
