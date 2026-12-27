// @ts-check
import { contrastRatio, parseHex, toHex } from "../utils/color-contrast.js";

/** @typedef {import("./carbon-tokens").CarbonToken} CarbonToken */
/** @typedef {import("./create-theme.js").ThemeWords} ThemeWords */
/** @typedef {import("./create-theme.js").ThemeTextSurface} ThemeTextSurface */

/** @type {Record<string, null | import("./create-theme.js").ThemeCorners>} */
const CORNERS = {
  square: null,
  soft: { control: 4, container: 4, overlay: 4, small: 4, mark: 2 },
  round: { control: 8, container: 12, overlay: 10, small: 6, mark: 4 },
  pill: { control: 20, container: 20, overlay: 16, small: 20, mark: 5 },
  cut: {
    control: 8,
    container: 12,
    overlay: 8,
    small: 4,
    mark: 2,
    shape: "bevel",
  },
};

/** @type {Record<string, null | (Omit<import("./create-theme.js").ThemeSize, "sizes"> & { sizes?: number[] })>} */
const SIZES = {
  usual: null,
  compact: { sizes: [24, 28, 32, 40, 56], pad: 12 },
  roomy: { sizes: [32, 40, 48, 56, 72], pad: 20 },
};

/** @type {Record<string, null | import("./create-theme.js").ThemeTable>} */
const TABLES = {
  lines: null,
  open: { edge: "0", line: "transparent" },
};

/** @type {Record<string, null | import("./create-theme.js").ThemeChart>} */
const CHARTS = { flat: null };

/** @type {Record<string, null | import("./create-theme.js").ThemeTags>} */
const TAGS = {
  filled: null,
  outlined: {
    edge: "inset 0 0 0 1px color-mix(in srgb, currentcolor 55%, transparent)",
  },
};

/** @type {CarbonToken[]} */
export const SIZE_TOKENS = [
  "size-xsmall",
  "size-small",
  "size-medium",
  "size-large",
  "size-xlarge",
];

/** The words of the other options, today's first. */
const WORDS = {
  fields: ["filled", "outlined", "underlined"],
  buttons: ["spread", "centered", "icon-first"],
  depth: ["filled", "flat", "lines", "raised"],
  tabs: ["line", "fill"],
  switcher: ["inverse", "brand"],
  choices: ["neutral", "brand"],
  header: ["page", "brand", "dark"],
  motion: ["quick", "soft", "none"],
};

const DURATIONS = {
  "fast-01": "120ms",
  "fast-02": "200ms",
  "moderate-01": "280ms",
  "moderate-02": "420ms",
  "slow-01": "600ms",
  "slow-02": "900ms",
};

const SOFT_EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

/** Text whose letter spacing is for IBM Plex. */
const SPACED_TEXT = [
  "body-01",
  "body-02",
  "body-compact-01",
  "body-compact-02",
  "heading-01",
  "heading-02",
  "heading-compact-01",
  "heading-compact-02",
  "label-01",
  "label-02",
  "helper-text-01",
  "helper-text-02",
  "legal-01",
  "legal-02",
];

const GENERIC_FONT =
  /^(?:serif|sans-serif|monospace|system-ui|inherit|ui-[a-z-]+)$/;

