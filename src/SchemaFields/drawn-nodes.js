// @ts-check

import { derived, get } from "svelte/store";
import { getIn, joinPath } from "../Form/form-path.js";

/** @typedef {import("./read-schema.js").SchemaFieldNode} Node */
/** @typedef {import("../Form/create-form.js").FormStore<any>} Form */

/** @param {any} value */
const isEmpty = (value) =>
  value == null || value === "" || (Array.isArray(value) && value.length === 0);

/**
 * @param {Form} form
 * @param {any} values
 * @param {Node} node
 * @param {string} prefix
 * @returns {boolean}
 */
function isDrawn(form, values, node, prefix) {
  if (node.kind === "const") return false;
  const path = joinPath(prefix, node.key);
  if (!get(form.field(path)).visible) return false;
  if (node.kind === "group") {
    return node.children.some((child) => isDrawn(form, values, child, path));
  }
  return !node.readonly || !isEmpty(getIn(values, path));
}

/**
 * A store of the fields to draw. It changes only when one comes or goes, so
 * that a key press doesn't update every field.
 * @param {Form} form
 * @param {ReadonlyArray<Node>} nodes
 * @param {string} prefix The group or row that they are in.
 * @returns {import("svelte/store").Readable<ReadonlyArray<Node>>}
 */
export function drawnNodes(form, nodes, prefix) {
  /** @type {ReadonlyArray<Node>} */
  let drawn = [];
  return derived(
    form.values,
    (values, set) => {
      const next = nodes.filter((node) => isDrawn(form, values, node, prefix));
      const isSame =
        next.length === drawn.length &&
        next.every((node, i) => node === drawn[i]);
      if (isSame) return;
      drawn = next;
      set(next);
    },
    drawn,
  );
}
