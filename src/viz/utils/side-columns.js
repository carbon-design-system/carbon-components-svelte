// @ts-check
import { labelWidth } from "../Chart/label-layout.js";
import { resolveFormat } from "./format-compact.js";
import { observeResize } from "./resize-pool.js";

/**
 * @param {import("./side-columns.d.ts").SideColumn} column
 * @param {unknown} value
 * @param {string} [locale]
 */
export function writeCell({ format }, value, locale) {
  return typeof value === "number"
    ? resolveFormat(format ?? {}, locale)(value)
    : String(value ?? "");
}

/**
 * @param {import("./side-columns.d.ts").SideColumn} column
 * @param {any} fields
 */
export const readCell = ({ key }, fields) => fields?.[key];

/**
 * @param {import("./side-columns.d.ts").GuessOptions} options
 */
export function guessTime({ columns, rows, side, width, end, locale }) {
  /** @param {boolean} isBefore */
  const sum = (isBefore) =>
    columns
      .filter(({ place }) => (place === "start") === isBefore)
      .reduce(
        (all, column) =>
          all +
          16 +
          Math.max(
            labelWidth(column.header),
            ...rows.map((fields) =>
              labelWidth(writeCell(column, readCell(column, fields), locale)),
            ),
          ),
        0,
      );
  const start = side + sum(true);
  return { start, size: Math.max(240, width - start - end - sum(false)) };
}

/**
 * @param {HTMLElement} node
 * @param {(place: { start: number; size: number; row: number }) => void} onMeasure
 */
export function measureCell(node, onMeasure) {
  const measure = () => {
    if (node.offsetWidth === 0) return;
    onMeasure({
      start: node.offsetLeft,
      size: node.offsetWidth,
      row: node.parentElement?.offsetWidth ?? 0,
    });
  };
  measure();
  // Before a cell with no room to give, the row grows.
  const stops = [node, node.parentElement ?? node].map((each) =>
    observeResize(each, measure),
  );
  return {
    destroy() {
      for (const stop of stops) stop();
    },
  };
}
