// @ts-check

/** Characters that end a word, so the next one starts a new word. */
const SEPARATORS = /[\s\-_./\\@&:;,|+#()[\]]/;
const SPACES = /\s+/;
const SPLIT = /[\s\-_./\\@&:;,|+#()[\]]+/;
const ACCENTS = /[\u0300-\u036F]/g;
const FINAL_SIGMA = /ς/g;

/** Below any sum of places. */
const EXACT = -1000;
/** Places a typed word is found in, best first. */
const NAME_START = 0;
const WORD_START = 1;
const INSIDE = 2;
/** Added for a word found in `moreText`. */
const MORE = 3;

/** How many similar items to offer. */
const SIMILAR_LIMIT = 5;

/**
 * Drop case and accents. Upper case first: it makes `ß` equal `SS`, and `ς`
 * equal `σ`.
 * @param {string} text
 * @returns {string}
 */
function fold(text) {
  return text
    .normalize("NFD")
    .replace(ACCENTS, "")
    .toUpperCase()
    .toLowerCase()
    .replace(FINAL_SIGMA, "σ");
}

/**
 * The start in `text` of each character of `fold(text)`, and the end of
 * `text`. Folding can change the length: `é` can be two characters, and `ß`
 * becomes two.
 * @param {string} text
 * @returns {number[]}
 */
function foldedStarts(text) {
  /** @type {number[]} */
  const starts = [];
  let index = 0;
  for (const char of text) {
    for (let i = fold(char).length; i > 0; i--) starts.push(index);
    index += char.length;
  }
  starts.push(index);
  return starts;
}

/**
 * The best place of `word` in `text`, or `null`.
 * @param {string} text
 * @param {string} word
 * @returns {{ place: number, index: number } | null}
 */
function findWord(text, word) {
  let index = text.indexOf(word);
  if (index === -1) return null;
  if (index === 0) return { place: NAME_START, index };
  const first = index;
  while (index !== -1) {
    if (SEPARATORS.test(text[index - 1])) return { place: WORD_START, index };
    index = text.indexOf(word, index + 1);
  }
  return { place: INSIDE, index: first };
}

/**
 * How many letters are wrong, missing, extra or swapped between `word` and
 * the start of `text` closest to it. Over `max`, it stops and returns
 * `max + 1`.
 * @param {string} word
 * @param {string} text
 * @param {number} max
 * @returns {number}
 */
export function mistakes(word, text, max) {
  if (text.length < word.length - max) return max + 1;
  const width = Math.min(text.length, word.length + max);
  /** @type {number[]} */
  let beforePrevious = [];
  let previous = Array.from({ length: width + 1 }, (_, i) => i);
  for (let i = 1; i <= word.length; i++) {
    const row = [i];
    let least = i;
    for (let j = 1; j <= width; j++) {
      let cost = Math.min(
        previous[j] + 1,
        row[j - 1] + 1,
        previous[j - 1] + (word[i - 1] === text[j - 1] ? 0 : 1),
      );
      if (
        i > 1 &&
        j > 1 &&
        word[i - 1] === text[j - 2] &&
        word[i - 2] === text[j - 1]
      ) {
        cost = Math.min(cost, beforePrevious[j - 2] + 1);
      }
      row[j] = cost;
      if (cost < least) least = cost;
    }
    if (least > max) return max + 1;
    beforePrevious = previous;
    previous = row;
  }
  return Math.min(...previous);
}

/**
 * The mistakes allowed in a typed word.
 * @param {string} word
 * @returns {number}
 */
function allowedMistakes(word) {
  if (word.length >= 8) return 2;
  return word.length >= 4 ? 1 : 0;
}

/**
 * @typedef {object} Folded
 * @property {string} text
 * @property {string} more
 * @property {string} foldedText
 * @property {string} foldedMore
 */

/**
 * Folding costs more than the search, so each item keeps its result until
 * its text changes.
 * @type {WeakMap<object, Folded>}
 */
const cache = new WeakMap();

/**
 * @param {object} item
 * @param {string} text
 * @param {string} more
 * @returns {Folded}
 */
function foldItem(item, text, more) {
  const known = cache.get(item);
  if (known && known.text === text && known.more === more) return known;
  const folded = {
    text,
    more,
    foldedText: fold(text),
    foldedMore: fold(more),
  };
  cache.set(item, folded);
  return folded;
}

/**
 * @template {object} Item
 * @param {{ item: Item, score: number }[]} hits
 * @returns {Item[]}
 */
function byScore(hits) {
  return hits.sort((a, b) => a.score - b.score).map((hit) => hit.item);
}

/** @type {typeof import("./match-words.js").matchWords} */
export function matchWords(items, query, options = {}) {
  const {
    itemToString = (item) =>
      /** @type {{ text?: unknown }} */ (item).text ??
      /** @type {{ id?: unknown }} */ (item).id,
    moreText = (item) => {
      const { description, group } =
        /** @type {{ description?: string, group?: string }} */ (item);
      return description && group
        ? `${description} ${group}`
        : description || group;
    },
  } = options;

  const typed = fold(query ?? "").trim();
  if (typed === "") return { items: [...items] };
  const words = [...new Set(typed.split(SPACES))];

  /** @param {typeof items[number]} item */
  const read = (item) =>
    foldItem(item, String(itemToString(item) ?? ""), moreText(item) ?? "");

  /** @param {typeof items[number]} item */
  const indices = (item) => {
    const { text, foldedText } = read(item);
    /** @type {Set<number>} */
    const found = new Set();
    /** @type {number[] | undefined} */
    let starts;
    for (const word of words) {
      const hit = findWord(foldedText, word);
      if (!hit) continue;
      starts ??= foldedStarts(text);
      const end = starts[hit.index + word.length];
      for (let i = starts[hit.index]; i < end; i++) found.add(i);
    }
    return [...found].sort((a, b) => a - b);
  };

  const hits = [];
  for (const item of items) {
    const { foldedText, foldedMore } = read(item);
    // The name itself goes first, so Enter picks it.
    let score = foldedText === typed ? EXACT : 0;
    for (const word of words) {
      const hit = findWord(foldedText, word);
      const more = hit ? null : findWord(foldedMore, word);
      if (hit) score += hit.place;
      else if (more) score += MORE + more.place;
      else {
        score = Number.POSITIVE_INFINITY;
        break;
      }
    }
    if (score < Number.POSITIVE_INFINITY) hits.push({ item, score });
  }
  if (hits.length > 0) return { items: byScore(hits), indices };

  // Names share most of their words, so each word is compared once.
  const searches = words.map((word) => ({
    word,
    max: allowedMistakes(word),
    /** @type {Map<string, number>} */
    known: new Map(),
  }));
  const similar = [];
  for (const item of items) {
    const { foldedText } = read(item);
    const parts = foldedText.split(SPLIT);
    let score = 0;
    for (const { word, max, known } of searches) {
      let least = foldedText.includes(word) ? 0 : max + 1;
      for (const part of least === 0 ? [] : parts) {
        let count = known.get(part);
        if (count === undefined) {
          count = mistakes(word, part, max);
          known.set(part, count);
        }
        if (count < least) least = count;
      }
      if (least > max) {
        score = Number.POSITIVE_INFINITY;
        break;
      }
      score += least;
    }
    if (score < Number.POSITIVE_INFINITY) similar.push({ item, score });
  }
  return {
    items: byScore(similar).slice(0, SIMILAR_LIMIT),
    similar: similar.length > 0,
    indices,
  };
}
