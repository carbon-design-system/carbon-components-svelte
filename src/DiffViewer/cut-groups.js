// @ts-check
import { columnsOf } from "../CodeEditor/code-text.js";

/**
 * @import { DiffDetail, DiffGroup, DiffLine, DiffPart } from "./diff-rows.js"
 * @import { DrawnGroup, DrawnLine, DrawnPart, DiffLayout, LineMetrics } from "./cut-groups.js"
 */

/** The `tab-size` in `css/_diff-viewer.scss`. */
const TAB_SIZE = 4;
/** A fold's height, in lines. */
const FOLD_LINES = 1.6;
/** What details are taken for until they are in the DOM, in lines. */
const DETAILS_LINES = 5;
/** The `--ccs-code-line-continue` in `css/_diff-viewer.scss`. */
const CONTINUE = 2;

// A key is a row's index times four, and what of the row it is.
const LINE = 0;
const FOLD = 1;
const DETAILS = 2;
const MORE_DETAILS = 3;

/** @type {typeof import("./cut-groups.js").keyOfRow} */
export const keyOfRow = (row) => row * 4 + LINE;

/** @type {typeof import("./cut-groups.js").rowOfKey} */
export const rowOfKey = (key) => Math.floor(key / 4);

/**
 * Visit each line and part of a group with the number of the row it takes in
 * the diff as it is drawn. Both sides of a line share one in a grid.
 * @template {DiffDetail} Item
 * @param {DiffGroup<Item>} group
 * @param {number} start
 * @param {boolean} isGrid
 * @param {(unit: number, part: DiffPart<Item>, line?: DiffLine) => void} visit
 * @returns {number} The number after its last one.
 */
function walk(group, start, isGrid, visit) {
  let next = start;
  let end = start;
  for (const part of group.parts) {
    if (part.kind === "code") {
      for (const line of part.lines) {
        const unit = isGrid && line.place ? start + line.place - 1 : next;
        if (!line.isTwin) next = unit + 1;
        end = Math.max(end, unit + 1);
        visit(unit, part, line);
      }
      continue;
    }
    let unit = next;
    if (isGrid && part.kind === "details") {
      if (part.place) unit = start + part.place - 1;
      else if (!part.isFirst) unit = next - 1;
    }
    next = unit + 1;
    end = Math.max(end, next);
    visit(unit, part);
  }
  return end;
}

/** @type {typeof import("./cut-groups.js").layOutGroups} */
export function layOutGroups(groups, isGrid) {
  /** @type {DiffLayout} */
  const layout = {
    isGrid,
    starts: [0],
    keys: [],
    columns: [],
    indents: [],
    details: [],
    folds: [],
    unitOfKey: new Map(),
    unitOfRow: [],
  };
  const { starts, keys, columns, indents, unitOfKey, unitOfRow } = layout;

  for (const group of groups) {
    const start = starts[starts.length - 1];
    const end = walk(group, start, isGrid, (unit, part, line) => {
      if (line) {
        const { index, text, indent } = line.row;
        if (line.isTwin) return;
        unitOfRow[index] = unit;
        const width = columnsOf(text, TAB_SIZE);
        keys[unit] ??= keyOfRow(index);
        if (width < (columns[unit] ?? 0)) return;
        columns[unit] = width;
        indents[unit] = indent;
      } else if (part.kind === "fold") {
        keys[unit] = part.fold.index * 4 + FOLD;
        layout.folds.push(unit);
        for (const { index } of part.fold.rows) unitOfRow[index] = unit;
      } else if (part.kind === "details" && keys[unit] === undefined) {
        const kind = part.isFirst ? DETAILS : MORE_DETAILS;
        keys[unit] = part.row.index * 4 + kind;
        layout.details.push(unit);
      }
    });
    starts.push(end);
  }
  keys.forEach((key, unit) => unitOfKey.set(key, unit));
  return layout;
}

/**
 * @param {number} columns
 * @param {number} indent
 * @param {number} room - Columns in a row.
 */
function countRows(columns, indent, room) {
  if (columns <= room) return 1;
  const hanging = Math.min(indent + CONTINUE, room / 2);
  return 1 + Math.ceil((columns - room) / (room - hanging));
}

/** @type {typeof import("./cut-groups.js").measureOffsets} */
export function measureOffsets(layout, heights, { lineHeight, room }) {
  const { keys, columns, indents } = layout;
  const offsets = [0];
  for (let unit = 0; unit < keys.length; unit++) {
    const key = keys[unit];
    let height = heights.get(key);
    if (height === undefined) {
      const kind = key % 4;
      if (kind === LINE) {
        height = lineHeight * countRows(columns[unit], indents[unit], room);
      } else height = lineHeight * (kind === FOLD ? FOLD_LINES : DETAILS_LINES);
    }
    offsets.push(offsets[unit] + height);
  }
  return offsets;
}

