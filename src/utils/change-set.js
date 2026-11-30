// @ts-check

import { writable } from "svelte/store";
import { deepEqual } from "./deep-equal.js";

/**
 * @typedef {Record<string, unknown>} Values
 * @typedef {import("./change-set.d.ts").ChangeSetState<Values>} State
 * @typedef {import("./change-set.d.ts").ChangeSetOptions} ChangeSetOptions
 * @typedef {import("./change-set.d.ts").ChangeSet<Values>} ChangeSet
 */

const hasOwn = Object.prototype.hasOwnProperty;

/**
 * Copy arrays, plain objects and `Date`s, so a later edit to the consumer's
 * value can't move the baseline. Anything else is kept by reference, as
 * `deepEqual` compares it by identity.
 * @param {unknown} value
 * @returns {unknown}
 */
function clone(value) {
  if (Array.isArray(value)) return value.map(clone);
  if (value instanceof Date) return new Date(value.getTime());
  if (value !== null && typeof value === "object") {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) return value;
    /** @type {Values} */
    const copy = {};
    for (const key of Object.keys(value)) {
      copy[key] = clone(/** @type {Values} */ (value)[key]);
    }
    return copy;
  }
  return value;
}

/**
 * Track which keys of a record differ from a baseline, such as the fields of
 * a form against the values it loaded with. Pure and SSR-safe: it touches no
 * DOM, only `svelte/store`.
 *
 * A value set back to its original is not a change, so `count` drops again.
 * The baseline and every value are copied on the way in, so the consumer's
 * objects are never changed and never move the baseline.
 *
 * @param {Values} initial
 * @param {ChangeSetOptions} [options]
 * @returns {ChangeSet}
 */
export function createChangeSet(initial, options = {}) {
  const equal = options.equal ?? deepEqual;

  let original = /** @type {Values} */ (clone(initial ?? {}));
  let values = /** @type {Values} */ (clone(original));
  /** @type {Set<string>} */
  let changed = new Set();

  const store = writable(snapshot());

  /** @returns {State} */
  function snapshot() {
    /** @type {Values} */
    const patch = {};
    for (const key of changed) patch[key] = values[key];
    return {
      count: changed.size,
      keys: new Set(changed),
      original,
      values,
      patch,
    };
  }

  /**
   * Apply `next` to a copy of `values`, so a snapshot already handed out
   * never changes under its reader.
   * @param {Values} next
   */
  function apply(next) {
    /** @type {Values | null} */
    let draft = null;
    for (const key of Object.keys(next)) {
      const value = next[key];
      if (hasOwn.call(values, key) && equal(values[key], value)) continue;
      draft ??= { ...values };
      draft[key] = clone(value);
      const differs = hasOwn.call(original, key)
        ? !equal(original[key], value)
        : value !== undefined;
      if (differs) changed.add(key);
      else changed.delete(key);
    }
    if (!draft) return;
    values = draft;
    store.set(snapshot());
  }

  /**
   * @param {string} key
   * @param {unknown} value
   */
  function set(key, value) {
    apply({ [key]: value });
  }

  /** @param {Values} next */
  function update(next) {
    apply(next);
  }

  /** @param {string} [key] */
  function discard(key) {
    if (key === undefined) {
      if (changed.size === 0) return;
      values = /** @type {Values} */ (clone(original));
      changed = new Set();
    } else {
      if (!changed.has(key)) return;
      values = { ...values };
      if (hasOwn.call(original, key)) values[key] = clone(original[key]);
      else delete values[key];
      changed.delete(key);
    }
    store.set(snapshot());
  }

  function commit() {
    if (changed.size === 0) return;
    original = /** @type {Values} */ (clone(values));
    changed = new Set();
    store.set(snapshot());
  }

  /** @param {string} key */
  function isChanged(key) {
    return changed.has(key);
  }

  /** @param {string} key */
  function originalOf(key) {
    return original[key];
  }

  return {
    subscribe: store.subscribe,
    set,
    update,
    discard,
    commit,
    isChanged,
    originalOf,
  };
}
