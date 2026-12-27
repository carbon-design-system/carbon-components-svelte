/** What part of a picture is in view. Shares of the picture, not pixels. */
export type ImageView = {
  /** The point in the middle, from the left edge (0) to the right (1). */
  x: number;
  /** The point in the middle, from the top edge (0) to the bottom (1). */
  y: number;
  /** 1 shows the whole picture. */
  zoom: number;
};

/** A place in a picture, as shares of it. */
export type ImageMark = {
  id: string;
  /** What is there. */
  text: string;
  /** The left edge. */
  x: number;
  /** The top edge. */
  y: number;
  width: number;
  height: number;
  /** @default "info" */
  kind?: "info" | "error";
};

/** The frame, and the picture's width divided by its height. */
export type ImageFrame = {
  width: number;
  height: number;
  ratio: number;
  maxZoom: number;
};

/** The size of the whole picture in the frame. */
export function fitImage(frame: ImageFrame): { width: number; height: number };

/** The nearest view that leaves no empty edge the picture could fill. */
export function clampView(view: ImageView, frame: ImageFrame): ImageView;

/** Where the picture is, in pixels from the corner of the frame. */
export function placeImage(
  view: ImageView,
  frame: ImageFrame,
): { left: number; top: number; width: number; height: number };

/** Move what is in view by a distance in pixels. */
export function panView(
  view: ImageView,
  dx: number,
  dy: number,
  frame: ImageFrame,
): ImageView;

/**
 * Zoom, and keep the point under `at` where it is: pixels from the corner of
 * the frame, its middle by default.
 */
export function zoomView(
  view: ImageView,
  zoom: number,
  frame: ImageFrame,
  at?: { x: number; y: number },
): ImageView;

/** The next step up or down: 1, 1.5, 2, 3, 4, 6, 8 and so on. */
export function stepZoom(
  zoom: number,
  direction: 1 | -1,
  maxZoom: number,
): number;

/** A view with the mark in the middle and room around it. */
export function viewMark(mark: ImageMark, frame: ImageFrame): ImageView;

/** `true` when the whole mark is in view. */
export function isMarkInView(
  mark: ImageMark,
  view: ImageView,
  frame: ImageFrame,
): boolean;
