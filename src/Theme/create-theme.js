// @ts-check
import { colorTokens, componentTokens } from "../tokens/index.js";
import {
  contrastRatio,
  parseHex,
  relativeLuminance,
  toHex,
} from "../utils/color-contrast.js";
import { carbonPalette } from "./carbon-palette.js";
import { customProperty, withContextualTokens } from "./contextual-tokens.js";
import { fillColors, SIZE_TOKENS, wordTokens } from "./theme-words.js";

/**
 * @typedef {"white" | "g10" | "g80" | "g90" | "g100"} CarbonTheme
 * @typedef {import("./carbon-tokens").CarbonToken} CarbonToken
 * @typedef {import("./create-theme.js").ThemeToken} ThemeToken
 * @typedef {import("./create-theme.js").ThemeTokens} ThemeTokens
 * @typedef {import("./create-theme.js").ThemeWarning} ThemeWarning
 * @typedef {number | "hover" | "hover-lighter"} Step
 */

const THEMES = ["white", "g10", "g80", "g90", "g100"];

// Median luminance of each Carbon palette grade across the 12 families in
// @carbon/colors, from grade 0 (white) to 100. One grade has the same
// luminance in every family to within about 2%, which is why Carbon's
// contrast pairs hold for any hue. The last entry extends the 90 to 100 step
// to grade 110 for colors darker than the palette.
const GRADE_LUMINANCE = [
  1, 0.9034, 0.7474, 0.5661, 0.3933, 0.264, 0.1597, 0.0847, 0.0412, 0.0192,
  0.0078, 0.0032,
];

// Median ratio of a hover color's luminance to its grade's, for grades 10
// to 100 in @carbon/colors. Up to 60 the hover is darker; from 70 it is
// lighter.
const HOVER_RATIO = [
  0.8958, 0.8531, 0.8123, 0.795, 0.7351, 0.7016, 1.4878, 1.5928, 1.6639, 2.8473,
];

// Brand tokens as grade steps from the brand color, the way Carbon pairs them
// with blue 60: 10 turns blue 60 into blue 70, -20 into blue 40, and "hover"
// into blue 60 hover. From @carbon/themes for white, g10, g90 and g100, and
// from the v10 Gray 80 theme for g80. Carbon keeps `focus` white on dark
// themes, `link-visited` purple, and `support-info` blue, so none follow the
// brand.
/** @type {Record<string, Step>} */
const SHARED = {
  "button-primary": 0,
  "button-primary-hover": "hover",
  "button-primary-active": 20,
  "background-brand": 0,
};

/** @type {Record<string, Step>} */
const LIGHT = {
  ...SHARED,
  "button-tertiary": 0,
  "button-tertiary-hover": "hover",
  "button-tertiary-active": 20,
  interactive: 0,
  "border-interactive": 0,
  focus: 0,
  "icon-interactive": 0,
  "link-primary": 0,
  "link-primary-hover": 10,
  "link-secondary": 10,
  "link-inverse": -20,
  "link-inverse-hover": -30,
  highlight: -40,
};

/** @type {Record<string, Step>} */
const DARK = {
  ...SHARED,
  interactive: -10,
  "border-interactive": -10,
  "focus-inverse": 0,
  "link-primary": -20,
  "link-primary-hover": -30,
  "link-secondary": -30,
  "link-inverse": 0,
  "link-inverse-hover": 10,
};

/** @type {Record<CarbonTheme, Record<string, Step>>} */
const STEPS = {
  white: LIGHT,
  g10: LIGHT,
  g80: {
    ...DARK,
    interactive: -20,
    "border-interactive": -20,
    "link-primary": -30,
    "link-primary-hover": -40,
    highlight: 20,
  },
  g90: { ...DARK, highlight: 20 },
  g100: { ...DARK, highlight: 30 },
};

