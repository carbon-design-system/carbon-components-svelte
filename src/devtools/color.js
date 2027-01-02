// @ts-check
import { colorTokens, componentTokens } from "../tokens/index.js";

/**
 * @typedef {[number, number, number, number]} Rgba
 * @typedef {"color" | "background-color" | "border-top-color" | "border-right-color" | "border-bottom-color" | "border-left-color"} ColorProperty
 * @typedef {{ element: Element; pseudo: string | null; property: ColorProperty }} ColorUse
 * @typedef {{ follows: boolean; token: string | null }} Traced
 * @typedef {{ color: Rgba; own: Rgba | null; element: Element; pseudo: string | null; image: boolean }} Background
 */

const TOKENS = [...Object.keys(colorTokens), ...Object.keys(componentTokens)];

const RGB = /^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/;
const SRGB =
  /^color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)$/;
const HEX = /^#[\da-f]{6}$/;
const MARK = /^rgb\(1, (\d+), (\d+)\)$/;

/** @type {CanvasRenderingContext2D | null | undefined} */
let canvas;

/**
 * @param {string} text any css color
 * @returns {Rgba | null}
 */
export function parseColor(text) {
  const rgb = RGB.exec(text);
  if (rgb) {
    return [
      Number(rgb[1]),
      Number(rgb[2]),
      Number(rgb[3]),
      Number(rgb[4] ?? 1),
    ];
  }
  const srgb = SRGB.exec(text);
  if (srgb) {
    const [r, g, b] = srgb.slice(1, 4).map((part) => Number(part) * 255);
    return [r, g, b, Number(srgb[4] ?? 1)];
  }
  if (HEX.test(text)) {
    const n = Number.parseInt(text.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  if (!text || !CSS.supports("color", text) || text.includes("var(")) {
    return null;
  }
  canvas ??= Object.assign(document.createElement("canvas"), {
    width: 1,
    height: 1,
  }).getContext("2d", { willReadFrequently: true });
  if (!canvas) return null;
  canvas.clearRect(0, 0, 1, 1);
  canvas.fillStyle = text;
  canvas.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a / 255];
}

/** @param {Rgba} color */
export function formatColor([r, g, b, a]) {
  const channels = [r, g, b].map(Math.round);
  if (a < 1)
    return `rgba(${channels.join(", ")}, ${Math.round(a * 100) / 100})`;
  return `#${channels.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

/**
 * @param {Rgba} a
 * @param {Rgba} b
 */
export function sameColor(a, b) {
  return a.every((c, i) => Math.abs(c - b[i]) <= (i === 3 ? 0.01 : 1));
}

/**
 * @param {Rgba} top
 * @param {Rgba} bottom an opaque color
 * @returns {Rgba}
 */
function over([r, g, b, a], bottom) {
  const [red, green, blue] = [r, g, b].map(
    (c, i) => c * a + bottom[i] * (1 - a),
  );
  return [red, green, blue, 1];
}

/** @param {Rgba} color */
function luminance(color) {
  const [r, g, b] = color.slice(0, 3).map((c) => {
    const channel = c / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * @param {Rgba} text
 * @param {Rgba} background an opaque color
 */
export function contrast(text, background) {
  const a = luminance(over(text, background));
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Adds a stylesheet that isn't an element, so an observer doesn't see it. */
function adoptSheet() {
  const everything = "*,*::before,*::after";
  const text = (/** @type {string} */ more) =>
    `${everything}{transition:none!important;forced-color-adjust:none!important;${more}}`;
  // Safari has had constructed stylesheets since 16.4.
  if (
    "adoptedStyleSheets" in document &&
    "replaceSync" in CSSStyleSheet.prototype
  ) {
    const sheet = new CSSStyleSheet();
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    return {
      set: (/** @type {string} */ more) => sheet.replaceSync(text(more)),
      remove() {
        document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
          (each) => each !== sheet,
        );
      },
    };
  }
  const style = document.createElement("style");
  document.head.append(style);
  return {
    set(/** @type {string} */ more) {
      style.textContent = text(more);
    },
    remove: () => style.remove(),
  };
}

/** Whether a color read now can be another one than the css gives. */
function isUnsettled() {
  return (
    matchMedia("(forced-colors: active)").matches ||
    document.getAnimations().length > 0
  );
}

/** @param {ColorUse} use */
function read({ element, pseudo, property }) {
  return getComputedStyle(element, pseudo).getPropertyValue(property);
}

/**
 * Ask the browser which token each color follows. For a moment every token
 * gets a color of its own, and a color that stays the same is not a token.
 * @param {ColorUse[]} uses
 * @returns {Traced[]}
 */
export function traceColors(uses) {
  const sheet = adoptSheet();
  try {
    // It costs a style pass of the whole page.
    if (isUnsettled()) sheet.set("");
    const before = uses.map(read);
    sheet.set(
      TOKENS.map(
        (name, i) => `--cds-${name}:rgb(1 ${i >> 8} ${i & 255})!important`,
      ).join(";"),
    );
    const marked = uses.map(read);
    return marked.map((color, i) => {
      const mark = MARK.exec(color);
      const token = mark && TOKENS[Number(mark[1]) * 256 + Number(mark[2])];
      return color === before[i]
        ? { follows: false, token: null }
        : { follows: true, token: token ?? null };
    });
  } finally {
    // The real colors have to be back before transitions are, or each of them
    // would start one.
    sheet.set("");
    void document.documentElement.offsetWidth;
    sheet.remove();
  }
}

const ROLES = {
  text: [/^text-/, /^link-/, /^(?:support|icon)-/],
  background: [
    /^(?:background|layer|field)(?:-|$)/,
    /^(?:highlight|overlay|skeleton|support|interactive|toggle)/,
  ],
  border: [
    /^border-(?:subtle|strong|inverse)/,
    /^border-/,
    /^(?:support|interactive|focus)/,
  ],
};
const STATE = /-(?:hover|active|selected|disabled|visited|placeholder)/;
const LEVEL = /-0\d$/;

/**
 * The token for a role that has this color, or the one closest to it.
 * @param {Element} element
 * @param {Rgba} color
 * @param {keyof typeof ROLES} role
 * @param {(value: Rgba) => boolean} [accept] asks for more, of the tokens made for the role
 * @returns {{ token: string; value: string; exact: boolean; rivals: number } | null} `rivals` counts the other names that fit as well
 */
export function nearestColor(element, color, role, accept) {
  const style = getComputedStyle(element);
  /** @type {{ token: string; value: Rgba; distance: number; rank: number } | null} */
  let best = null;
  /** @type {Set<string>} */
  const equal = new Set();
  for (const token of Object.keys(colorTokens)) {
    const fit = ROLES[role].findIndex((names) => names.test(token));
    if (fit === -1) continue;
    const value = parseColor(
      style.getPropertyValue(`--cds-${token}`).trim().toLowerCase(),
    );
    if (!value || (accept && (fit > 0 || !accept(value)))) continue;
    const distance = sameColor(color, value)
      ? 0
      : Math.hypot(
          color[0] - value[0],
          color[1] - value[1],
          color[2] - value[2],
          (color[3] - value[3]) * 255,
        );
    if (distance > 0 && STATE.test(token)) continue;
    const rank =
      Number(STATE.test(token)) * 4 + fit * 2 + Number(LEVEL.test(token));
    if (
      !best ||
      distance < best.distance ||
      (distance === best.distance && rank < best.rank)
    ) {
      if (!best || distance < best.distance) equal.clear();
      best = { token, value, distance, rank };
    }
    // `layer` and `layer-01` are one choice, and the color of a state is none.
    if (distance === best.distance && !STATE.test(token)) {
      equal.add(`${fit} ${token.replace(LEVEL, "")}`);
    }
  }
  const fits = [...equal].map((name) => name.split(" ")[0]).sort();
  return (
    best && {
      token: best.token,
      value: formatColor(best.value),
      exact: best.distance === 0,
      rivals: fits.filter((fit) => fit === fits[0]).length - 1,
    }
  );
}

/**
 * Whether a fill isn't scaled down. One that isn't shown yet often waits at
 * a scale of 0.
 * @param {string} transform
 */
function isFullSize(transform) {
  const { a, d } = new DOMMatrixReadOnly(transform);
  return a === 1 && d === 1;
}

/**
 * A `::before` or `::after` that covers the element, such as the fill of a
 * selected `ContentSwitcher` button.
 * @param {Element} element
 * @returns {{ color: Rgba; pseudo: string } | null}
 */
function pseudoFill(element) {
  for (const pseudo of ["::after", "::before"]) {
    const style = getComputedStyle(element, pseudo);
    if (
      style.content === "none" ||
      style.content === "normal" ||
      style.display === "none" ||
      style.visibility !== "visible" ||
      style.clipPath !== "none" ||
      Number(style.opacity) < 1 ||
      !isFullSize(style.transform)
    ) {
      continue;
    }
    const color = parseColor(style.backgroundColor);
    if (
      color?.[3] &&
      Number.parseFloat(style.width) >= element.clientWidth - 1 &&
      Number.parseFloat(style.height) >= element.clientHeight - 1
    ) {
      return { color, pseudo };
    }
  }
  return null;
}

/**
 * What is behind an element's text: its own background, over the ones of
 * the elements around it. With `image`, a picture or a gradient is part of
 * it, and the color isn't known.
 * @param {Element} element
 * @param {Map<Element, Background>} [cache]
 * @returns {Background}
 */
export function backgroundOf(element, cache = new Map()) {
  const hit = cache.get(element);
  if (hit) return hit;
  const style = getComputedStyle(element);
  const fill = pseudoFill(element);
  const box = parseColor(style.backgroundColor);
  const own = fill?.color ?? (box?.[3] ? box : null);
  const image = style.backgroundImage !== "none";
  /** @type {Background} */
  let result;
  if (own?.[3] === 1) {
    result = {
      color: own,
      own,
      element,
      pseudo: fill?.pseudo ?? null,
      image: image && !fill,
    };
  } else {
    const below = element.parentElement
      ? backgroundOf(element.parentElement, cache)
      : /** @type {Background} */ ({
          color: [255, 255, 255, 1],
          own: null,
          element,
          pseudo: null,
          image: false,
        });
    result = {
      color: own ? over(own, below.color) : below.color,
      own: own ?? below.own,
      element: own ? element : below.element,
      pseudo: own ? (fill?.pseudo ?? null) : below.pseudo,
      image: image || below.image,
    };
  }
  cache.set(element, result);
  return result;
}
