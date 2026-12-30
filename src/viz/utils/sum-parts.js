// @ts-check
// Rows summed by name, and by group: what a treemap or packed circles draw.

/**
 * Groups, and the parts of each, go from the largest to the smallest. A value
 * of zero or less has no area, so it is left out. Without `group`, each part
 * is a group of its own, or `isLoose` puts them all in one.
 *
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./sum-parts.d.ts").PartOptions<T>} options
 * @returns {{ total: number; groups: import("./sum-parts.d.ts").PartGroup<T>[] }}
 */
export function sumParts(rows, { value, label, group, isLoose = false }) {
  /** @type {Map<string, Map<string, { value: number; rows: T[] }>>} */
  const tree = new Map();
  let total = 0;
  for (const [i, row] of rows.entries()) {
    const amount = Number(value(row, i));
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const name = String(label(row, i));
    const key = group ? String(group(row, i) ?? "") : isLoose ? "" : name;
    const parts = tree.get(key) ?? new Map();
    tree.set(key, parts);
    const part = parts.get(name) ?? { value: 0, rows: [] };
    parts.set(name, part);
    part.value += amount;
    part.rows.push(row);
    total += amount;
  }

  const groups = [...tree]
    .map(([key, parts]) => {
      const name = group && key !== "" ? key : null;
      return {
        key: name,
        value: [...parts.values()].reduce((sum, part) => sum + part.value, 0),
        parts: [...parts]
          .sort(([, a], [, b]) => b.value - a.value)
          .map(([label, part]) => ({
            id: name === null ? label : `${name}/${label}`,
            label,
            group: name,
            value: part.value,
            share: part.value / total,
            rows: part.rows,
          })),
      };
    })
    .sort((a, b) => b.value - a.value);
  return { total, groups };
}
