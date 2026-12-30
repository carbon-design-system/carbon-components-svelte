// @ts-check

/**
 * Add up the rows of each pair, in the order first seen. A row without a
 * positive amount is no link.
 *
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./sum-links.d.ts").ReadLinks<T>} read
 * @returns {import("./sum-links.d.ts").SummedLink<T>[]}
 */
export function sumLinks(rows, { source, target, value }) {
  /** @type {Map<string, Map<string, import("./sum-links.d.ts").SummedLink<T>>>} */
  const bySource = new Map();
  /** @type {import("./sum-links.d.ts").SummedLink<T>[]} */
  const links = [];
  rows.forEach((row, i) => {
    const amount = Number(value(row, i));
    if (!Number.isFinite(amount) || amount <= 0) return;
    const from = String(source(row, i));
    const to = String(target(row, i));
    const targets = bySource.get(from) ?? new Map();
    bySource.set(from, targets);
    const link = targets.get(to);
    if (link) {
      link.value += amount;
      link.rows.push(row);
      return;
    }
    const added = { source: from, target: to, value: amount, rows: [row] };
    targets.set(to, added);
    links.push(added);
  });
  return links;
}

/**
 * The names at the ends of links, in the order first seen.
 *
 * @param {ReadonlyArray<{ source: string; target: string }>} links
 */
export function linkNames(links) {
  return [...new Set(links.flatMap(({ source, target }) => [source, target]))];
}
