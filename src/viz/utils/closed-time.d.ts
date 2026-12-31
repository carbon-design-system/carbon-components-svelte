/** Time in which nothing happens, such as a weekend or a change freeze. */
export type ClosedTime = {
  from: Date | number | string;
  /** A day without a time counts to its end. */
  to: Date | number | string;
  label?: string;
};

export type ClosedBand = {
  key: string;
  label: string;
  /** Epoch milliseconds. `last` is the end as it was given, to write it. */
  from: number;
  last: number;
  /** Shares of the time that is shown, in percent. */
  left: number;
  size: number;
};

/** The parts of `closed` in the time that is shown. */
export function closedBands(
  closed: ReadonlyArray<ClosedTime>,
  domain: readonly [number, number],
  utc?: boolean,
): ClosedBand[];

/**
 * Whether a band has room for all of its name in a chart of `width` pixels,
 * and nothing else is `taken` there, such as the flag of today.
 */
export function hasRoomForName(
  band: ClosedBand,
  width: number,
  taken: readonly [from: number, to: number] | null,
): boolean;