// viz.css declares these aliases on `:root` and the theme classes, where they
// resolve, so a rule for any other element has to declare them again.
/** @type {Partial<Record<CarbonToken, string>>} */
const VIZ_ALIASES = {
  "border-interactive": "viz-interactive",
  "icon-secondary": "viz-neutral",
  "border-strong": "viz-muted",
  "support-success": "viz-success",
  "support-error": "viz-error",
  "support-warning": "viz-warning",
  "support-info": "viz-info",
};

// Tokens drawn on the page in the brand's color, which `mark` replaces.
/** @type {CarbonToken[]} */
const MARK_TOKENS = [
  "link-primary",
  "link-primary-hover",
  "link-secondary",
  "interactive",
  "border-interactive",
  "icon-interactive",
  "button-tertiary",
  "focus",
];

/** @type {[foreground: CarbonToken, minimum: number][]} */
const ON_PAGE = [
  ["link-primary", 4.5],
  ["text-secondary", 4.5],
  ["text-helper", 4.5],
  ["text-placeholder", 4.5],
  ["text-error", 4.5],
  ["border-strong", 3],
  ["interactive", 3],
  ["focus", 3],
];

/** @type {CarbonToken[]} */
const PAGE = ["background", "layer", "field"];

/** @type {ThemeToken[]} */
const ON_SURFACES = [
  "--ccs-page-fill",
  "--ccs-panel-fill",
  "--ccs-selected-fill",
];

/** The smallest target of WCAG 2.5.8, in pixels. */
const MIN_TARGET = 24;

/** @type {CarbonToken[]} */
const BRAND_FILLS = ["button-primary", "button-primary-hover"];

const DARK_TEXT = "#161616";

/** @type {[token: CarbonToken, step: Step][]} */
const LIGHTER_STEPS = [
  ["button-primary-hover", "hover-lighter"],
  ["button-primary-active", -20],
];

/** @type {Map<string, { family: string; index: number }> | undefined} */
let paletteIndex;

/** @param {string} hex */
function findInPalette(hex) {
  if (!paletteIndex) {
    paletteIndex = new Map();
    for (const [family, { grades }] of Object.entries(carbonPalette)) {
      for (const [index, grade] of grades.entries()) {
        paletteIndex.set(grade, { family, index });
      }
    }
  }
  return paletteIndex.get(hex);
}

/**
 * @param {[number, number, number]} rgb
 * @returns {[number, number, number]}
 */
function toHsl([r, g, b]) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h =
    max === r
      ? (g - b) / d + (g < b ? 6 : 0)
      : max === g
        ? (b - r) / d + 2
        : (r - g) / d + 4;
  return [h / 6, s, l];
}

/**
 * @param {number} h
 * @param {number} s
 * @param {number} l
 * @returns {[number, number, number]}
 */
function fromHsl(h, s, l) {
  if (s === 0) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  /** @param {number} t */
  function channel(t) {
    const x = (t + 1) % 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  }
  return [channel(h + 1 / 3), channel(h), channel(h - 1 / 3)];
}

/**
 * Continuous Carbon grade of a luminance, from 0 (white) to 110.
 * @param {number} luminance
 */
function gradeOf(luminance) {
  const last = GRADE_LUMINANCE.length - 1;
  if (luminance >= 1) return 0;
  if (luminance <= GRADE_LUMINANCE[last]) return last * 10;
  let i = 0;
  while (GRADE_LUMINANCE[i + 1] > luminance) i++;
  const from = GRADE_LUMINANCE[i];
  const to = GRADE_LUMINANCE[i + 1];
  return (i + Math.log(from / luminance) / Math.log(from / to)) * 10;
}

/** @param {number} grade */
function luminanceAt(grade) {
  const last = GRADE_LUMINANCE.length - 1;
  const x = Math.min(Math.max(grade / 10, 0), last);
  const i = Math.min(Math.floor(x), last - 1);
  return (
    GRADE_LUMINANCE[i] *
    (GRADE_LUMINANCE[i + 1] / GRADE_LUMINANCE[i]) ** (x - i)
  );
}

