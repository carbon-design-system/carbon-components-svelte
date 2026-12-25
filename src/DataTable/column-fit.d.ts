export type FitColumn = {
  key: string;
  /** Room the column needs, in pixels. */
  width: number;
  /** The highest number leaves first. Without it the column stays. */
  priority?: number;
};

export declare const COLUMN_TEXT_MAX_PX: number;
export declare const COLUMN_RETURN_MARGIN_PX: number;

export declare function fitColumns(options: {
  columns: ReadonlyArray<FitColumn>;
  available: number;
  dropped: ReadonlySet<string>;
}): Set<string>;

export declare function measureColumns(
  table: HTMLTableElement,
): Map<HTMLTableCellElement, number>;
