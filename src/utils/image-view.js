// @ts-check

/** @typedef {import("./image-view.d.ts").ImageView} ImageView */
/** @typedef {import("./image-view.d.ts").ImageMark} ImageMark */
/** @typedef {import("./image-view.d.ts").ImageFrame} ImageFrame */

// How much of the frame a mark takes when the viewer goes to it.
const MARK_SHARE = 0.8;
// Rounding, so a zoom that is a step isn't taken for just below it.
const EPSILON = 1e-6;

/**
 * @param {unknown} value
 * @param {number} min
 * @param {number} max
 * @param {number} fallback
 */
function clamp(value, min, max, fallback) {
  const number = Number(value);
  return Number.isFinite(number)
    ? Math.min(max, Math.max(min, number))
    : fallback;
}

/** @param {ImageFrame} frame */
export function fitImage({ width, height, ratio }) {
  const fitted = Math.min(width, height * ratio);
  return { width: fitted, height: fitted / ratio };
}

/**
 * @param {ImageView} view
 * @param {ImageFrame} frame
 * @returns {ImageView}
 */
export function clampView(view, frame) {
  const zoom = clamp(view.zoom, 1, Math.max(1, frame.maxZoom), 1);
  const fit = fitImage(frame);
  /**
   * @param {number} center
   * @param {number} room
   * @param {number} size
   */
  const inside = (center, room, size) => {
    // Half of what is in view, as a share of the picture.
    const half = size > 0 ? room / size / 2 : 0.5;
    return half >= 0.5 ? 0.5 : clamp(center, half, 1 - half, 0.5);
  };
  return {
    x: inside(view.x, frame.width, fit.width * zoom),
    y: inside(view.y, frame.height, fit.height * zoom),
    zoom,
  };
}

/**
 * @param {ImageView} view
 * @param {ImageFrame} frame
 */
export function placeImage(view, frame) {
  const { x, y, zoom } = clampView(view, frame);
  const fit = fitImage(frame);
  const width = fit.width * zoom;
  const height = fit.height * zoom;
  return {
    left: frame.width / 2 - x * width,
    top: frame.height / 2 - y * height,
    width,
    height,
  };
}

/**
 * @param {ImageView} view
 * @param {number} dx
 * @param {number} dy
 * @param {ImageFrame} frame
 */
export function panView(view, dx, dy, frame) {
  // From what is shown, so the first move isn't lost beyond an edge.
  const from = clampView(view, frame);
  const { width, height } = placeImage(from, frame);
  return clampView(
    {
      x: from.x + (width > 0 ? dx / width : 0),
      y: from.y + (height > 0 ? dy / height : 0),
      zoom: from.zoom,
    },
    frame,
  );
}

/**
 * @param {ImageView} view
 * @param {number} zoom
 * @param {ImageFrame} frame
 * @param {{ x: number; y: number }} [at]
 */
export function zoomView(view, zoom, frame, at) {
  const from = clampView(view, frame);
  const next = clamp(zoom, 1, Math.max(1, frame.maxZoom), from.zoom);
  const fit = fitImage(frame);
  if (!at || fit.width === 0) return clampView({ ...from, zoom: next }, frame);

  // The distance from the middle shrinks as a share of the larger picture.
  const change = 1 / from.zoom - 1 / next;
  return clampView(
    {
      x: from.x + ((at.x - frame.width / 2) / fit.width) * change,
      y: from.y + ((at.y - frame.height / 2) / fit.height) * change,
      zoom: next,
    },
    frame,
  );
}

/**
 * @param {number} zoom
 * @param {1 | -1} direction
 * @param {number} maxZoom
 */
export function stepZoom(zoom, direction, maxZoom) {
  const power = 2 ** Math.floor(Math.log2(Math.max(1, zoom)) + EPSILON);
  const steps = [power / 2, power * 0.75, power, power * 1.5, power * 2];
  const next =
    direction === 1
      ? steps.find((step) => step > zoom + EPSILON)
      : steps.reverse().find((step) => step < zoom - EPSILON);
  return clamp(next, 1, maxZoom, 1);
}

/**
 * @param {ImageMark} mark
 * @param {ImageFrame} frame
 */
export function viewMark(mark, frame) {
  const fit = fitImage(frame);
  const zoom = Math.min(
    (frame.width * MARK_SHARE) / (mark.width * fit.width),
    (frame.height * MARK_SHARE) / (mark.height * fit.height),
  );
  return clampView(
    {
      x: mark.x + mark.width / 2,
      y: mark.y + mark.height / 2,
      zoom: zoom === Number.POSITIVE_INFINITY ? frame.maxZoom : zoom,
    },
    frame,
  );
}

/**
 * @param {ImageMark} mark
 * @param {ImageView} view
 * @param {ImageFrame} frame
 */
export function isMarkInView(mark, view, frame) {
  const { left, top, width, height } = placeImage(view, frame);
  return (
    left + mark.x * width >= -1 &&
    top + mark.y * height >= -1 &&
    left + (mark.x + mark.width) * width <= frame.width + 1 &&
    top + (mark.y + mark.height) * height <= frame.height + 1
  );
}
