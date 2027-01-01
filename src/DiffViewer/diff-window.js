// @ts-check
import { observeResize } from "../utils/shared-observer.js";
import {
  cutGroups,
  findUnit,
  keyOfRow,
  measureOffsets,
  rowOfKey,
} from "./cut-groups.js";

/** @import { DiffLayout } from "./cut-groups.js" */

/** What is drawn before the height of the box is known. */
const FIRST_UNITS = 100;

/** A difference that isn't a rounding error. */
const MIN_SHIFT = 0.1;

/** The advance of IBM Plex Mono, and close to that of other such fonts. */
const CHARACTER = 0.6;

const NEWLINE_ONLY = /^\n*$/;

/**
 * The line that a selection starts or ends in, or the one before the place
 * where it does.
 * @param {HTMLElement} lines
 * @param {Node} node
 * @param {number} offset
 */
function lineBefore(lines, node, offset) {
  const point = document.createRange();
  point.setStart(node, offset);
  /** @type {HTMLElement | undefined} */
  let found;
  for (const line of lines.querySelectorAll(".bx--code-line")) {
    if (point.comparePoint(line, 0) > 0) break;
    if (line instanceof HTMLElement) found = line;
  }
  return found;
}

/** @param {HTMLElement} line */
const keyOfLine = (line) =>
  line.dataset.line ??
  `${/** @type {HTMLElement} */ (line.nextElementSibling)?.dataset.line} twin`;

/**
 * The text of a part of a line, without what only screen readers get.
 * @param {Range} range
 */
function textOf(range) {
  const copy = range.cloneContents();
  for (const change of copy.querySelectorAll(".bx--diff-viewer__change")) {
    change.remove();
  }
  return copy.textContent ?? "";
}

/** @type {typeof import("./diff-window.js").textOfSelection} */
export function textOfSelection(lines, range, all, side) {
  const isStartInside = lines.contains(range.startContainer);
  const isEndInside = lines.contains(range.endContainer);
  const first = isStartInside
    ? lineBefore(lines, range.startContainer, range.startOffset)
    : undefined;
  const last = isEndInside
    ? lineBefore(lines, range.endContainer, range.endOffset)
    : undefined;
  /** @param {HTMLElement | undefined} line */
  const placeOf = (line) => {
    const key = line && keyOfLine(line);
    return line ? all.findIndex((each) => each.key === key) : -1;
  };
  const from = placeOf(first);
  const to = isEndInside ? placeOf(last) : all.length - 1;

  /** @type {string[]} */
  const texts = [];
  for (let i = Math.max(0, from); i <= to; i++) {
    const { row, isTwin } = all[i];
    const isOld = isTwin || row.change === "removed";
    if (side === "both" ? isTwin : isOld !== (side === "old")) continue;
    const start = i === from && first;
    const end = i === to && last;
    if (!start && !end) {
      texts.push(row.text);
      continue;
    }
    const part = document.createRange();
    part.selectNodeContents(start || end || lines);
    if (start) {
      const { startContainer, startOffset } = range;
      if (part.comparePoint(startContainer, startOffset) > 0) {
        // It starts after the line: with its line break, or further down.
        const isAtBreak =
          startContainer === start.nextSibling && startOffset === 0;
        if (isAtBreak && NEWLINE_ONLY.test(startContainer.textContent ?? "")) {
          texts.push("");
        }
        continue;
      }
      part.setStart(startContainer, startOffset);
    }
    if (end && part.comparePoint(range.endContainer, range.endOffset) <= 0) {
      part.setEnd(range.endContainer, range.endOffset);
    }
    texts.push(textOf(part));
  }
  return texts.join("\n");
}

