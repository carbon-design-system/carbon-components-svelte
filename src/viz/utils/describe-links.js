// @ts-check
// What a screen reader hears about a chart of links between names.

/** The words, so an app can translate them. */
export const LINK_WORDS = {
  /** @param {number} names @param {number} links @param {string} [locale] */
  size: (names, links, locale) =>
    `${names.toLocaleString(locale)} ${names === 1 ? "name" : "names"}, ${links.toLocaleString(locale)} ${links === 1 ? "link" : "links"}.`,
  /** @param {string} source @param {string} target @param {string} value */
  largest: (source, target, value) =>
    `Largest: ${source} to ${target}, ${value}.`,
  /** @param {string} list */
  from: (list) => `From ${list}`,
  /** @param {string} list */
  to: (list) => `To ${list}`,
  selected: "selected",
};

/**
 * How many names and links there are, and that with the largest link.
 *
 * @param {number} names
 * @param {ReadonlyArray<{ source: string; target: string; value: number }>} links
 * @param {(value: number) => string} write
 * @param {import("./describe-links.d.ts").LinkWords} words
 * @param {string} [locale]
 */
export function describeLinks(names, links, write, words, locale) {
  const size = words.size(names, links.length, locale);
  if (links.length < 2) return { size, summary: size };
  const largest = links.reduce((most, link) =>
    link.value > most.value ? link : most,
  );
  return {
    size,
    summary: `${size} ${words.largest(largest.source, largest.target, write(largest.value))}`,
  };
}

/**
 * A name with its amount, and what it is linked to, the largest first.
 *
 * @param {{ name: string; value: number; isSelected: boolean }} node
 * @param {ReadonlyArray<{ source: string; target: string; value: number }>} links
 * @param {(value: number) => string} write
 * @param {import("./describe-links.d.ts").LinkWords} words
 */
export function describeEnds({ name, value, isSelected }, links, write, words) {
  /** @param {"source" | "target"} own @param {"source" | "target"} other */
  const list = (own, other) =>
    links
      .filter((link) => link[own] === name)
      .sort((a, b) => b.value - a.value)
      .map((link) => `${link[other]} ${write(link.value)}`)
      .join(", ");
  const from = list("target", "source");
  const to = list("source", "target");
  return [
    `${name}: ${write(value)}${isSelected ? `, ${words.selected}` : ""}`,
    ...(from ? [words.from(from)] : []),
    ...(to ? [words.to(to)] : []),
  ].join(". ");
}
