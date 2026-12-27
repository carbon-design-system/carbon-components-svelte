type Changes = Readonly<Record<string, any>>;

/** A row with its unsaved values. */
export function withChanges<Row>(
  row: Row,
  values: Readonly<Record<string, unknown>> | undefined,
): Row;

/** Replace the unsaved values of a row, or drop them. */
export function setRowChanges<T extends Changes>(
  changes: T,
  id: any,
  values: Readonly<Record<string, unknown>> | undefined,
): T;

/** Set the value of a cell. The saved value isn't a change. */
export function setCellChange<T extends Changes>(
  changes: T,
  id: any,
  key: string,
  value: unknown,
  saved: unknown,
): T;

/** The messages of a row that has a problem, by column key. */
export function messagesOf<Row>(
  validateRow:
    | ((row: Row) => Record<string, string | undefined | null | false>)
    | undefined,
  row: Row,
): Record<string, string> | null;
