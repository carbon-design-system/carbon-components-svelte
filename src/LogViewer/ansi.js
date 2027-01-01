// @ts-check

const ESC = "\u001b";

// Colors and other commands for a terminal. What follows one that doesn't
// end, such as in a line that was cut off, stays.
// A link is a command around its text, `]8;;address`.
const CODES = new RegExp(
  [
    `${ESC}\\[([0-?]*)[ -/]*([@-~]?)`,
    `${ESC}[\\]PX^_][^${ESC}\u0007\r\n]*(?:\u0007|${ESC}\\\\)`,
    `${ESC}[ -/]*[0-~]?`,
  ].join("|"),
  "g",
);

/** Others that end with "m" start with a sign, such as ">4;2m". */
const STYLE_CODES = /^[\d;:]*$/;

/** @typedef {import("./ansi.js").AnsiStyle} AnsiStyle */

/** 1 to 6, as the codes count them. The others are gray, black or white. */
const COLORS = /** @type {const} */ ([
  undefined,
  "red",
  "green",
  "yellow",
  "blue",
  "purple",
  "cyan",
  undefined,
]);

/**
 * @param {number} index - From 0 to 15, the bright ones from 8
 * @returns {AnsiStyle["color"]}
 */
const colorAt = (index) => (index === 8 ? "gray" : COLORS[index % 8]);

/**
 * @param {AnsiStyle} style
 * @param {string} codes - What is between `[` and `m`
 * @returns {AnsiStyle}
 */
function withCodes(style, codes) {
  let { color, bold, dim } = style;
  const list = codes.split(";");
  for (let i = 0; i < list.length; i++) {
    const [code, ...values] = list[i].split(":").map(Number);
    if (code === 0) {
      color = undefined;
      bold = false;
      dim = false;
    } else if (code === 1) {
      bold = true;
    } else if (code === 2) {
      dim = true;
    } else if (code === 22) {
      bold = false;
      dim = false;
    } else if (code === 39) {
      color = undefined;
    } else if (code >= 30 && code <= 37) {
      color = colorAt(code - 30);
    } else if (code >= 90 && code <= 97) {
      color = colorAt(code - 82);
    } else if (code === 38 || code === 48 || code === 58) {
      // The color follows, as `5;index` or `2;red;green;blue`.
      let [mode, index] = values;
      if (values.length === 0) {
        mode = Number(list[i + 1]);
        index = Number(list[i + 2]);
        i += mode === 2 ? 4 : 2;
      }
      if (code === 38) {
        color = mode === 5 && index < 16 ? colorAt(index) : undefined;
      }
    }
  }
  return { color, bold, dim };
}

/**
 * @param {string} text
 * @returns {{ text: string; runs: import("./ansi.js").AnsiRun[] }}
 */
export function readAnsi(text) {
  /** @type {import("./ansi.js").AnsiRun[]} */
  const runs = [];
  if (!text.includes(ESC)) return { text, runs };

  let plain = "";
  let from = 0;
  /** @type {AnsiStyle} */
  let style = {};
  /** @param {number} to */
  const take = (to) => {
    const start = plain.length;
    plain += text.slice(from, to);
    if (plain.length > start && (style.color || style.bold || style.dim)) {
      runs.push({ ...style, start, end: plain.length });
    }
  };
  for (const match of text.matchAll(CODES)) {
    take(match.index);
    from = match.index + match[0].length;
    if (match[2] === "m" && STYLE_CODES.test(match[1])) {
      style = withCodes(style, match[1]);
    }
  }
  take(text.length);
  return { text: plain, runs };
}

/**
 * @template {{ start: number; text: string; mark: boolean }} Part
 * @param {Part[]} parts
 * @param {ReadonlyArray<import("./ansi.js").AnsiRun>} runs
 * @returns {Array<Part & AnsiStyle>}
 */
export function styleParts(parts, runs) {
  if (runs.length === 0) return parts;
  return parts.flatMap((part) => {
    if (part.mark) return [part];
    const partEnd = part.start + part.text.length;
    /** @type {Array<Part & AnsiStyle>} */
    const pieces = [];
    let at = part.start;
    /**
     * @param {number} to
     * @param {AnsiStyle} [style]
     */
    const take = (to, style) => {
      if (to <= at) return;
      const text = part.text.slice(at - part.start, to - part.start);
      pieces.push({ ...part, ...style, start: at, text });
      at = to;
    };
    for (const { start, end, ...style } of runs) {
      if (end <= at || start >= partEnd) continue;
      take(start);
      take(Math.min(end, partEnd), style);
    }
    take(partEnd);
    return pieces;
  });
}
