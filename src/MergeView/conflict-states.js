// @ts-check

import { isSameLines } from "./merge-texts.js";

/** @typedef {import("./merge-texts.js").MergePart} MergePart */
/** @typedef {import("./conflict-states.js").ConflictState} ConflictState */

/**
 * @param {MergePart} a
 * @param {MergePart} b
 */
const hasSameBase = (a, b) => isSameLines(a.base, b.base);

/**
 * @param {MergePart} a
 * @param {MergePart} b
 */
const isSameConflict = (a, b) =>
  hasSameBase(a, b) &&
  isSameLines(a.current, b.current) &&
  isSameLines(a.incoming, b.incoming);

/**
 * Keeps what was decided when the texts change. Equal conflicts are matched in
 * their order. When their number changed, nobody can tell which is which, so
 * all of them open again.
 * @returns {(parts: ReadonlyArray<MergePart>) => ConflictState[]}
 */
export function createConflictStates() {
  /** @type {ConflictState[]} */
  let states = [];
  let count = 0;

  /**
   * @param {ConflictState[]} next
   * @param {typeof hasSameBase} isMatch
   * @param {boolean} keepsChoice
   */
  const match = (next, isMatch, keepsChoice) => {
    const taken = new Set(next.map(({ id }) => id));
    const left = states.filter(({ id }) => !taken.has(id));
    /** @type {Set<ConflictState>} */
    const done = new Set();
    for (const state of next) {
      if (state.id || done.has(state)) continue;
      const same = next.filter(
        (other) => !other.id && isMatch(other.part, state.part),
      );
      const before = left.filter((other) => isMatch(other.part, state.part));
      same.forEach((other, i) => {
        done.add(other);
        if (same.length !== before.length) return;
        other.id = before[i].id;
        other.isEditing = before[i].isEditing;
        if (keepsChoice) other.choice = before[i].choice;
      });
    }
  };

  return (parts) => {
    /** @type {ConflictState[]} */
    const next = parts
      .filter(({ kind }) => kind === "conflict")
      .map((part) => ({ id: 0, part, choice: undefined, isEditing: false }));
    match(next, isSameConflict, true);
    // What was typed still fits the lines it is for.
    match(next, hasSameBase, false);
    for (const state of next) state.id ||= ++count;
    states = next;
    return next;
  };
}