/** @type {typeof import("./cut-groups.js").findLongest} */
export function findLongest(rows) {
  let longest = "";
  let most = 0;
  for (const { text } of rows) {
    // A tab takes up to four columns, and a wide character two.
    if (text.length * TAB_SIZE <= most) continue;
    const columns = columnsOf(text, TAB_SIZE);
    if (columns <= most) continue;
    most = columns;
    longest = text;
  }
  return longest;
}

/** @type {typeof import("./cut-groups.js").findUnit} */
export function findUnit(offsets, y) {
  let low = 0;
  let high = Math.max(0, offsets.length - 2);
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (offsets[middle] <= y) low = middle;
    else high = middle - 1;
  }
  return low;
}

/** @type {typeof import("./cut-groups.js").cutGroups} */
export function cutGroups(groups, layout, offsets, units) {
  const { starts, keys, isGrid } = layout;
  const drawn = [...units].sort((a, b) => a - b);

  /**
   * Whether one of the units from `from` up to `to` is drawn.
   * @param {number} from
   * @param {number} to
   */
  const isDrawn = (from, to) => {
    let low = 0;
    let high = drawn.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (drawn[middle] < from) low = middle + 1;
      else high = middle;
    }
    return low < drawn.length && drawn[low] < to;
  };

  /**
   * The room of what isn't drawn. Keyed by what it starts with, so that it
   * never changes places with a line, which would move the line in the DOM.
   * @param {number} from
   * @param {number} to
   */
  const space = (from, to) => ({
    key: `space ${keys[from]}`,
    height: offsets[to] - offsets[from],
  });

  /**
   * @template {DiffDetail} Item
   * @param {DiffGroup<Item>} group
   * @param {number} start
   * @param {number} end
   */
  function cutParts(group, start, end) {
    /** @type {DrawnPart<Item>[]} */
    const parts = [];
    /** @type {Extract<DrawnPart<Item>, { kind: "code" }> | undefined} */
    let code;
    /** @type {DiffPart<Item> | undefined} */
    let source;
    let from = start;
    const isPlaced = isGrid && isPlacedGroup(group);

    if (isPlaced) {
      // Each of its lines has a place, and so has the room between them.
      for (let unit = start; unit < end; unit++) {
        if (isDrawn(unit, unit + 1)) continue;
        const first = unit;
        while (unit + 1 < end && !isDrawn(unit + 1, unit + 2)) unit++;
        const place = first - start + 1;
        parts.push({ kind: "space", place, ...space(first, unit + 1) });
      }
    }

    walk(group, start, isGrid, (unit, part, line) => {
      if (!isDrawn(unit, unit + 1)) return;
      const isNewPart = part !== source;
      source = part;
      const isBehind = !isPlaced && unit > from;
      const key = keys[unit];
      if (!line) {
        if (isBehind) parts.push({ kind: "space", ...space(from, unit) });
        from = unit + 1;
        if (part.kind !== "code") parts.push({ ...part, unit: key });
        return;
      }
      if (isNewPart || !code) {
        code = { kind: "code", key: part.key, lines: [] };
        if (isBehind) parts.push({ kind: "space", ...space(from, unit) });
        parts.push(code);
      } else if (isBehind) code.lines.push(space(from, unit));
      code.lines.push({ ...line, unit: key });
      // The line comes after its twin, in the same row.
      from = line.isTwin ? unit : unit + 1;
    });
    if (!isPlaced && from < end) {
      parts.push({ kind: "space", ...space(from, end) });
    }
    return parts;
  }

  /** @type {DrawnGroup<any>[]} */
  const cut = [];
  let from = -1;
  for (let i = 0; i < groups.length; i++) {
    const start = starts[i];
    const end = starts[i + 1];
    if (!isDrawn(start, end)) {
      if (from === -1) from = start;
      continue;
    }
    if (from !== -1) {
      const { key, height } = space(from, start);
      cut.push({ index: key, height, parts: [] });
      from = -1;
    }
    const parts = cutParts(groups[i], start, end);
    cut.push({ index: groups[i].index, parts });
  }
  if (from !== -1) {
    const { key, height } = space(from, starts[starts.length - 1]);
    cut.push({ index: key, height, parts: [] });
  }
  return cut;
}

/** @param {DiffGroup<DiffDetail>} group */
function isPlacedGroup({ parts: [first] }) {
  return first?.kind === "code" && first.lines[0]?.place !== undefined;
}
