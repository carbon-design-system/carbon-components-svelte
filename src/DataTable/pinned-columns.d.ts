export type Pins = {
  /** The style of each column before the table's own, by name. */
  leading: Record<string, string>;
  /** The class and style of the cells of each pinned column, by key. */
  columns: Record<string, { class: string; style: string }>;
  /** The pinned columns from the start edge on. */
  start: string[];
  /** The pinned columns from the end edge on. */
  end: string[];
};

export type PinSizes = {
  /** The widths of the pinned columns, by name. */
  widths: Record<string, number>;
  /** The width of the element around the table. */
  room: number;
  /** Whether the table is wider than its room. */
  scrolls: boolean;
};

/** The columns in the order that they show. */
export function orderByPin<Header extends { columnPinned?: "start" | "end" }>(
  headers: Header[],
): Header[];

/** The class and style of the cells of each pinned column. */
export function pinColumns(
  headers: ReadonlyArray<{ key: string; columnPinned?: "start" | "end" }>,
  leading: ReadonlyArray<string>,
): Pins | null;

/** The class and style of a heading over pinned columns. */
export function pinOfHeading(
  pins: Pins | null,
  headers: ReadonlyArray<{ key: string }>,
): { class: string; style: string } | undefined;

/** The properties that the cells' styles point to. */
export function pinnedOffsets(
  pins: Pins,
  widthOf: (name: string) => string | null | undefined,
): string;

/** Which edges keep their pins, given the room that the table has. */
export function heldPins(
  room: number,
  start: number,
  end: number,
): { start: boolean; end: boolean };

/** Report the widths of the pinned columns and the room of the table. */
export function observePins(
  root: HTMLElement,
  pins: Pins,
  id: string,
  onChange: (sizes: PinSizes) => void,
): () => void;
