// @ts-check
// The columns of a `MarimekkoChart`, each as wide as its share of the whole,
// and the blocks in them.

/** Between two columns, and between two blocks of one. */
const GAP = 4;
const LINE = 2;

/**
 * @param {unknown} raw
 */
function toAmount(raw) {
  const amount = Number(raw ?? 0);
  return Number.isFinite(amount) ? Math.max(0, amount) : 0;
}

/**
 * Rows of one column and series are summed. The blocks of a column keep the
 * order of `keys`, so a series is at the same level in all of them.
 *
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./marimekko-geometry.d.ts").MarimekkoOptions<T>} options
 * @returns {import("./marimekko-geometry.d.ts").Marimekko<T>}
 */
export function buildMarimekko(rows, options) {
  const { x, y, series, xValue, keys, sort, width, height } = options;
  /** @type {Map<string, { size: number | undefined; total: number; cells: Map<string, { value: number; rows: T[] }> }>} */
  const found = new Map();
  for (const [i, row] of rows.entries()) {
    const key = String(x(row, i));
    const column = found.get(key) ?? {
      size: undefined,
      total: 0,
      cells: new Map(),
    };
    found.set(key, column);
    if (xValue && column.size === undefined) {
      const given = xValue(row, i);
      if (given !== null && given !== undefined) column.size = toAmount(given);
    }
    const name = String(series(row, i));
    const cell = column.cells.get(name) ?? { value: 0, rows: [] };
    column.cells.set(name, cell);
    const amount = toAmount(y(row, i));
    cell.value += amount;
    cell.rows.push(row);
    column.total += amount;
  }

  const all = [...found]
    .map(([key, column]) => ({
      ...column,
      key,
      size: xValue ? (column.size ?? 0) : column.total,
    }))
    .filter((column) => column.size > 0);
  if (sort === "value") all.sort((a, b) => b.size - a.size);
  const total = all.reduce((sum, column) => sum + column.size, 0);
  const room = Math.max(0, width - GAP * (all.length - 1));

  let left = 0;
  const columns = all.map((column) => {
    const share = column.size / total;
    const x0 = left;
    const size = room * share;
    left += size + GAP;
    const cells = keys.flatMap((key) => {
      const cell = column.cells.get(key);
      return cell && cell.value > 0 ? [{ series: key, ...cell }] : [];
    });
    const tall = Math.max(0, height - LINE * (cells.length - 1));
    let top = 0;
    return {
      key: column.key,
      size: column.size,
      share,
      x: x0,
      width: size,
      cells: cells.map((cell) => {
        const part = cell.value / column.total;
        const y0 = top;
        top += tall * part + LINE;
        return {
          id: `${column.key}/${cell.series}`,
          x: column.key,
          series: cell.series,
          value: cell.value,
          share: part,
          columnShare: share,
          rows: cell.rows,
          y0,
          height: tall * part,
        };
      }),
    };
  });
  return { total, columns };
}
