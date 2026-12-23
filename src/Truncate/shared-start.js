// @ts-check
const SEPARATORS = ["-", "_", "/", " ", "."];
const MIN_SHARED = 4;

/**
 * Finds where each name begins to differ from the others that start the
 * same way, for the `clampFrom` of a `Truncate` in a list.
 * @param {Iterable<string>} names
 * @returns {(name: string) => number} The index where `name` differs, back to the last separator. 0 when it shares less than four letters.
 * @example
 * const start = sharedStart(files.map((file) => file.name));
 * start("statements-september.parquet"); // 11
 */
export function sharedStart(names) {
  /** @type {Map<string, { text: string; count: number }>} */
  const groups = new Map();

  for (const name of new Set(names)) {
    const key = name.slice(0, MIN_SHARED);
    const group = groups.get(key);
    if (!group) {
      groups.set(key, { text: name, count: 1 });
      continue;
    }
    let length = 0;
    while (length < group.text.length && group.text[length] === name[length]) {
      length++;
    }
    group.text = group.text.slice(0, length);
    group.count++;
  }

  return (name) => {
    const group = groups.get(name.slice(0, MIN_SHARED));
    if (!group || group.count < 2 || group.text.length < MIN_SHARED) return 0;
    const word =
      Math.max(...SEPARATORS.map((mark) => group.text.lastIndexOf(mark))) + 1;
    return word >= MIN_SHARED ? word : group.text.length;
  };
}
