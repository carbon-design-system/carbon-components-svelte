// @ts-check
import { fitLabel } from "../Chart/label-layout.js";

/**
 * The width of a name in two lines, broken where they are as even as can be.
 * @param {string} name
 * @param {(text: string) => number} widthOf
 */
export function widthInTwo(name, widthOf) {
  const words = name.split(" ");
  return Math.min(
    ...words.map((_, i) =>
      Math.max(
        widthOf(words.slice(0, i + 1).join(" ")),
        widthOf(words.slice(i + 1).join(" ")),
      ),
    ),
  );
}

/**
 * A name in one line or, where that is too long, in two. The last one is cut
 * when it doesn't fit either.
 *
 * @param {string} name
 * @param {number} room
 * @param {(text: string) => number} widthOf
 */
export function breakName(name, room, widthOf) {
  if (widthOf(name) <= room) return [name];
  const words = name.split(" ");
  let first = words.length - 1;
  while (first > 0 && widthOf(words.slice(0, first).join(" ")) > room) first--;
  if (first === 0) return [fitLabel(name, room, widthOf)];
  return [
    words.slice(0, first).join(" "),
    fitLabel(words.slice(first).join(" "), room, widthOf),
  ];
}
