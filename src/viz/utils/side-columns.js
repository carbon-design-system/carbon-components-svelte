// @ts-check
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
