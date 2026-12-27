// @ts-check

/**
 * A row with its unsaved values.
 * @template Row
 * @param {Row} row
 * @param {Readonly<Record<string, unknown>> | undefined} values
 * @returns {Row}
 */
export function withChanges(row, values) {
  return row && values ? { ...row, ...values } : row;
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
 * Set the value of a cell. A value that is the same as the saved one isn't a
 * change, and neither is an empty field where there was no value.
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
  const same =
    Object.is(value, saved) ||
    ((value === "" || value == null) && (saved === "" || saved == null));
  return setRowChanges(
    changes,
    id,
    same ? others : { ...others, [key]: value },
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