/** @type {typeof import("./diff-window.js").createDiffWindow} */
export function createDiffWindow({ redraw, onModeChange }) {
  /** @type {HTMLElement | null} */
  let box = null;
  /** @type {HTMLElement | null} */
  let lines = null;
  /** @type {DiffLayout | undefined} */
  let layout;
  /** @type {number[]} */
  let offsets = [0];
  /** @type {Map<number, number>} */
  const heights = new Map();
  let lineHeight = 20;
  let room = Number.POSITIVE_INFINITY;
  /** What the heights depend on. */
  let mode = "";
  // The rows that are drawn without a gap, from `first` up to `end`.
  let first = 0;
  let end = 0;

  /**
   * What stays where it is in the box while the rows around it change: the
   * line with the focus, or the one at the top.
   * @type {{ key: number; y: number; element?: HTMLElement } | undefined}
   */
  let held;
  /** The row that comes to the middle of the box. */
  let aim = -1;
  let isAtEnd = false;
  /** @type {(() => void) | undefined} */
  let stop;
  let frame = 0;

  /** A box can be scaled, where its rows measure less than they take. */
  const scaleOf = () =>
    box?.offsetHeight
      ? box.getBoundingClientRect().height / box.offsetHeight
      : 1;

  /**
   * Where an element is in the content of the box.
   * @param {Element} element
   */
  const topOf = (element) =>
    box
      ? (element.getBoundingClientRect().top -
          box.getBoundingClientRect().top) /
          scaleOf() -
        box.clientTop +
        box.scrollTop
      : 0;

  /** @param {number} key */
  const unitOf = (key) =>
    layout?.unitOfKey.get(key) ?? layout?.unitOfRow[rowOfKey(key)] ?? 0;

  /** @param {HTMLElement} element */
  const keyOf = ({ dataset }) =>
    dataset.key ? Number(dataset.key) : keyOfRow(Number(dataset.line));

  /** What has the focus, or what is around it. */
  function focusedElement() {
    const focused = document.activeElement?.closest("[data-key], [data-line]");
    return focused instanceof HTMLElement && lines?.contains(focused)
      ? focused
      : undefined;
  }

  /** @param {HTMLElement} element */
  function isInView(element) {
    if (!box || element.offsetHeight === 0) return false;
    const y = topOf(element);
    const { scrollTop, clientHeight } = box;
    return y + element.offsetHeight > scrollTop && y < scrollTop + clientHeight;
  }

  /** Remember what is held. */
  function hold() {
    if (!box || !lines) return;
    let element = focusedElement();
    if (!element || !isInView(element)) {
      element = undefined;
      for (const each of lines.querySelectorAll("[data-key], [data-line]")) {
        if (!(each instanceof HTMLElement) || !isInView(each)) continue;
        element = each;
        break;
      }
    }
    if (element) {
      held = { key: keyOf(element), y: topOf(element), element };
    } else if (layout) {
      const unit = findUnit(offsets, box.scrollTop);
      held = { key: layout.keys[unit], y: offsets[unit] };
    }
  }

  /** What is in the DOM wherever the box is scrolled to. */
  function keep() {
    /** @type {Set<number>} */
    const units = new Set();
    if (!layout) return units;
    const { details, folds, keys } = layout;
    // What was typed in them would be lost.
    for (const unit of details) units.add(unit);
    if (held) units.add(unitOf(held.key));

    const focused = focusedElement();
    const focus = focused ? unitOf(keyOf(focused)) : undefined;
    if (focus !== undefined) units.add(focus);
    if (folds.length > 0) {
      // Tab goes to the next fold, which draws the one after it.
      units.add(folds[0]).add(folds[folds.length - 1]);
      for (const unit of [first, end - 1, focus]) {
        if (unit === undefined) continue;
        const next = folds.findIndex((fold) => fold > unit);
        if (next !== -1) units.add(folds[next]);
        const before = folds.slice(0, next === -1 ? undefined : next);
        const previous =
          before[before.length - (before.includes(unit) ? 2 : 1)];
        if (previous !== undefined) units.add(previous);
      }
    }

    const selection = document.getSelection();
    // Collapsed too: Shift with a click selects from there.
    if (selection && lines) {
      for (const [node, offset] of /** @type {const} */ ([
        [selection.anchorNode, selection.anchorOffset],
        [selection.focusNode, selection.focusOffset],
      ])) {
        if (!node || !lines.contains(node)) continue;
        const line = lineBefore(lines, node, offset);
        const row = line && Number.parseInt(keyOfLine(line), 10);
        const unit = row === undefined ? undefined : layout.unitOfRow[row];
        if (unit === undefined) continue;
        units.add(unit);
        if (unit + 1 < keys.length) units.add(unit + 1);
      }
    }
    return units;
  }

  /** @type {ReturnType<typeof import("./diff-window.js").createDiffWindow>["draw"]} */
  function draw(groups, next) {
    if (next && !layout) hold();
    layout = next;
    if (!next) return groups;
    offsets = measureOffsets(next, heights, { lineHeight, room });
    const count = next.keys.length;
    const height = box?.clientHeight ?? 0;
    if (!box || height === 0) {
      first = 0;
      end = Math.min(count, FIRST_UNITS);
    } else {
      let top = box.scrollTop;
      if (aim !== -1) top = offsets[next.unitOfRow[aim]] - height / 2;
      else if (held) top += offsets[unitOf(held.key)] - held.y;
      first = findUnit(offsets, top - height);
      end = Math.min(count, findUnit(offsets, top + 2 * height) + 1);
    }
    const units = keep();
    for (let unit = first; unit < end; unit++) units.add(unit);
    return cutGroups(groups, next, offsets, units);
  }

  /** Whether half a box above and below is drawn too. */
  function isCovered() {
    if (!box || !layout) return true;
    const { scrollTop, clientHeight } = box;
    const margin = clientHeight / 2;
    return (
      (first === 0 || offsets[first] <= scrollTop - margin) &&
      (end === layout.keys.length ||
        offsets[end] >= scrollTop + clientHeight + margin)
    );
  }

  /** Read how the lines are drawn, which depends on the width. */
  function readMode() {
    const line = lines?.querySelector("[data-line]");
    if (!box || !layout || !line) return true;
    const style = getComputedStyle(line);
    const group = line.closest(".bx--diff-viewer__group");
    const isGrid = !!group && getComputedStyle(group).display === "grid";
    const wraps = style.whiteSpace !== "pre";
    const next = `${isGrid} ${wraps ? line.clientWidth : ""} ${style.fontSize}`;
    if (next === mode) return true;
    mode = next;
    heights.clear();
    lineHeight = Number.parseFloat(style.minHeight) || lineHeight;
    room = Number.POSITIVE_INFINITY;
    if (wraps) {
      const gutter = Number.parseFloat(
        getComputedStyle(line, "::before").width,
      );
      const width =
        Number.parseFloat(style.fontSize) * CHARACTER +
        (Number.parseFloat(style.letterSpacing) || 0);
      const free =
        line.clientWidth -
        (gutter || 0) -
        (Number.parseFloat(style.paddingRight) || 0);
      room = Math.max(8, Math.floor(free / width));
    }
    onModeChange(isGrid, wraps);
    return false;
  }

  function measure() {
    if (!lines || !layout) return;
    const scale = scaleOf();
    for (const element of lines.querySelectorAll("[data-key]")) {
      if (!(element instanceof HTMLElement)) continue;
      const { height } = element.getBoundingClientRect();
      heights.set(Number(element.dataset.key), height / scale);
    }
    offsets = measureOffsets(layout, heights, { lineHeight, room });
  }

  function settle() {
    if (!box || !layout || box.clientHeight === 0) return;
    if (aim !== -1) {
      const line = lines?.querySelector(`[data-line="${aim}"]`);
      if (line instanceof HTMLElement) {
        box.scrollTop =
          topOf(line) - (box.clientHeight - line.offsetHeight) / 2;
      }
      aim = -1;
    } else if (isAtEnd) {
      box.scrollTop = box.scrollHeight;
    } else if (held?.element?.isConnected) {
      const shift = topOf(held.element) - held.y;
      if (Math.abs(shift) > MIN_SHIFT) box.scrollTop += shift;
    }
    isAtEnd = false;
    const isSameMode = readMode();
    measure();
    hold();
    if (!isSameMode || !isCovered()) redraw();
  }

  return {
    draw,
    settle,

    attach(nextBox, nextLines) {
      if (box === nextBox) return;
      stop?.();
      box = nextBox;
      lines = nextLines;
      if (!box || !lines || typeof ResizeObserver === "undefined") return;
      const stopBox = observeResize(box, settle);
      const stopLines = observeResize(lines, () => {
        // The browser reports a loop if what it observes changes again.
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(settle);
      });
      stop = () => {
        cancelAnimationFrame(frame);
        stopBox();
        stopLines();
      };
    },

    reset() {
      heights.clear();
      held = undefined;
      mode = "";
    },

    handleScroll() {
      if (!box || !layout) return;
      hold();
      if (isCovered()) return;
      const { scrollTop, clientHeight, scrollHeight } = box;
      isAtEnd = scrollTop + clientHeight >= scrollHeight - 1;
      redraw();
    },

    aimAt(row) {
      aim = row;
      redraw();
    },

    topOf,
  };
}
