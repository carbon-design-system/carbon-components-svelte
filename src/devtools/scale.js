// @ts-check
import { spacingTokens, typeTokens } from "../tokens/index.js";

const REM = /^(-?[\d.]+)rem$/;
const FLUID = /^fluid-/;

/** The size of a `rem` in pixels. */
export function rootSize() {
  return (
    Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
  );
}

/** @returns {{ token: string; size: number }[]} */
function spacing() {
  const rem = rootSize();
  return Object.entries(spacingTokens).flatMap(([token, value]) => {
    const match = REM.exec(value);
    return match ? [{ token, size: Number(match[1]) * rem }] : [];
  });
}

/** @param {number} px */
export function formatPx(px) {
  return `${Math.round(px * 100) / 100}px`;
}

/**
 * The step of the spacing scale closest to a length. A length of 0 or 1px,
 * such as a line, isn't on the scale on purpose.
 * @param {number} px
 * @returns {{ token: string; value: string; exact: boolean } | null}
 */
export function nearestSpacing(px) {
  const length = Math.abs(px);
  if (length < 1.5) return null;
  const [best] = spacing().sort(
    (a, b) => Math.abs(a.size - length) - Math.abs(b.size - length),
  );
  return {
    token: best.token,
    value: formatPx(best.size * Math.sign(px)),
    exact: Math.abs(best.size - length) < 0.5,
  };
}

/**
 * @typedef {{ token: string; size: number; line: number; weight: string }} TypeStep
 */

/** @type {{ key: string; steps: TypeStep[] } | null} */
let last = null;

/**
 * The type scale in pixels. The fluid styles depend on the width of the
 * window, so their classes are measured.
 * @returns {TypeStep[]}
 */
export function typeScale() {
  const rem = rootSize();
  const key = [rem, innerWidth, document.styleSheets.length].join("|");
  if (last?.key !== key) last = { key, steps: measureScale(rem) };
  return last.steps;
}

/**
 * @param {number} rem
 * @returns {TypeStep[]}
 */
function measureScale(rem) {
  const box = document.createElement("div");
  box.style.cssText =
    "position:absolute;visibility:hidden;pointer-events:none;font-size:1px";
  /** @type {TypeStep[]} */
  const steps = [];
  for (const [token, style] of Object.entries(typeTokens)) {
    if (FLUID.test(token)) {
      const sample = document.createElement("span");
      sample.className = `bx--type-${token}`;
      box.append(sample);
      continue;
    }
    const size = Number.parseFloat(style["font-size"]) * rem;
    steps.push({
      token,
      size,
      line: Number.parseFloat(style["line-height"]) * size,
      weight: style["font-weight"],
    });
  }
  document.body.append(box);
  for (const sample of box.children) {
    const style = getComputedStyle(sample);
    const size = Number.parseFloat(style.fontSize);
    // The page's css doesn't have the class.
    if (size <= 1) continue;
    steps.push({
      token: sample.className.slice("bx--type-".length),
      size,
      line: Number.parseFloat(style.lineHeight),
      weight: style.fontWeight,
    });
  }
  box.remove();
  return steps;
}

/**
 * The type style closest to a size and a line height.
 * @param {TypeStep[]} scale
 * @param {number} size
 * @param {number} line `NaN` for a normal line height
 * @param {string} weight
 * @returns {TypeStep & { exact: boolean }}
 */
export function nearestType(scale, size, line, weight) {
  const height = Number.isNaN(line) ? size * 1.4 : line;
  const far = (/** @type {TypeStep} */ step) =>
    Math.abs(step.size - size) * 4 +
    Math.abs(step.line - height) +
    Number(step.weight !== weight) / 10;
  const best = scale.reduce((a, b) => (far(b) < far(a) ? b : a));
  return {
    ...best,
    exact: Math.abs(best.size - size) < 0.5 && Math.abs(best.line - line) < 0.5,
  };
}
