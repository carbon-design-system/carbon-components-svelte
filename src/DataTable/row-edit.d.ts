type Changes = Readonly<Record<string, any>>;

/** A problem, or with `warn` something to know that stops nobody. */
export type RowMessage =
  | string
  | { warn: string | undefined | null | false }
  | undefined
  | null
  | false;

/** The messages of a row by column key. One of the two is set. */
export type RowMessages = {
  errors: Record<string, string> | null;
  warnings: Record<string, string> | null;
};

/** A row with its unsaved values. */
export function withChanges<Row>(
  row: Row,
  values: Readonly<Record<string, unknown>> | undefined,
): Row;

/** A copy to compare with later, since a page may edit `changes` in place. */
export function copyChanges<T extends Changes>(changes: T | undefined): T;

/** Replace the unsaved values of a row, or drop them. */
export function setRowChanges<T extends Changes>(
  changes: T,
  id: any,
  values: Readonly<Record<string, unknown>> | undefined,
): T;

/** Whether a value is the saved one. An empty field is the same as no value. */
export function isSameValue(value: unknown, saved: unknown): boolean;

/** Set the value of a cell. The saved value isn't a change. */
export function setCellChange<T extends Changes>(
  changes: T,
  id: any,
  key: string,
  value: unknown,
  saved: unknown,
): T;

/** What `validateRow` says about a row, by column key. */
export function messagesOf<Row>(
  validateRow: ((row: Row) => Record<string, RowMessage>) | undefined,
  row: Row,
): RowMessages | null;
