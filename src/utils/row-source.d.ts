import type { Readable } from "svelte/store";

export type RowSourceState<Row> = {
  /** Every row, with a hole for each one that isn't there yet. */
  rows: ReadonlyArray<Row | undefined>;
  /**
   * The number of rows. Until it is known, the size of one page, so a grid
   * shows placeholders.
   */
  total: number;
  /** Whether a request is in flight. */
  loading: boolean;
  /** Whether rows in view didn't arrive, and aren't on their way. */
  failed: boolean;
  /** Why the last request failed, until `retry`. */
  error: unknown;
};

export type RowSourceOptions = {
  /** The number of rows, when it is known before the first answer. */
  total?: number;
  /**
   * The number of rows in one request.
   * @default 50
   */
  pageSize?: number;
  /**
   * Milliseconds to wait for the scroll to settle, so a drag of the
   * scrollbar doesn't ask for every page it passes. The first request goes
   * out at once.
   * @default 120
   */
  debounce?: number;
};

export type RowSource<Row> = Readable<RowSourceState<Row>> & {
  /** Ask for rows, both inclusive. Pages outside the range are aborted. */
  request(range: { startRow: number; endRow: number }): void;
  /** Ask again for the rows that failed. */
  retry(): void;
  /**
   * Drop every row and ask again for the ones in view, such as after a new
   * sort or filter.
   */
  refresh(): void;
  /**
   * Replace the rows, such as with an edit:
   * `source.update((rows) => applyDataGridChange(rows, detail))`. `total`
   * becomes their number, so take a row out with `toSpliced`: `filter` also
   * drops the ones that haven't loaded.
   */
  update(
    change: (
      rows: ReadonlyArray<Row | undefined>,
    ) => ReadonlyArray<Row | undefined>,
  ): void;
  /** The current state, without subscribing. */
  get(): RowSourceState<Row>;
};

/**
 * Rows fetched a page at a time, as `DataGrid` asks for them with
 * `rows:request`. The fetcher gets a range, with `end` exclusive, and returns
 * its rows, or `{ items, total }` when the server also says how many there are.
 *
 * Pages stay once they arrive. When the last subscriber leaves, the requests
 * in flight are aborted.
 */
export function createRowSource<Row>(
  fetcher: (
    range: { start: number; end: number },
    context: { signal: AbortSignal },
  ) => PromiseLike<
    ReadonlyArray<Row> | { items: ReadonlyArray<Row>; total?: number }
  >,
  options?: RowSourceOptions,
): RowSource<Row>;
