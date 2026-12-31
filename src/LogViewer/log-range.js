// @ts-check

/**
 * @returns {import("./log-range.js").LogRange}
 */
export function createLogRange() {
  /** @type {import("./log-range.js").LogSelection | null} */
  let known = null;
  /**
   * The older end, once both ends were in the log.
   * @type {string | number | undefined}
   */
  let older;

  return {
    find(items, selection) {
      if (!sameSelection(selection, known)) older = undefined;
      known = selection;
      if (!selection) return null;
      const { from, to } = selection;
      const start = items.findIndex((item) => item.id === from);
      const end =
        from === to ? start : items.findIndex((item) => item.id === to);
      const last = Math.max(start, end);
      if (last === -1) return null;
      if (start !== -1 && end !== -1) {
        older = start <= end ? from : to;
        return [Math.min(start, end), last];
      }
      // Its oldest lines were dropped, so the rest of it is what is left.
      if (older !== undefined && older === (start === -1 ? from : to)) {
        return [0, last];
      }
      return [last, last];
    },
    reset() {
      older = undefined;
    },
  };
}

/**
 * @param {import("./log-range.js").LogSelection | null} a
 * @param {import("./log-range.js").LogSelection | null} b
 */
export const sameSelection = (a, b) => a?.from === b?.from && a?.to === b?.to;
