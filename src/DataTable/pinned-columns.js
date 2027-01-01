// @ts-check
import { idToken } from "../utils/id-token.js";
import { observeResize } from "../utils/shared-observer.js";

/** A table keeps its pins while this many pixels are left to scroll. */
const ROOM = 160;

const LENGTH = /^\s*\d*\.?\d+(?:px|rem|em|ch|ex|vw|vh)\s*$/;

/**
 * The columns in the order that they show: those pinned to the start first,
 * and those pinned to the end last.
 * @template {{ columnPinned?: "start" | "end" }} Header
 * @param {Header[]} headers
 * @returns {Header[]}
 */
export function orderByPin(headers) {
  if (!headers.some((header) => header.columnPinned)) return headers;
  return [
    ...headers.filter((header) => header.columnPinned === "start"),
    ...headers.filter((header) => !header.columnPinned),
    ...headers.filter((header) => header.columnPinned === "end"),
  ];
}

/**
 * The class and style of the cells of each pinned column. The style points
 * to a property that the table sets, so a new width doesn't change each cell.
 * @param {ReadonlyArray<{ key: string; columnPinned?: "start" | "end" }>} headers - In the order that they show
 * @param {ReadonlyArray<string>} leading - The columns before them, which pin with the start
 * @returns {import("./pinned-columns.js").Pins | null}
 */
export function pinColumns(headers, leading) {
  const start = headers.filter(({ columnPinned }) => columnPinned === "start");
  const end = headers
    .filter(({ columnPinned }) => columnPinned === "end")
    .reverse();
  if (start.length + end.length === 0) return null;
  /** @type {import("./pinned-columns.js").Pins} */
  const pins = { leading: {}, columns: {}, start: [], end: [] };
  if (start.length > 0) {
    for (const name of leading) {
      pins.leading[name] = offsetStyle("start", pins.start.length);
      pins.start.push(name);
    }
  }
  for (const [side, columns] of /** @type {const} */ ([
    ["start", start],
    ["end", end],
  ])) {
    for (const [index, { key }] of columns.entries()) {
      const name = `bx--table-column--pinned-${side}`;
      pins.columns[key] = {
        class: index === columns.length - 1 ? `${name} ${name}-edge` : name,
        style: offsetStyle(side, pins[side].length),
      };
      pins[side].push(key);
    }
  }
  return pins;
}

/**
 * @param {"start" | "end"} side
 * @param {number} index
 */
function offsetStyle(side, index) {
  return `--ccs-pinned-offset: var(--ccs-pinned-${side}-${index})`;
}

/**
 * The class and style of a heading over pinned columns next to each other.
 * @param {import("./pinned-columns.js").Pins | null} pins
 * @param {ReadonlyArray<{ key: string }>} headers
 * @returns {{ class: string; style: string } | undefined}
 */
export function pinOfHeading(pins, headers) {
  const first = pins?.columns[headers[0].key];
  const last = pins?.columns[headers[headers.length - 1].key];
  if (!first || !last) return undefined;
  return pins?.start.includes(headers[0].key)
    ? { class: last.class, style: first.style }
    : { class: first.class, style: last.style };
}

/**
 * The properties that the cells' styles point to: how far each pinned column
 * is from its edge of the table, and the width of all of them.
 * @param {import("./pinned-columns.js").Pins} pins
 * @param {(name: string) => string | null | undefined} widthOf - The width of a column, as a CSS length
 */
export function pinnedOffsets(pins, widthOf) {
  return /** @type {const} */ (["start", "end"])
    .flatMap((side) => {
      /** @type {string[]} */
      const before = [];
      const sum = () =>
        before.length > 1
          ? `calc(${before.join(" + ")})`
          : (before[0] ?? "0px");
      const offsets = pins[side].map((name, index) => {
        const offset = sum();
        const width = widthOf(name);
        before.push(width && LENGTH.test(width) ? width.trim() : "0px");
        return `--ccs-pinned-${side}-${index}: ${offset}`;
      });
      return before.length > 0
        ? [...offsets, `--ccs-pinned-${side}: ${sum()}`]
        : offsets;
    })
    .join("; ");
}

/**
 * Which edges keep their pins, given the room that the table has. On a
 * narrow one those at the end let go first, then all of them.
 * @param {number} room
 * @param {number} start - The width of the columns pinned to the start
 * @param {number} end
 */
export function heldPins(room, start, end) {
  return {
    start: room - start >= ROOM,
    end: room - start - end >= ROOM,
  };
}

/**
 * Call `onChange` with the widths of the pinned columns and the room of the
 * table, now and when they change.
 * @param {HTMLElement} root - The element around the table
 * @param {import("./pinned-columns.js").Pins} pins
 * @param {string} id - The table's id
 * @param {(sizes: import("./pinned-columns.js").PinSizes) => void} onChange
 * @returns {() => void}
 */
export function observePins(root, pins, id, onChange) {
  const table = root.querySelector("table");
  const cells = [...(table?.tHead?.querySelectorAll("th") ?? [])];
  const leading = Object.keys(pins.leading);
  const pinned = [...pins.start, ...pins.end].flatMap((name) => {
    const at = leading.indexOf(name);
    const cell =
      at < 0
        ? cells.find((cell) => cell.dataset.header === `${id}-${idToken(name)}`)
        : cells[at];
    return cell ? [{ name, cell }] : [];
  });

  function measure() {
    /** @type {Record<string, number>} */
    const widths = {};
    for (const { name, cell } of pinned) {
      widths[name] = cell.getBoundingClientRect().width;
    }
    const room = root.clientWidth;
    onChange({
      widths,
      room,
      // The table can be a fraction of a pixel wider.
      scrolls: (table?.getBoundingClientRect().width ?? 0) >= room + 1,
    });
  }

  const stops = [
    root,
    ...(table ? [table] : []),
    ...pinned.map(({ cell }) => cell),
  ].map((element) => observeResize(element, measure));
  return () => {
    for (const stop of stops) stop();
  };
}
