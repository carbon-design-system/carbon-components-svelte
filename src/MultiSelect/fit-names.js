// @ts-check

/** The space before "+N", as in the styles. */
const GAP = 8;

/**
 * How many of the names fit on one line of `room` pixels, with a comma
 * between them and "+N" after them when some are left out.
 * @param {ReadonlyArray<string>} names
 * @param {number} room
 * @param {(text: string) => number} measure
 * @param {string} [locale]
 * @returns {number}
 */
export function countFittingNames(names, room, measure, locale) {
  const comma = measure(", ");
  let width = 0;
  let count = 0;
  for (const name of names) {
    width += measure(name) + (count > 0 ? comma : 0);
    const left = names.length - count - 1;
    const more =
      left > 0 ? GAP + measure(`+${left.toLocaleString(locale)}`) : 0;
    if (width + more > room) break;
    count += 1;
  }
  return count;
}
