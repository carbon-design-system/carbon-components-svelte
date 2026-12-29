// @ts-check

// What the lexers of tokenize.js and languages.js share.

/** @typedef {import("./tokenize.js").Token} Token */
/** @typedef {import("./tokenize.js").TokenType} TokenType */

export const LINE = /[^\n]*\n?/g;
const STRING_ESCAPE =
  /\\(?:u\{[\da-fA-F]+\}|u[\da-fA-F]{4}|x[\da-fA-F]{2}|[\s\S])/g;
/**
 * Last non-plain token before `end`, for context-dependent identifiers.
 * @param {Token[]} out
 * @param {number} [end]
 * @returns {Token | undefined}
 */
export function lastSignificant(out, end = out.length) {
  for (let i = end - 1; i >= 0; i--) {
    if (out[i].type !== null || out[i].text.trim() !== "") return out[i];
  }
  return undefined;
}

/**
 * The match of sticky `pattern` at `at`, or `null`.
 * @param {RegExp} pattern
 * @param {string} code
 * @param {number} at
 */
export function sticky(pattern, code, at) {
  pattern.lastIndex = at;
  const match = pattern.exec(code);
  return match ? match[0] : null;
}

/**
 * @param {string} c
 * @returns {TokenType | null}
 */
export function punctuationType(c) {
  if (c === "{" || c === "}") return "brace";
  if (c === "(" || c === ")") return "paren";
  if (c === "[" || c === "]") return "bracket";
  return ";,.:".includes(c) ? "punctuation" : null;
}

/**
 * A string's text as `type` runs with its escape sequences (`\\n`,
 * `\\u00e9`) split out as `escape`.
 * @param {string} text
 * @param {TokenType} type
 * @param {Token[]} out
 */
export function pushString(text, type, out) {
  if (!text.includes("\\")) {
    out.push({ type, text });
    return;
  }
  let last = 0;
  for (const match of text.matchAll(STRING_ESCAPE)) {
    const at = match.index ?? 0;
    if (at > last) out.push({ type, text: text.slice(last, at) });
    out.push({ type: "escape", text: match[0] });
    last = at + match[0].length;
  }
  if (last < text.length) out.push({ type, text: text.slice(last) });
}
