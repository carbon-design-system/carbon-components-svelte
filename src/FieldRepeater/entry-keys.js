// @ts-check

/**
 * A key for each entry, by its place. The entries themselves can't be keys:
 * an app may replace one on every keystroke, and its field would lose the focus.
 */
export function createEntryKeys() {
  let count = 0;
  /** @type {string[]} */
  let keys = [];
  const next = () => `entry-${count++}`;

  return {
    /**
     * An outside change adds and removes keys at the end.
     * @param {number} length
     */
    sync(length) {
      keys = keys.slice(0, length);
      while (keys.length < length) keys.push(next());
      return keys;
    },
    /** @param {number} index */
    insert(index) {
      const key = next();
      keys = [...keys.slice(0, index), key, ...keys.slice(index)];
      return key;
    },
    /** @param {number} index */
    remove(index) {
      keys = keys.filter((_, i) => i !== index);
    },
  };
}
