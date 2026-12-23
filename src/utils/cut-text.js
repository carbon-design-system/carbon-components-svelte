// @ts-check
import { toGraphemes } from "./grapheme-count.js";

/**
 * The highest number from `low` to `high` that `test` accepts, when it
 * accepts every number below that too. `low - 1` when it accepts none.
 * @param {number} low
 * @param {number} high
 * @param {(value: number) => boolean} test
 */
function highest(low, high, test) {
  let from = low - 1;
  let to = high;
  while (from < to) {
    const middle = Math.ceil((from + to) / 2);
    if (test(middle)) from = middle;
    else to = middle - 1;
  }
  return from;
}

/** The fewest letters of a name that say something. */
const MIN_LETTERS = 4;
/** The longest file ending that stays, with its dot. */
const MAX_ENDING = 9;

/**
 * Finds what to hide in `text`, where dots take its place. The start gives
 * way before the part that `from` points at, or before the file ending.
 * @param {string} text
 * @param {(pieces: string[]) => boolean} fits Whether the pieces have room, with dots between them
 * @param {string | number} [from] Where the part that matters begins: an index, or the last of a separator
 * @returns {Array<[start: number, end: number]>} Empty when all of it fits
 */
export function cutText(text, fits, from) {
  if (fits([text])) return [];

  const letters = toGraphemes(text);
  const count = letters.length;
  const offsets = [0];
  for (const letter of letters) {
    offsets.push(offsets[offsets.length - 1] + letter.length);
  }

  /** @param {number} head @param {number} tail */
  const fitsAround = (head, tail) =>
    fits([
      text.slice(0, offsets[head]),
      tail > 0 ? text.slice(offsets[count - tail]) : "",
    ]);

  // A dot or a dash right before the dots reads as one of them.
  /** @param {number} head */
  const trimmed = (head) => {
    let end = offsets[head];
    while (end > 1 && " ._-".includes(text[end - 1])) end--;
    return end;
  };

  /** @returns {Array<[number, number]>} */
  const cutEnd = () => {
    const head = highest(1, count - 1, (value) => fitsAround(value, 0));
    return [[trimmed(Math.max(1, head)), text.length]];
  };

  const place =
    typeof from === "string"
      ? // A separator at the very end has nothing after it.
        text.lastIndexOf(from, text.length - from.length - 1)
      : (from ?? 0);

  if (place > 0 && place < text.length) {
    // Down to a whole letter, so what differs isn't in the hidden part.
    let start = 0;
    while (offsets[start + 1] <= place) start++;
    const tail = count - start;
    const head = highest(0, start - 1, (value) => fitsAround(value, tail));

    if (from === "@") {
      return head >= MIN_LETTERS ? [[trimmed(head), offsets[start]]] : cutEnd();
    }
    if (start > 0) {
      if (head >= 0) return [[trimmed(head), offsets[start]]];
      const kept = highest(1, tail - 1, (value) =>
        fits(["", text.slice(offsets[start], offsets[start + value]), ""]),
      );
      return [
        [0, offsets[start]],
        [offsets[start + Math.max(1, kept)], text.length],
      ];
    }
  }

  const dot = letters.lastIndexOf(".");
  const ending = dot > 0 && count - dot <= MAX_ENDING ? count - dot : 0;
  let tail = ending + MIN_LETTERS;
  let head = highest(0, count - tail - 1, (value) => fitsAround(value, tail));
  if (head < MIN_LETTERS) return cutEnd();

  while (head > tail + 1 && fitsAround(head - 1, tail + 1)) {
    head--;
    tail++;
  }
  while (head + tail + 1 < count && fitsAround(head + 1, tail)) head++;
  return [[trimmed(head), offsets[count - tail]]];
}
