// @ts-check

/**
 * @typedef {{ open: boolean, errors: number }} EntryState
 */

/** Which entries are open, by their key. */
export function createEntryStates() {
  /** @type {Map<string, EntryState>} */
  let states = new Map();

  return {
    /**
     * An entry opens when it gets its first error. The user can close it.
     * @param {ReadonlyArray<string>} keys
     * @param {ReadonlyArray<number>} counts The errors of each entry.
     */
    sync(keys, counts) {
      states = new Map(
        keys.map((key, index) => {
          const errors = counts[index] ?? 0;
          const was = states.get(key) ?? {
            open: keys.length === 1,
            errors: 0,
          };
          const open = was.open || (errors > 0 && was.errors === 0);
          return [key, { open, errors }];
        }),
      );
      return states;
    },
    /** @param {string} key */
    get(key) {
      return states.get(key);
    },
    /**
     * @param {string} key
     * @param {boolean} open
     * @param {number} [errors]
     */
    set(key, open, errors = states.get(key)?.errors ?? 0) {
      states = new Map(states).set(key, { open, errors });
      return states;
    },
  };
}
