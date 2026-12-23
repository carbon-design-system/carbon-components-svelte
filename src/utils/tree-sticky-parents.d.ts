export function stickyLines(depth: number, max: number): number;

export function getStickyParents<Row extends { depth: number }>(options: {
  getPathAt: (index: number) => Row[];
  scrollTop: number;
  itemHeight: number;
  max: number;
}): { rows: Row[]; hidden: number; lines: number };
