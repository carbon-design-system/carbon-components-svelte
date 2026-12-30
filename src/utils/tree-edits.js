// @ts-check

/**
 * @template {{ id: string | number; text?: any; editText?: string; nodes?: ReadonlyArray<any> }} T
 * @param {ReadonlyArray<T>} nodes
 * @param {{
 *   draft: { parentId: string | number | null; node: T } | null;
 *   texts: ReadonlyMap<string | number, string>;
 *   deletedIds: ReadonlySet<string | number>;
 * }} edits
 * @returns {ReadonlyArray<T>}
 */
export function applyTreeEdits(nodes, { draft, texts, deletedIds }) {
  /**
   * @param {ReadonlyArray<T>} list
   * @param {string | number | null} parentId
   * @returns {ReadonlyArray<T>}
   */
  function apply(list, parentId) {
    /** @type {T[]} */
    const next = [];
    let changed = false;
    if (draft?.parentId === parentId) {
      next.push(draft.node);
      changed = true;
    }
    for (const node of list) {
      if (deletedIds.has(node.id)) {
        changed = true;
        continue;
      }
      const children =
        node.nodes || draft?.parentId === node.id
          ? apply(node.nodes ?? [], node.id)
          : undefined;
      const newText = texts.get(node.id);
      const text = newText === undefined ? node.text : renamed(node, newText);
      if (children === node.nodes && text === node.text) {
        next.push(node);
      } else {
        next.push({ ...node, text, ...(children && { nodes: children }) });
        changed = true;
      }
    }
    return changed ? next : list;
  }
  return apply(nodes, null);
}

/**
 * @param {{ text?: any; editText?: string }} node
 * @param {string} name
 */
function renamed({ text, editText = "" }, name) {
  return editText && String(text).endsWith(editText)
    ? String(text).slice(0, -editText.length) + name
    : name;
}

/**
 * How much of a name to select for a rename: a file's ending stays.
 * @param {string} text
 * @param {boolean} isBranch
 * @returns {number}
 */
export function nameEnd(text, isBranch) {
  const dot = text.lastIndexOf(".");
  return isBranch || dot < 1 ? text.length : dot;
}
