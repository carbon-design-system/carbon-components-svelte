export type HiveOptions = {
  width: number;
  diameter: number;
  /** By the place of their nodes. */
  links: ReadonlyArray<{ source: number; target: number }>;
  widthOf: {
    name: (name: string) => number;
    count: (count: number) => number;
  };
};

export type HiveLayout = {
  width: number;
  height: number;
  cx: number;
  cy: number;
  /** The radius of a dot. */
  dot: number;
  /** Whether the counts have room beside the names. */
  hasCounts: boolean;
  /** From the middle, with how far out each is. */
  nodes: Array<{ x: number; y: number; out: number }>;
  /**
   * A link bends to the middle, so those of two axes are a bundle. On a single
   * axis and between two that face each other it bends out.
   */
  paths: string[];
  axes: Array<{
    group: string;
    count: number;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    label: {
      lines: string[];
      x: number;
      y: number;
      anchor: "start" | "middle" | "end";
    };
  }>;
};

/**
 * An axis for each group out from the middle, clockwise from the top. The nodes
 * of an axis stand by their number, or by how many links they have, the most
 * far out. A narrow place makes the axes shorter, and not the text.
 */
export function layoutHive(
  groups: ReadonlyArray<string>,
  nodes: ReadonlyArray<{
    group: string;
    links: ReadonlyArray<unknown>;
    /** `NaN` without one. */
    position: number;
  }>,
  options: HiveOptions,
): HiveLayout;

/** The place of the nearest dot, or -1 if none is close. */
export function dotAt(
  dots: ReadonlyArray<{ x: number; y: number }>,
  x: number,
  y: number,
): number;
