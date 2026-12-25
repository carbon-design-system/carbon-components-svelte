// @ts-check

const WHITESPACE = /\s/g;

/**
 * A consumer's key as a part of an element id. Attributes that take ids,
 * such as `headers` and `aria-controls`, split at white space, so each one
 * is written as its code: `"Finance editor"` is `"Finance_20_editor"`.
 * @param {unknown} key
 */
export function idToken(key) {
  return String(key).replace(
    WHITESPACE,
    (character) => `_${character.charCodeAt(0).toString(16)}_`,
  );
}
