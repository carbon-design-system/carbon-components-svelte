// @ts-check

/**
 * Count the rows by all the sets each is in. A row in two sets counts for the
 * two together, and not for either alone. Rows without a set are left out.
 *
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./upset.d.ts").CombineOptions<T>} options
 * @returns {import("./upset.d.ts").Combinations<T>}
 */
export function combineSets(rows, { sets, membership, sort, top }) {
  const ids = sets.map(({ id }) => String(id));
  const places = new Map(ids.map((id, i) => [id, i]));
  const totals = ids.map(() => 0);
  /** @type {Map<string, { members: number[]; rows: T[] }>} */
  const groups = new Map();
  let count = 0;

  rows.forEach((row, i) => {
    /** @type {Set<number>} */
    const found = new Set();
    for (const id of membership(row, i) ?? []) {
      const place = places.get(String(id));
      if (place !== undefined) found.add(place);
    }
    if (found.size === 0) return;
    const members = [...found].sort((a, b) => a - b);
    for (const place of members) totals[place]++;
    count++;
    const key = members.map((place) => ids[place]).join("+");
    const group = groups.get(key);
    if (group) group.rows.push(row);
    else groups.set(key, { members, rows: [row] });
  });

  const sorted = [...groups].sort(([, a], [, b]) => {
    const bySize = b.rows.length - a.rows.length;
    const byDegree = a.members.length - b.members.length;
    return (
      (sort === "degree" ? byDegree || bySize : bySize || byDegree) ||
      compareMembers(a.members, b.members)
    );
  });
  const shown = sorted.slice(0, Math.max(0, top));
  const others = sorted
    .slice(shown.length)
    .reduce((sum, [, group]) => sum + group.rows.length, 0);
  const largest = Math.max(1, ...shown.map(([, group]) => group.rows.length));

  return {
    totals,
    entries: shown.map(([key, group]) => ({
      key,
      ids: group.members.map((place) => ids[place]),
      members: group.members,
      rows: group.rows,
      size: group.rows.length,
      share: group.rows.length / count,
      pct: (group.rows.length / largest) * 100,
    })),
    others:
      others > 0
        ? {
            count: sorted.length - shown.length,
            size: others,
            share: others / count,
          }
        : null,
  };
}

/**
 * The order of the columns.
 *
 * @param {ReadonlyArray<number>} a
 * @param {ReadonlyArray<number>} b
 */
function compareMembers(a, b) {
  const at = a.findIndex((place, i) => place !== b[i]);
  return at < 0 ? 0 : a[at] - b[at];
}