/** @param {number} grade */
function hoverRatio(grade) {
  // Stay on one side of 65 so a grade between 60 and 70 doesn't blend a
  // darker hover with a lighter one.
  const [min, max] = grade < 65 ? [0, 5] : [6, 9];
  const x = Math.min(Math.max(grade / 10 - 1, min), max);
  const i = Math.min(Math.floor(x), max - 1);
  return HOVER_RATIO[i] * (HOVER_RATIO[i + 1] / HOVER_RATIO[i]) ** (x - i);
}

/**
 * The color with this hue and saturation whose luminance is `target`.
 * @param {[number, number, number]} hsl
 * @param {number} target
 */
function withLuminance([h, s], target) {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (relativeLuminance(fromHsl(h, s, mid)) < target) lo = mid;
    else hi = mid;
  }
  return toHex(fromHsl(h, s, (lo + hi) / 2));
}

/**
 * Colors at grade steps from `hex`. A Carbon palette color steps through its
 * own family. Any other color keeps its hue and saturation and takes the
 * luminance of the target grade, so it keeps Carbon's contrast.
 * @param {string} hex
 * @returns {(step: Step) => string}
 */
function createRamp(hex) {
  const rgb = /** @type {[number, number, number]} */ (parseHex(hex));
  const hsl = toHsl(rgb);
  const luminance = relativeLuminance(rgb);
  const grade = gradeOf(luminance);
  const match = findInPalette(hex);

  return (step) => {
    if (step === 0) return hex;
    if (step === "hover-lighter") {
      // As far from the brand as Carbon's hover, on the other side of it.
      return withLuminance(hsl, Math.min(1, luminance / hoverRatio(grade)));
    }
    if (match) {
      const { grades, hover } = carbonPalette[match.family];
      if (step === "hover") return hover[match.index];
      const index = match.index + step / 10;
      if (index >= 0 && index < grades.length) return grades[index];
    }
    if (step === "hover") {
      // Pure black has no luminance to scale, so start from grade 110.
      const base = Math.max(luminance, luminanceAt(grade));
      return withLuminance(hsl, Math.min(1, base * hoverRatio(grade)));
    }
    return withLuminance(hsl, luminanceAt(grade + step));
  };
}

/**
 * The value of a token in the base theme.
 * @param {CarbonTheme} theme
 * @param {CarbonToken} token
 * @returns {string}
 */
function baseValue(theme, token) {
  /** @type {Record<string, Record<CarbonTheme, string>>} */
  const values = token in colorTokens ? colorTokens : componentTokens;
  return values[token][theme];
}

const RGBA = /^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/;

/**
 * The base theme's grays in the hue and saturation of `neutral`, each as
 * light as it was, so the theme keeps its contrast. White and black stay.
 * @param {CarbonTheme} theme
 * @param {[number, number, number]} neutral
 */
function tintGrays(theme, neutral) {
  const hsl = toHsl(neutral);
  /** @type {Map<string, string>} */
  const tints = new Map();
  /** @param {string} color */
  function luminance(color) {
    return relativeLuminance(
      /** @type {[number, number, number]} */ (parseHex(color)),
    );
  }
  /** @param {string} gray */
  function tint(gray) {
    const known = tints.get(gray);
    if (known) return known;
    const rgb = parseHex(gray);
    if (!rgb || rgb[0] !== rgb[1] || rgb[1] !== rgb[2]) return gray;
    if (rgb[0] === 0 || rgb[0] === 1) return gray;
    const tinted = withLuminance(hsl, luminance(gray));
    tints.set(gray, tinted);
    return tinted;
  }

  // Rounding to 8 bits can cost the last hundredth of a ratio that the gray
  // only just has, such as 3.01:1 for `border-strong`.
  for (const [foreground, minimum] of ON_PAGE) {
    const gray = baseValue(theme, foreground);
    if (tint(gray) === gray) continue;
    for (const background of PAGE) {
      const behind = tint(baseValue(theme, background));
      const step = luminance(tint(gray)) > luminance(behind) ? 1.005 : 0.995;
      let target = luminance(gray);
      while ((contrastRatio(tint(gray), behind) ?? minimum) < minimum) {
        target *= step;
        tints.set(gray, withLuminance(hsl, target));
      }
    }
  }

  /** @type {Record<string, string>} */
  const tokens = {};
  for (const group of [colorTokens, componentTokens]) {
    for (const [token, values] of Object.entries(group)) {
      const value = values[theme];
      const [, r, g, b, alpha] = value.match(RGBA) ?? [];
      const solid = alpha ? toHex([+r / 255, +g / 255, +b / 255]) : value;
      const tinted = tint(solid);
      if (alpha && tinted !== solid) {
        const [red, green, blue] = /** @type {[number, number, number]} */ (
          parseHex(tinted)
        ).map((channel) => Math.round(channel * 255));
        tokens[token] = `rgba(${red}, ${green}, ${blue}, ${alpha})`;
      } else if (tinted !== solid || value.startsWith("var(")) {
        // An alias such as `notification-background-info` resolves where
        // all.css declares it, so it's set again beside its source.
        tokens[token] = tinted;
      }
    }
  }
  return tokens;
}

