export type ShowAsMode = "value" | "share" | "rank" | "running" | "change";

export interface ShowAsColumn {
  /** Column key; supports nested paths like "cost.december" */
  key: string;
  /** Key of the column that "change" compares with */
  previous?: string;
}

/**
 * Works out a number column as a share of its total, a rank, a running total
 * or a change from another column. The rows keep their own values.
 *
 * - "share" is a fraction of the total of `allRows`: 0.25 is 25%.
 * - "rank" is 1 for the largest number in `allRows`. Equal numbers share one.
 * - "running" is the sum up to the row, in the order of `rows`.
 * - "change" is a fraction of the number in `column.previous`.
 *
 * Pass the rows on screen in their order, and every row as `allRows`, so
 * that a search doesn't change a share or a rank. A row without a value
 * isn't in `shown`, and `null` is a change without an earlier value. `total`
 * is `undefined` where there is none, as for a rank.
 * @example
 * const { shown, total } = showAs(rows, { key: "december" }, "share");
 * shown.get(row.id); // 0.301
 */
export function showAs<Row extends { id: any }>(
  rows: ReadonlyArray<Row>,
  column: ShowAsColumn,
  mode: ShowAsMode,
  allRows?: ReadonlyArray<Row>,
): {
  shown: Map<Row["id"], number | null>;
  total: number | null | undefined;
};
