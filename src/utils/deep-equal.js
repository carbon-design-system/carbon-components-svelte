// @ts-check

/**
 * Deep equality check for values (nested objects and arrays).
 * @param {*} a - First value to compare
 * @param {*} b - Second value to compare
 * @param {WeakMap<*, Set<*>>} [stack] - WeakMap used to track circular references
 * @returns {boolean} True if values are deeply equal, false otherwise
 */
export function deepEqual(a, b, stack = new WeakMap()) {
  if (a === b) return true;

  if (a == null || b == null) return a === b;

  if (Number.isNaN(a) && Number.isNaN(b)) return true;

  if (typeof a !== typeof b) return false;

  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }

  if (a instanceof RegExp && b instanceof RegExp) {
    return a.source === b.source && a.flags === b.flags;
  }

  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      // Pass the stack to handle nested arrays and prevent infinite recursion.
      if (!deepEqual(a[i], b[i], stack)) return false;
    }
    return true;
  }

  if (typeof a === "object" && typeof b === "object") {
    // `Map`, `Set`, DOM nodes, and class instances keep their state outside
    // own enumerable keys, so walking keys would call two different ones
    // equal. Reference equality was already ruled out above.
    if (!isPlainObject(a) || !isPlainObject(b)) return false;

    const visited = stack.get(a) ?? new Set();
    // Circular reference: this pair is already being compared.
    if (visited.has(b)) return true;
    stack.set(a, visited.add(b));

    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    for (const key of keysA) {
      if (!(key in b) || !deepEqual(a[key], b[key], stack)) return false;
    }

    const symKeysA = Object.getOwnPropertySymbols(a);
    const symKeysB = Object.getOwnPropertySymbols(b);
    if (symKeysA.length !== symKeysB.length) return false;
    for (const key of symKeysA) {
      if (!symKeysB.includes(key) || !deepEqual(a[key], b[key], stack)) {
        return false;
      }
    }

    return true;
  }

  return false;
}

/**
 * @param {object} value
 * @returns {boolean}
 */
function isPlainObject(value) {
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