const LENGTH = /^([\d.]+)(px|rem)$/;

/**
 * @param {string} length
 * @returns {number | undefined} `undefined` for another unit.
 */
function toPixels(length) {
  const [, number, unit] = length.match(LENGTH) ?? [];
  return number ? +number * (unit === "rem" ? 16 : 1) : undefined;
}

/**
 * @param {string} name
 * @param {string} value
 */
function requireHex(name, value) {
  const rgb = parseHex(value);
  if (!rgb) {
    throw new TypeError(
      `createTheme: ${name} must be a #rgb or #rrggbb color, got ${JSON.stringify(value)}.`,
    );
  }
  return rgb;
}

/**
 * @param {CarbonTheme} theme
 * @param {ThemeTokens} tokens
 * @returns {ThemeWarning[]}
 */
function checkTheme(theme, tokens) {
  /** @type {ThemeWarning[]} */
  const warnings = [];
  /** @param {ThemeToken} token */
  function read(token) {
    return (
      tokens[token] ?? baseValue(theme, /** @type {CarbonToken} */ (token))
    );
  }
  /**
   * @param {ThemeToken} foreground
   * @param {ThemeToken} background
   * @param {number} minimum
   * @param {string} [bg] One color of `background`
   */
  function check(foreground, background, minimum, bg = read(background)) {
    const fg = read(foreground);
    const ratio = contrastRatio(fg, bg);
    if (ratio === null || ratio >= minimum) return;
    const shown = Math.floor(ratio * 100) / 100;
    warnings.push({
      foreground,
      background,
      ratio: shown,
      minimum,
      message: `${foreground} (${fg}) on ${background} (${bg}) has a contrast of ${shown}:1. WCAG AA needs ${minimum}:1.`,
    });
  }

  const onBrand = tokens["button-primary-text"]
    ? "button-primary-text"
    : "text-on-color";
  for (const fill of BRAND_FILLS) check(onBrand, fill, 4.5);
  for (const [foreground, minimum] of ON_PAGE) {
    for (const background of PAGE) check(foreground, background, minimum);
  }

  /**
   * Text on a surface, at the color of its fill that is hardest to read on.
   * @param {ThemeToken} foreground
   * @param {ThemeToken} fill
   * @param {number} minimum
   */
  function checkFill(foreground, fill, minimum) {
    const color = read(foreground);
    let hardest = Number.POSITIVE_INFINITY;
    let at = "";
    for (const stop of fillColors(tokens[fill] ?? "")) {
      const ratio = contrastRatio(color, stop);
      if (ratio !== null && ratio < hardest) {
        hardest = ratio;
        at = stop;
      }
    }
    if (at) check(foreground, fill, minimum, at);
  }
  const fieldEdge = "--ccs-field-edge-color";
  if (tokens[fieldEdge] === "transparent") {
    // Only its fill tells a field from the page.
    check("field", "background", 3);
  } else if (tokens[fieldEdge]) {
    for (const background of PAGE) check(fieldEdge, background, 3);
  }
  if (tokens["--ccs-mark-edge"]) {
    check("--ccs-mark-edge", "background", 3);
    check("--ccs-mark-edge", "layer", 3);
  }

  const onSecondary = tokens["button-secondary-text"]
    ? "button-secondary-text"
    : "text-on-color";
  checkFill(onBrand, "--ccs-button-primary-fill", 4.5);
  checkFill(onSecondary, "--ccs-button-secondary-fill", 4.5);
  const onSelected = tokens["--ccs-selected-text"];
  if (onSelected) {
    if (tokens["--ccs-selected-fill"]) {
      checkFill("--ccs-selected-text", "--ccs-selected-fill", 4.5);
    } else {
      check("--ccs-selected-text", "layer-selected", 4.5);
    }
  }
  // The text takes the place of the other colors. A tile's focus ring keeps
  // its own, and is on the page where it has an offset.
  const ringOutside = Number.parseFloat(tokens["--ccs-focus-offset"] ?? "") > 0;
  for (const fill of ON_SURFACES) {
    if (onSelected && fill === "--ccs-selected-fill") {
      if (!ringOutside) checkFill("focus", fill, 3);
      continue;
    }
    checkFill("text-primary", fill, 4.5);
    for (const [foreground, minimum] of ON_PAGE) {
      checkFill(foreground, fill, minimum);
    }
  }
  /** @type {[ThemeToken, CarbonToken][]} */
  const onBar = [
    ["--ccs-header-text", "text-primary"],
    ["--ccs-header-text-quiet", "text-secondary"],
  ];
  for (const [token, usual] of onBar) {
    checkFill(tokens[token] ? token : usual, "--ccs-bar-fill", 4.5);
  }

  for (const size of SIZE_TOKENS) {
    const value = tokens[size];
    const height = value && toPixels(value);
    if (height && height < MIN_TARGET) {
      warnings.push({
        size,
        height,
        minimum: MIN_TARGET,
        message: `${size} (${value}) is ${height}px. WCAG AA needs targets of ${MIN_TARGET}px.`,
      });
    }
  }
  return warnings;
}

