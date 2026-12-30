// @ts-check
// What shows of a drawing on a stage: a scale, and where its origin is.

import { pointerDrag } from "../../utils/pointer-drag.js";

/** Below this the names of 14 px are smaller than 12 px. */
export const READABLE = 0.85;
const LEAST = 0.25;
const MOST = 2;
/** A press that moves less than this is a click. */
const DRAG = 4;

/**
 * Keep the drawing on the stage: a side that is larger fills it, and one that
 * is smaller is in the middle.
 *
 * @param {import("./stage-view.d.ts").StageView} view
 * @param {import("./stage-view.d.ts").Box} box
 * @param {import("./stage-view.d.ts").Size} size
 * @returns {import("./stage-view.d.ts").StageView}
 */
export function keepIn({ k, tx, ty }, box, size) {
  /** @type {(at: number, from: number, length: number, room: number) => number} */
  const hold = (at, from, length, room) => {
    const [first, last] = [0 - from * k, room - (from + length) * k];
    return last > first
      ? (first + last) / 2
      : Math.min(first, Math.max(last, at));
  };
  return {
    k,
    tx: hold(tx, box.x, box.width, size.width),
    ty: hold(ty, box.y, box.height, size.height),
  };
}

/**
 * All of the drawing in the middle, not larger than it is.
 *
 * @param {import("./stage-view.d.ts").Box} box
 * @param {import("./stage-view.d.ts").Size} size
 * @returns {import("./stage-view.d.ts").StageView}
 */
export function showAll(box, size) {
  const k = Math.min(1, size.width / box.width, size.height / box.height);
  return centerOn(
    k,
    { x: box.x + box.width / 2, y: box.y + box.height / 2 },
    size,
  );
}

/**
 * The start of a drawing that is too large to read as a whole. What it begins
 * with is in the middle, or from its first one on where it doesn't fit.
 *
 * @param {ReadonlyArray<import("./stage-view.d.ts").Box>} first
 * @param {import("./stage-view.d.ts").Box} box
 * @param {import("./stage-view.d.ts").Size} size
 * @param {{ isVertical: boolean; around: number }} options
 * @returns {import("./stage-view.d.ts").StageView}
 */
export function showStart(first, box, size, { isVertical, around }) {
  /** @type {(from: number, to: number, room: number) => number} */
  const place = (from, to, room) =>
    (to - from) * READABLE + 2 * around <= room
      ? (room - (from + to) * READABLE) / 2
      : around - from * READABLE;
  const start = Number.MAX_SAFE_INTEGER;
  const across = isVertical
    ? place(
        Math.min(...first.map(({ x }) => x)),
        Math.max(...first.map(({ x, width }) => x + width)),
        size.width,
      )
    : place(
        Math.min(...first.map(({ y }) => y)),
        Math.max(...first.map(({ y, height }) => y + height)),
        size.height,
      );
  return keepIn(
    {
      k: READABLE,
      tx: isVertical ? across : start,
      ty: isVertical ? start : across,
    },
    box,
    size,
  );
}

/**
 * @param {number} k
 * @param {{ x: number; y: number }} point
 * @param {import("./stage-view.d.ts").Size} size
 * @returns {import("./stage-view.d.ts").StageView}
 */
export function centerOn(k, { x, y }, size) {
  return { k, tx: size.width / 2 - x * k, ty: size.height / 2 - y * k };
}

/**
 * Another scale, with the point of the drawing under `at` in its place.
 *
 * @param {import("./stage-view.d.ts").StageView} view
 * @param {number} factor
 * @param {{ x: number; y: number }} at On the stage.
 * @returns {import("./stage-view.d.ts").StageView}
 */
export function zoomBy({ k, tx, ty }, factor, { x, y }) {
  // A drawing that shows in full can be smaller than the least.
  const next = Math.min(MOST, Math.max(Math.min(LEAST, k), k * factor));
  const ratio = next / k;
  return { k: next, tx: x - (x - tx) * ratio, ty: y - (y - ty) * ratio };
}

/**
 * Move as little as it takes to bring a box onto the stage.
 *
 * @param {import("./stage-view.d.ts").StageView} view
 * @param {import("./stage-view.d.ts").Box} box
 * @param {import("./stage-view.d.ts").Size} size
 * @param {number} around On the stage, in pixels.
 * @returns {import("./stage-view.d.ts").StageView}
 */
