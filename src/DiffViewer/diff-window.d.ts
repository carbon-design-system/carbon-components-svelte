import type { DiffLayout, DrawnGroup } from "./cut-groups.js";
import type { DiffDetail, DiffGroup, DiffLine } from "./diff-rows.js";

/**
 * The selected text of one side, or of both in one column, with the lines
 * that aren't in the DOM.
 * @param all - Every line, in the order of the DOM.
 */
export function textOfSelection(
  lines: HTMLElement,
  range: Range,
  all: DiffLine[],
  side: string,
): string;

/** Draws the lines near what a scroll box shows, and room for the others. */
export function createDiffWindow(options: {
  /** Draw again. `settle` follows once it is in the DOM. */
  redraw: () => void;
  onModeChange: (isGrid: boolean, wraps: boolean) => void;
}): {
  /** All of the groups without a layout. */
  draw: <Item extends DiffDetail>(
    groups: DiffGroup<Item>[],
    layout: DiffLayout | undefined,
  ) => DrawnGroup<Item>[];
  /** Hold the lines in view in place, and measure what was drawn. */
  settle: () => void;
  attach: (box: HTMLElement | null, lines: HTMLElement | null) => void;
  /** Forget another diff. */
  reset: () => void;
  handleScroll: () => void;
  /** Draw a row of the diff, and bring it to the middle. */
  aimAt: (row: number) => void;
  /** Where an element is in the content of the box. */
  topOf: (element: Element) => number;
};
