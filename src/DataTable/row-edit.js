// @ts-check

import { splitPath } from "./data-table-utils.js";

/**
 * @param {Record<string, any>} target
 * @param {string} path
 * @param {unknown} value
 */
function setPath(target, path, value) {
  const segments = path in target ? [path] : splitPath(path);
  let parent = target;
  for (const segment of segments.slice(0, -1)) {
    const inner = parent[segment];
    parent[segment] = Array.isArray(inner) ? [...inner] : { ...inner };
    parent = parent[segment];
  }
  parent[segments[segments.length - 1]] = value;
}

/**
 * A row with its unsaved values.
 * @template Row
 * @param {Row} row
 * @param {Readonly<Record<string, unknown>> | undefined} values
 * @returns {Row}
 */
export function withChanges(row, values) {
  if (!row || !values) return row;
  const next = { ...row };
  for (const [path, value] of Object.entries(values)) {
    setPath(next, path, value);
  }
  return next;
}

/**
 * A copy to compare with later, since a page may edit `changes` in place.
 * @template {Record<string, any>} Changes
 * @param {Changes | undefined} changes
 * @returns {Changes}
 */
export function copyChanges(changes) {
  /** @type {Record<string, any>} */
  const copy = {};
  for (const [id, values] of Object.entries(changes ?? {})) {
    copy[id] = { ...values };
  }
  return /** @type {Changes} */ (copy);
}

/**
 * @template {Record<string, any>} Changes
 * @param {Changes} changes
 * @param {any} id
 * @param {Readonly<Record<string, unknown>> | undefined} values - Without any, the row has no changes
 * @returns {Changes}
 */
export function setRowChanges(changes, id, values) {
  const next = { ...changes };
  if (values && Object.keys(values).length > 0) {
    /** @type {Record<string, any>} */ (next)[id] = values;
  } else {
    delete next[id];
  }
  return next;
}

/**
 * An empty field is the same as no value.
 * @param {unknown} value
 * @param {unknown} saved
 */
export function isSameValue(value, saved) {
  return (
    Object.is(value, saved) ||
    ((value === "" || value == null) && (saved === "" || saved == null))
  );
}

/**
 * Set the value of a cell. The saved value isn't a change.
 * @template {Record<string, any>} Changes
 * @param {Changes} changes
 * @param {any} id
 * @param {string} key
 * @param {unknown} value
 * @param {unknown} saved
 * @returns {Changes}
 */
export function setCellChange(changes, id, key, value, saved) {
  const { [key]: _, ...others } = changes[id] ?? {};
  return setRowChanges(
    changes,
    id,
    isSameValue(value, saved) ? others : { ...others, [key]: value },
  );
}

/**
 * What `validateRow` says about a row, by column key.
 * @template Row
 * @param {((row: Row) => Record<string, import("./row-edit.js").RowMessage>) | undefined} validateRow
 * @param {Row} row
 * @returns {import("./row-edit.js").RowMessages | null}
 */
export function messagesOf(validateRow, row) {
  if (!validateRow || !row) return null;
  /** @type {Record<string, string>} */
  const errors = {};
  /** @type {Record<string, string>} */
  const warnings = {};
  for (const [key, message] of Object.entries(validateRow(row) ?? {})) {
    if (!message) continue;
    if (typeof message === "string") errors[key] = message;
    else if (message.warn) warnings[key] = message.warn;
  }
  const hasErrors = Object.keys(errors).length > 0;
  const hasWarnings = Object.keys(warnings).length > 0;
  if (!hasErrors && !hasWarnings) return null;
  return {
    errors: hasErrors ? errors : null,
    warnings: hasWarnings ? warnings : null,
  };
}
