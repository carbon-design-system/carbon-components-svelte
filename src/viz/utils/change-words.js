// @ts-check
import { SUMMARY_WORDS } from "./describe.js";

const NOTHING = () => "";

/** @type {Pick<import("./describe.d.ts").SummaryWords, "highest" | "lowest">} */
const WORDS = {
  highest: (value, at) => `Largest rise: ${value}, ${at}.`,
  lowest: (value, at) => `Largest fall: ${value}, ${at}.`,
};

/**
 * The words of a chart that shows changes: how many there are, then the
 * largest rise and the largest fall. The rest of a summary speaks of single
 * values, such as the highest total.
 *
 * @param {ReadonlyArray<{ name: string; change: number }>} changes
 * @param {{ write: (value: number) => string; words: Partial<import("./describe.d.ts").SummaryWords> & Pick<import("./describe.d.ts").SummaryWords, "size"> }} options
 * @returns {import("./describe.d.ts").SummaryWords}
 */
export function changeWords(changes, { write, words }) {
  const say = { ...SUMMARY_WORDS, ...WORDS, ...words };
  let rise = { name: "", change: 0 };
  let fall = rise;
  for (const entry of changes) {
    if (entry.change > rise.change) rise = entry;
    if (entry.change < fall.change) fall = entry;
  }
  return {
    size: (...args) =>
      [
        say.size(...args),
        rise.change > 0 && say.highest(write(rise.change), rise.name),
        fall.change < 0 && say.lowest(write(-fall.change), fall.name),
      ]
        .filter(Boolean)
        .join(" "),
    change: NOTHING,
    highest: NOTHING,
    lowest: NOTHING,
    largest: NOTHING,
    rose: NOTHING,
    limit: say.limit,
  };
}
