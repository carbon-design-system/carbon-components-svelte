/**
 * Finds where each name begins to differ from the others that start the
 * same way, for the `clampFrom` of a `Truncate` in a list.
 * @param names - The names in the list
 * @returns A function that gives the index where a name differs, back to the last separator, or 0 when it shares less than four letters
 * @example
 * const start = sharedStart(files.map((file) => file.name));
 * start("statements-september.parquet"); // 11
 */
export function sharedStart(names: Iterable<string>): (name: string) => number;
