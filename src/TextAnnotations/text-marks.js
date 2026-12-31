// @ts-check
/**
 * @typedef {import("./text-marks.js").TextMark} TextMark
 * @typedef {import("./text-marks.js").TextMarkSegment} TextMarkSegment
 */

/**
 * @param {ReadonlyArray<TextMark>} marks
 * @param {TextMark | null} [active]
 * @returns {TextMarkSegment[]}
 */
export function toSegments(marks, active = null) {
  /** @type {Map<number, number>} */
  const changes = new Map();
  for (const { start, end } of marks) {
    changes.set(start, (changes.get(start) ?? 0) + 1);
    changes.set(end, (changes.get(end) ?? 0) - 1);
  }
  for (const at of active ? [active.start, active.end] : [])
    changes.set(at, changes.get(at) ?? 0);

  /** @type {TextMarkSegment[]} */
  const segments = [];
  const offsets = [...changes.keys()].sort((a, b) => a - b);
  let depth = 0;
  offsets.forEach((start, i) => {
    depth += changes.get(start) ?? 0;
    const end = offsets[i + 1];
    if (end === undefined) return;
    const isActive = active && start >= active.start && end <= active.end;
    if (!isActive && depth === 0) return;
    const kind = isActive ? "active" : depth > 1 ? "shared" : "open";
    const last = segments.at(-1);
    if (last?.kind === kind && last.end === start) last.end = end;
    else segments.push({ start, end, kind });
  });
  return segments;
}

/** The names are shared by every instance on the page. */
export function createTextMarks() {
  /** @type {Array<{ name: string; range: Range }>} */
  let owned = [];

  function clear() {
    for (const { name, range } of owned) {
      const registered = CSS.highlights.get(name);
      registered?.delete(range);
      if (registered?.size === 0) CSS.highlights.delete(name);
    }
    owned = [];
  }

  return {
    /**
     * @param {ReadonlyArray<TextMarkSegment>} segments
     * @param {(start: number, end: number) => Range | null} toRange
     */
    paint(segments, toRange) {
      if (typeof CSS === "undefined" || !("highlights" in CSS)) return;
      clear();
      for (const { start, end, kind } of segments) {
        // A live range follows its words until the text is read again.
        const range = toRange(start, end);
        if (!range) continue;
        const name = `ccs-annotation-${kind}`;
        let registered = CSS.highlights.get(name);
        if (!registered) {
          registered = new Highlight();
          CSS.highlights.set(name, registered);
        }
        registered.add(range);
        owned.push({ name, range });
      }
    },
    clear,
  };
}