const FONT_LIST = /[,"']/;

/** A space outside parentheses, as in `1px solid red`. */
const HAS_PARTS = /\s(?![^(]*\))/;

const RADII = /([\d.]+)(px|rem|em)?/g;

const HEX = /#(?:[\da-f]{6}|[\da-f]{3})(?![\da-f])/gi;

/**
 * The colors of a fill, such as the stops of a gradient.
 * @param {string} fill
 * @returns {string[]}
 */
export function fillColors(fill) {
  return fill.match(HEX) ?? [];
}

/**
 * @param {string} name
 * @param {unknown} value
 * @param {string[]} words
 */
function wrongWord(name, value, words) {
  return new TypeError(
    `createTheme: ${name} must be one of ${words.join(", ")}, got ${JSON.stringify(value)}.`,
  );
}

/**
 * @template T
 * @param {string} name
 * @param {Record<string, T>} set
 * @param {string | T | undefined} value
 * @returns {T | null}
 */
function pick(name, set, value) {
  if (value === undefined) return null;
  if (typeof value !== "string") return value;
  if (!Object.hasOwn(set, value))
    throw wrongWord(name, value, Object.keys(set));
  return set[value];
}

/**
 * The word of an option, or `undefined` for the one that changes nothing.
 * @param {keyof typeof WORDS} name
 * @param {string | undefined} value
 */
function word(name, value) {
  if (value === undefined) return undefined;
  const index = WORDS[name].indexOf(value);
  if (index === -1) throw wrongWord(name, value, WORDS[name]);
  return index === 0 ? undefined : value;
}

/** @param {number} value */
const rem = (value) => `${value / 16}rem`;

/** @param {number | string} value */
const length = (value) => (typeof value === "number" ? `${value}px` : value);

/**
 * The largest radius of a corner in pixels, for a number or a `border-radius`.
 * @param {number | string | undefined} value
 */
function largestRadius(value = 0) {
  if (typeof value === "number") return value;
  let largest = 0;
  for (const [, number, unit] of value.matchAll(RADII)) {
    largest = Math.max(largest, unit?.endsWith("em") ? +number * 16 : +number);
  }
  return largest;
}

/**
 * A color alone is a line of 1px. No line keeps its width a length.
 * @param {string} edge
 */
function border(edge) {
  if (edge === "0" || edge === "none") return "0px solid";
  return HAS_PARTS.test(edge) ? edge : `1px solid ${edge}`;
}

/**
 * One font name gets its quotes and a fallback. A list stays as it is.
 * @param {string} name
 * @param {string} fallback
 */
function fontFamily(name, fallback) {
  if (FONT_LIST.test(name) || GENERIC_FONT.test(name)) return name;
  return `"${name}", ${fallback}`;
}

/**
 * `over` on `under`, with `share` of 0 to 1.
 * @param {string} over
 * @param {string} under
 * @param {number} share
 */
function mix(over, under, share) {
  const top = parseHex(over);
  const bottom = parseHex(under);
  if (!(top && bottom)) {
    return `color-mix(in srgb, ${over} ${share * 100}%, ${under})`;
  }
  /** @param {0 | 1 | 2} at */
  const channel = (at) => top[at] * share + bottom[at] * (1 - share);
  return toHex([channel(0), channel(1), channel(2)]);
}

/**
 * The tokens the words of a theme stand for. `value` reads a color of the
 * theme as it is without them.
 * @param {ThemeWords} options
 * @param {{ isDark: boolean; darkText: string; value: (token: CarbonToken) => string; isSet: (token: string) => boolean }} context
 * @returns {Record<string, string>}
 */
export function wordTokens(options, { isDark, darkText, value, isSet }) {
  /** @type {Record<string, string>} */
  const tokens = {};
  const { font, surfaces, gap } = options;
  const corners = pick("corners", CORNERS, options.corners);
  const size = pick("size", SIZES, options.size);
  const table = pick("table", TABLES, options.table);
  const chart = pick("chart", CHARTS, options.chart);
  const tags = pick("tags", TAGS, options.tags);
  const buttons = word("buttons", options.buttons);
  const depth = word("depth", options.depth);
  const motion = word("motion", options.motion);
  const header = word("header", options.header);
  let fields = word("fields", options.fields);

  // Up to 4px, parts that touch can stay as they are.
  const isRound = largestRadius(corners?.control) > 4;
  const isRoundButton = isRound || largestRadius(corners?.button) > 4;
  // A line below a field can't follow the corner.
  if (isRound && fields === undefined) fields = "outlined";

  /**
   * The first layer and the ones that look like it get the page's color.
   * @param {"layer" | "field"} name
   * @param {string} color
   */
  function fill(name, color) {
    if (isSet(name) || isSet(`${name}-01`)) return;
    const first = value(name);
    for (const token of /** @type {CarbonToken[]} */ ([
      name,
      `${name}-01`,
      `${name}-02`,
      `${name}-03`,
    ])) {
      if (value(token) === first) tokens[token] = color;
    }
  }

  const background = value("background");
  const isWhitePage = !isDark && value("layer") !== "#ffffff";
  const isPlain = depth === "lines" || (depth === "raised" && isWhitePage);

  if (corners) {
    for (const [part, radius] of Object.entries(corners)) {
      if (part === "shape") {
        tokens["--ccs-corner-shape"] = String(radius);
      } else if (part === "control" && HAS_PARTS.test(length(radius))) {
        // Buttons compute with their radius, which has to be one length.
        tokens["--ccs-field-radius"] = length(radius);
        tokens["--ccs-radius-control"] = `${largestRadius(radius)}px`;
      } else if (part === "button") {
        const name = HAS_PARTS.test(length(radius)) ? "corners" : "radius";
        tokens[`--ccs-button-${name}`] = length(radius);
      } else {
        tokens[`--ccs-radius-${part}`] = length(radius);
      }
    }
  }
  if (isRound) {
    tokens["--ccs-overlay-gap"] = "0.25rem";
    tokens["--ccs-focus-offset"] = "1px";
  }
  if (isRoundButton) {
    tokens["--ccs-toolbar-inset"] = "0.25rem";
    tokens["--ccs-button-set-gap"] = "0.5rem";
  }
  const pad = size?.pad ?? 16;
  if (isRoundButton || buttons) {
    tokens["--ccs-footer-inset"] = rem(pad);
    tokens["--ccs-footer-gap"] = "0.5rem";
    tokens["--ccs-footer-ghost"] = "0 0 auto";
    tokens["--ccs-footer-height"] = "var(--cds-size-medium)";
  }

  if (size) {
    for (const [index, height] of (size.sizes ?? []).entries()) {
      tokens[SIZE_TOKENS[index]] = rem(height);
    }
    if (size.pad !== undefined) {
      tokens["spacing-05"] = rem(pad);
      tokens["--ccs-field-pad"] = rem(pad);
      // Inside the border of a button.
      tokens["--ccs-button-start"] = rem(pad - 1);
    }
    if (size.header) tokens["--ccs-header-height"] = rem(size.header);
    if (size.mark) tokens["--ccs-mark-size"] = rem(size.mark);
  }

  if (table?.edge) tokens["--ccs-table-edge"] = border(table.edge);
  if (table?.line) tokens["--ccs-table-line"] = table.line;
  if (table?.pad !== undefined) tokens["--ccs-table-pad"] = rem(table.pad);

  if (chart?.radius !== undefined) {
    tokens["--ccs-chart-bar-radius"] = length(chart.radius);
  }
  if (chart?.edge) tokens["--ccs-chart-bar-edge"] = border(chart.edge);
  if (chart?.shadow) tokens["--ccs-chart-bar-shadow"] = chart.shadow;
  if (chart?.sheen) tokens["--ccs-chart-bar-sheen"] = chart.sheen;

  if (depth === "flat") {
    tokens["--ccs-shadow-overlay"] = "0 0 0 1px var(--cds-border-strong)";
  } else if (depth) {
    const line = "0 0 0 1px var(--cds-border-subtle)";
    const isRaised = depth === "raised";
    if (isPlain) fill("layer", background);
    tokens["--ccs-panel-edge"] = "1px solid var(--cds-border-subtle)";
    if (isRaised) {
      tokens["--ccs-panel-shadow"] =
        "0 1px 2px rgb(0 0 0 / 0.08), 0 4px 12px rgb(0 0 0 / 0.06)";
    }
    tokens["--ccs-shadow-overlay"] = isRaised
      ? `${line}, 0 2px 4px rgb(0 0 0 / 0.1), 0 16px 40px rgb(0 0 0 / 0.2)`
      : `${line}, 0 4px 12px rgb(0 0 0 / 0.15)`;
    tokens["--ccs-overlay-fill"] = isDark
      ? value("layer-02")
      : isPlain
        ? background
        : value("layer");
    tokens["--ccs-table-head"] = "var(--cds-layer)";
    tokens["--ccs-table-sorted"] = "var(--cds-layer-hover)";
  }

  if (fields) {
    tokens["--ccs-field-edge-disabled"] = "var(--cds-border-disabled)";
    if (fields === "underlined") {
      tokens["--ccs-field-pad"] = "0.5rem";
      fill("field", "transparent");
    } else {
      tokens["--ccs-field-edge"] = "1px";
      if (isWhitePage || isPlain) fill("field", background);
    }
  }

  if (buttons) {
    const side = rem(pad - 1);
    tokens["--ccs-button-align"] = "center";
    tokens["--ccs-button-text"] = "center";
    tokens["--ccs-button-start"] = side;
    tokens["--ccs-button-end"] = side;
    tokens["--ccs-button-gap"] = "0.5rem";
    tokens["--ccs-button-icon-position"] = "static";
    tokens["--ccs-button-block-align"] = "center";
    tokens["--ccs-button-block"] = "0.5rem";
    if (buttons === "icon-first") tokens["--ccs-button-icon-order"] = "-1";
  }

  if (word("tabs", options.tabs)) {
    tokens["--ccs-tab-rail"] = "0px";
    tokens["--ccs-tab-line"] = "0px";
    tokens["--ccs-tab-fill"] = "var(--cds-layer-selected)";
    tokens["--ccs-tab-radius"] = length(corners?.control ?? "0px");
    tokens["--ccs-switcher-line"] = "var(--cds-border-subtle)";
    tokens["--ccs-switcher-selected"] = "var(--cds-layer-selected)";
    tokens["--ccs-switcher-text"] = "var(--cds-text-primary)";
  }

  const mark = value("interactive");
  const onMark =
    (contrastRatio("#ffffff", mark) ?? 21) < 4.25 ? darkText : "#ffffff";
  const { switcher } = options;
  if (typeof switcher === "object") {
    for (const [part, color] of Object.entries(switcher)) {
      if (color) tokens[`--ccs-switcher-${part}`] = color;
    }
  } else if (word("switcher", switcher)) {
    tokens["--ccs-switcher-selected"] = mark;
    tokens["--ccs-switcher-text"] = onMark;
    tokens["--ccs-switcher-line"] = "var(--cds-border-strong)";
  }
  if (word("choices", options.choices)) {
    tokens["--ccs-choice-color"] = mark;
    tokens["--ccs-choice-mark"] = onMark;
  }

  for (const [part, given] of Object.entries(tags ?? {})) {
    if (typeof given === "string") tokens["--ccs-tag-edge"] = given;
    else {
      if (given?.fill) tokens[`tag-background-${part}`] = given.fill;
      if (given?.text) tokens[`tag-color-${part}`] = given.text;
    }
  }

  if (header === "brand" || (header === "dark" && !isDark)) {
    const bar = header === "brand" ? value("button-primary") : darkText;
    const isLight = (contrastRatio("#ffffff", bar) ?? 21) < 4.25;
    const ink = isLight ? darkText : "#ffffff";
    tokens["--ccs-bar-fill"] = bar;
    tokens["--ccs-header-line"] = mix(ink, bar, 0.28);
    tokens["--ccs-header-text"] = ink;
    let quiet = 0.82;
    while (quiet < 1 && (contrastRatio(mix(ink, bar, quiet), bar) ?? 21) < 4.5)
      quiet += 0.02;
    tokens["--ccs-header-text-quiet"] = mix(ink, bar, Math.min(quiet, 1));
    tokens["--ccs-header-mark"] = ink;
    tokens["--ccs-header-hover"] = mix(ink, bar, 0.14);
    tokens["--ccs-header-focus"] = ink;
  }

  if (motion) {
    for (const [name, duration] of Object.entries(DURATIONS)) {
      tokens[`--ccs-duration-${name}`] = motion === "none" ? "0ms" : duration;
    }
    if (motion === "soft") {
      tokens["--ccs-ease-standard"] = SOFT_EASE;
      tokens["--ccs-ease-enter"] = SOFT_EASE;
    }
  }

  if (font?.sans) {
    tokens["--ccs-font-sans"] = fontFamily(font.sans, "sans-serif");
    tokens["--ccs-font-date"] = tokens["--ccs-font-sans"];
    for (const text of SPACED_TEXT) tokens[`${text}-letter-spacing`] = "0";
  }
  if (font?.heading) {
    tokens["--ccs-font-heading"] = fontFamily(font.heading, "sans-serif");
  }
  if (font?.mono) {
    tokens["--ccs-font-mono"] = fontFamily(font.mono, "monospace");
  }
  if (font?.weight) tokens["--ccs-button-weight"] = String(font.weight);

  // Round panels that touch leave notches between them.
  const isRoundPanel = largestRadius(corners?.container) > 4;
  if (gap !== undefined) tokens["--ccs-panel-gap"] = length(gap);
  else if (isRoundPanel) tokens["--ccs-panel-gap"] = "0.5rem";
  for (const [name, given] of Object.entries(surfaces ?? {})) {
    if (given === undefined) continue;
    /** @type {ThemeTextSurface} */
    const surface = typeof given === "string" ? { fill: given } : given;
    if (surface.fill) tokens[`--ccs-${name}-fill`] = surface.fill;
    if (surface.shadow) tokens[`--ccs-${name}-shadow`] = surface.shadow;
    if (surface.edge) tokens[`--ccs-${name}-edge`] = border(surface.edge);
    if (surface.text) {
      tokens[name === "selected" ? "--ccs-selected-text" : `${name}-text`] =
        surface.text;
    }
  }
  for (const name of ["panel", "selected"]) {
    const last = fillColors(tokens[`--ccs-${name}-fill`] ?? "").at(-1);
    if (last && !isSet(`--ccs-${name}-color`)) {
      tokens[`--ccs-${name}-color`] = last;
    }
  }
  return tokens;
}