/**
 * Build theme tokens from a brand color. The brand becomes `button-primary`,
 * and the tokens Carbon pairs with it (hover and active states, interactive
 * borders, focus, links, `background-brand`) are derived the way Carbon
 * derives them from blue 60 for the base `theme`. A Carbon palette color
 * uses Carbon's own steps; any other color keeps its hue and matches the
 * luminance of Carbon's steps, so contrast carries over.
 *
 * `mark` is the color of what stands on the page instead: links, interactive
 * borders and icons, tertiary buttons, and focus. `neutral` gives the base
 * theme's grays its hue and keeps their luminance.
 *
 * `tokens` are set as given and win over derived tokens; set one to
 * `undefined` to keep the base theme's value. On a brand too light for white
 * text, `button-primary-text` is dark. `warnings` lists pairs below WCAG AA:
 * the button's text on its fill, and text, links, borders and focus on
 * `background`, `layer` and `field`.
 *
 * The other options change the shape: a word each for `corners`, `size`,
 * `fields`, `buttons`, `depth`, `table`, `chart`, `tabs`, `switcher`,
 * `choices`, `tags`, `notifications`, `progress`, `header` and `motion`, a
 * `font`, and `surfaces` as they are.
 * @param {import("./create-theme.js").CreateThemeOptions} options
 * @returns {import("./create-theme.js").CreateThemeResult}
 * @example
 * const { tokens, warnings } = createTheme({ theme: "g100", brand: "#d02670" });
 * // <Theme theme="g100" {tokens} />
 */
