// @ts-check
// What a screen reader hears about a word cloud.

/** How many words the summary names. */
const NAMED = 3;

/** The words, so an app can translate them. */
export const CLOUD_WORDS = {
  /** @param {number} words @param {string} [locale] */
  size: (words, locale) =>
    `${words.toLocaleString(locale)} ${words === 1 ? "word" : "words"}.`,
  /** @param {ReadonlyArray<{ text: string; value: string }>} words */
  largest: (words) =>
    `Largest: ${words.map(({ text, value }) => `${text} ${value}`).join(", ")}.`,
  selected: "selected",
};

/**
 * How many words there are, and that with the largest and with how many have no
 * room.
 *
 * @param {ReadonlyArray<{ text: string; value: number }>} all The largest first.
 * @param {string} leftOut
 * @param {(value: number) => string} write
 * @param {import("./describe-words.d.ts").CloudWords} words
 * @param {string} [locale]
 */
export function describeWords(all, leftOut, write, words, locale) {
  const size = words.size(all.length, locale);
  const largest = all
    .slice(0, NAMED)
    .map(({ text, value }) => ({ text, value: write(value) }));
  return {
    size,
    summary: [
      size,
      ...(all.length > 1 ? [words.largest(largest)] : []),
      ...(leftOut ? [`${leftOut}.`] : []),
    ].join(" "),
  };
}
