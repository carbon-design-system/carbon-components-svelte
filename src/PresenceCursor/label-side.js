// @ts-check

/** From the point to the label, as in the styles. */
const AFTER = 12;
const BEFORE = 2;
const BELOW = 13;
const ABOVE = 4;

/** @param {import("./label-side.d.ts").LabelSideInput} input */
export function labelSide({ x, y, label, area }) {
  const end = area.width - x - AFTER - label.width;
  const start = x - BEFORE - label.width;
  const bottom = area.height - y - BELOW - label.height;
  const top = y - ABOVE - label.height;
  return { before: end < 0 && start > end, above: bottom < 0 && top > bottom };
}
