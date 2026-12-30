// @ts-check
// Ways as a tree: a node for each way that starts the same.

/** Of the node that stands for every way. No step has it, as steps are trimmed. */
export const ALL = " ";

/**
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./sequence-tree.d.ts").SequenceOptions<T>} options
 * @returns {ReadonlyArray<import("./sequence-tree.d.ts").SequenceNode<T>>}
 */
export function sequenceTree(rows, { steps, value, separator, hidden }) {
  /** @type {import("./sequence-tree.d.ts").SequenceNode<T>[]} */
  const nodes = [
    {
      id: ALL,
      parent: null,
      step: "",
      path: [],
      value: 0,
      stopped: 0,
      rows: [],
    },
  ];
  const byId = new Map([[ALL, nodes[0]]]);

  rows.forEach((row, i) => {
    const read = steps(row, i) ?? "";
    const way = (typeof read === "string" ? read.split(separator) : [...read])
      .map((step) => String(step).trim())
      .filter(Boolean);
    const amount = Number(value ? value(row, i) : 1);
    if (
      way.length === 0 ||
      !(amount > 0) ||
      amount === Number.POSITIVE_INFINITY
    )
      return;
    // A hidden step takes the whole way with it. Its nodes stay, worth
    // nothing, so the legend can bring them back.
    const isLeftOut = way.some((step) => hidden.has(step));
    let at = nodes[0];
    for (let length = 0; length <= way.length; length++) {
      if (length > 0) {
        const path = way.slice(0, length);
        const id = path.join(separator);
        const known = byId.get(id);
        const next = known ?? {
          id,
          parent: at.id,
          step: way[length - 1],
          path,
          value: 0,
          stopped: 0,
          rows: [],
        };
        if (!known) {
          byId.set(id, next);
          nodes.push(next);
        }
        at = next;
      }
      if (isLeftOut) continue;
      at.value += amount;
      at.rows.push(row);
    }
    if (!isLeftOut) at.stopped += amount;
  });
  return nodes;
}