export function reveal({ k, tx, ty }, box, size, around) {
  /** @type {(at: number, from: number, length: number, room: number) => number} */
  const move = (at, from, length, room) => {
    const start = from * k + at - around;
    const end = (from + length) * k + at + around - room;
    if (start < 0) return at - start;
    return end > 0 ? at - Math.min(end, start) : at;
  };
  return {
    k,
    tx: move(tx, box.x, box.width, size.width),
    ty: move(ty, box.y, box.height, size.height),
  };
}

/**
 * Keep a part of the drawing on the stage, and leave the rest of it free, for
 * a drawing that gets larger while it is used.
 *
 * @param {import("./stage-view.d.ts").StageView} view
 * @param {import("./stage-view.d.ts").Box} box
 * @param {import("./stage-view.d.ts").Size} size
 * @param {number} part On the stage, in pixels.
 * @returns {import("./stage-view.d.ts").StageView}
 */
export function keepPart({ k, tx, ty }, box, size, part) {
  /** @type {(at: number, from: number, length: number, room: number) => number} */
  const hold = (at, from, length, room) => {
    const own = Math.min(part, length * k, room);
    return Math.min(
      room - own - from * k,
      Math.max(own - (from + length) * k, at),
    );
  };
  return {
    k,
    tx: hold(tx, box.x, box.width, size.width),
    ty: hold(ty, box.y, box.height, size.height),
  };
}

/**
 * Move toward what is out of view, and not past its end.
 *
 * @param {import("./stage-view.d.ts").StageView} view
 * @param {{ x: number; y: number }} by On the stage, in pixels.
 * @param {import("./stage-view.d.ts").Box} box
 * @param {import("./stage-view.d.ts").Size} size
 * @returns {import("./stage-view.d.ts").StageView}
 */
export function scrollBy({ k, tx, ty }, by, box, size) {
  /** @type {(at: number, step: number, from: number, length: number, room: number) => number} */
  const move = (at, step, from, length, room) =>
    Math.min(
      Math.max(at, 0 - from * k),
      Math.max(Math.min(at, room - (from + length) * k), at + step),
    );
  return {
    k,
    tx: move(tx, by.x, box.x, box.width, size.width),
    ty: move(ty, by.y, box.y, box.height, size.height),
  };
}

/** @param {WheelEvent} event */
function wheelPixels({ deltaX, deltaY, deltaMode }) {
  const unit = deltaMode === 0 ? 1 : 16;
  return { x: deltaX * unit, y: deltaY * unit };
}

/**
 * Svelte action: a drag and the wheel move the view, and a pinch or the wheel
 * with Ctrl or Cmd zooms. The page scrolls when the view is at its end.
 *
 * @param {HTMLElement} node
 * @param {import("./stage-view.d.ts").StageOptions} options
 */
export function stagePointer(node, options) {
  let current = options;
  /** @type {{ x: number; y: number; isMoved: boolean } | null} */
  let last = null;
  let hasDragged = false;

  /** @param {WheelEvent} event */
  function onWheel(event) {
    const by = wheelPixels(event);
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      const { left, top } = node.getBoundingClientRect();
      current.onZoom(Math.exp(-by.y * 0.01), {
        x: event.clientX - left - node.clientLeft,
        y: event.clientY - top - node.clientTop,
      });
    } else if (current.onMove(-by.x, -by.y, true)) {
      event.preventDefault();
    }
  }

  const drag = pointerDrag(node, {
    onStart(event) {
      hasDragged = false;
      if (current.accept?.(event) === false) return false;
      last = { x: event.clientX, y: event.clientY, isMoved: false };
    },
    onMove(event) {
      if (!last) return;
      const [x, y] = [event.clientX - last.x, event.clientY - last.y];
      if (!last.isMoved && Math.hypot(x, y) < DRAG) return;
      last = { x: event.clientX, y: event.clientY, isMoved: true };
      hasDragged = true;
      current.onMove(x, y, false);
    },
    onEnd() {
      last = null;
    },
  });

  // A drag ends with a click, which isn't meant.
  /** @param {MouseEvent} event */
  function onClick(event) {
    if (!hasDragged) return;
    hasDragged = false;
    event.stopImmediatePropagation();
  }

  node.addEventListener("wheel", onWheel, { passive: false });
  node.addEventListener("click", onClick, true);
  return {
    /** @param {import("./stage-view.d.ts").StageOptions} next */
    update(next) {
      current = next;
    },
    destroy() {
      drag.destroy();
      node.removeEventListener("wheel", onWheel);
      node.removeEventListener("click", onClick, true);
    },
  };
}