export function createTheme(options) {
  const {
    theme = "white",
    brand,
    mark,
    neutral,
    tokens = {},
    ...words
  } = options ?? {};
  if (!THEMES.includes(theme)) {
    throw new TypeError(
      `createTheme: unknown theme ${JSON.stringify(theme)}. Use one of: ${THEMES.join(", ")}.`,
    );
  }
  const ramp = createRamp(toHex(requireHex("brand", brand)));
  const gray = neutral && requireHex("neutral", neutral);
  /** @type {Record<string, string | undefined>} */
  const merged = gray ? tintGrays(theme, gray) : {};
  const darkText = gray
    ? withLuminance(
        toHsl(gray),
        relativeLuminance([22 / 255, 22 / 255, 22 / 255]),
      )
    : DARK_TEXT;
  for (const [token, step] of Object.entries(STEPS[theme])) {
    merged[token] = ramp(step);
  }
  if (mark) {
    const markRamp = createRamp(toHex(requireHex("mark", mark)));
    for (const token of MARK_TOKENS) merged[token] = markRamp(0);
    // The fill of a tertiary button, under its text.
    merged["button-tertiary-hover"] = markRamp("hover");
    merged["button-tertiary-active"] = markRamp(20);
  }
  const isSet = (/** @type {string} */ token) => token in tokens;
  const shape = wordTokens(words, {
    isDark: theme !== "white" && theme !== "g10",
    darkText,
    isSet,
    value: (token) => tokens[token] ?? merged[token] ?? baseValue(theme, token),
  });
  Object.assign(merged, shape);
  // The contextual tokens set above would hide an override of a first-layer
  // token, such as `layer-01`.
  Object.assign(
    merged,
    gray || Object.keys(shape).length > 0
      ? withContextualTokens(tokens)
      : tokens,
  );
  if (!("button-primary-text" in tokens)) {
    const text = merged["text-on-color"] ?? baseValue(theme, "text-on-color");
    const fill = merged["button-primary"] ?? baseValue(theme, "button-primary");
    const ratio = contrastRatio(text, fill);
    // Down to 4.25:1, white is still easier to read than the dark text.
    if (
      ratio !== null &&
      ratio < Math.min(4.5, contrastRatio(darkText, fill) ?? 0)
    ) {
      merged["button-primary-text"] = darkText;
    }
  }
  // Carbon's darker steps take contrast from dark text. Both turn, so the
  // color doesn't go one way on hover and the other way when pressed.
  const onBrand = merged["button-primary-text"];
  if (onBrand) {
    /** @param {string | undefined} fill */
    const contrast = (fill) => (fill && contrastRatio(onBrand, fill)) || 0;
    const steps = LIGHTER_STEPS.filter(([token]) => !(token in tokens));
    if (steps.some(([token]) => contrast(merged[token]) < 4.5)) {
      for (const [token, step] of steps) {
        const lighter = ramp(step);
        if (contrast(lighter) > contrast(merged[token]))
          merged[token] = lighter;
      }
    }
  }
  // Blocks filled with `highlight` can be lost on the page, as white ones are
  // on pale gray.
  const block = parseHex(merged.highlight ?? baseValue(theme, "highlight"));
  const page = parseHex(merged.background ?? baseValue(theme, "background"));
  if (
    !("--ccs-highlight-edge" in merged) &&
    block?.every((channel, i) => page && Math.abs(channel - page[i]) < 0.1)
  ) {
    merged["--ccs-highlight-edge"] = "var(--cds-border-interactive)";
  }
  /** @type {ThemeTokens} */
  const result = {};
  for (const [token, value] of Object.entries(merged)) {
    if (value !== undefined) result[/** @type {ThemeToken} */ (token)] = value;
  }

  return {
    theme,
    tokens: result,
    warnings: checkTheme(theme, result),
    css(selector = `:root[theme="${theme}"]`) {
      const lines = [];
      for (const [token, value] of Object.entries(
        withContextualTokens(result),
      )) {
        lines.push(`  ${customProperty(token)}: ${value};`);
        const alias = VIZ_ALIASES[/** @type {CarbonToken} */ (token)];
        if (alias) lines.push(`  --cds-${alias}: var(--cds-${token});`);
      }
      return `${selector} {\n${lines.join("\n")}\n}\n`;
    },
  };
}
