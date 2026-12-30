/** What shows of a drawing: a scale, and where its origin is on the stage. */
export type StageView = { k: number; tx: number; ty: number };
export type Box = { x: number; y: number; width: number; height: number };
export type Size = { width: number; height: number };

/** The least scale at which names can be read. */
export const READABLE: number;

/**
 * Keep the drawing on the stage: a side that is larger fills it, and one that
 * is smaller is in the middle.
 */
export function keepIn(view: StageView, box: Box, size: Size): StageView;

/** All of the drawing in the middle, not larger than it is. */
export function showAll(box: Box, size: Size): StageView;

/**
 * The start of a drawing that is too large to read as a whole. What it begins
 * with is in the middle, or from its first one on where it doesn't fit.
 */
export function showStart(
  first: ReadonlyArray<Box>,
  box: Box,
  size: Size,
  options: {
    isVertical: boolean;
    /** On the stage, in pixels. */
    around: number;
  },
): StageView;

export function centerOn(
  k: number,
  point: { x: number; y: number },
  size: Size,
): StageView;

/** Another scale, with the point of the drawing under `at` in its place. */
export function zoomBy(
  view: StageView,
  factor: number,
  at: { x: number; y: number },
): StageView;

/** Move as little as it takes to bring a box onto the stage. */
export function reveal(
  view: StageView,
  box: Box,
  size: Size,
  /** On the stage, in pixels. */
  around: number,
): StageView;

/**
 * Keep a part of the drawing on the stage, and leave the rest of it free, for
 * a drawing that gets larger while it is used.
 */
export function keepPart(
  view: StageView,
  box: Box,
  size: Size,
  /** On the stage, in pixels. */
  part: number,
): StageView;

/** Move toward what is out of view, and not past its end. */
export function scrollBy(
  view: StageView,
  /** On the stage, in pixels. */
  by: { x: number; y: number },
  box: Box,
  size: Size,
): StageView;

export type StageOptions = {
  /** Returns whether the view has moved. */
  onMove: (x: number, y: number, isWheel: boolean) => boolean;
  onZoom: (factor: number, at: { x: number; y: number }) => void;
  /** Return `false` for a press that isn't a drag of the stage. */
  accept?: (event: PointerEvent) => boolean;
};

/**
 * Svelte action: a drag and the wheel move the view, and a pinch or the wheel
 * with Ctrl or Cmd zooms. The page scrolls when the view is at its end.
 */
export function stagePointer(
  node: HTMLElement,
  options: StageOptions,
): { update: (options: StageOptions) => void; destroy: () => void };
