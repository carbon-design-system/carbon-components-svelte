// @ts-check

/**
 * @typedef {import("./text-anchor.js").TextAnchor} TextAnchor
 * @typedef {import("./text-anchor.js").TextAnchorPlace} TextAnchorPlace
 * @typedef {{ start: number; end: number }} TextRange
 */

const CONTEXT_LENGTH = 32;
/** Less than this around a quote says nothing about it. */
const MIN_CONTEXT = 8;
/** The share of what stood around a quote that can have changed. */
const MAX_CONTEXT_CHANGE = 0.4;
/** The share of a sentence that can have changed, in the same place. */
const MAX_SENTENCE_CHANGE = 0.5;
const SENTENCE_START = /(?:^|[.!?\u3002\uFF01\uFF1F:\n])\s*$/;
const SENTENCE_END = /[.!?\u3002\uFF01\uFF1F]$/;
const SENTENCE_END_AFTER = /^(?:$|[.!?\u3002\uFF01\uFF1F\n])/;
/** The share of the characters that can have changed. */
const MAX_CHANGE = 0.3;
/** Shorter words are only found by what stands around them. */
const MIN_LENGTH = 4;
/** Of a longer quote, only the two ends are compared. */
const LONG_QUOTE = 240;
const LONG_QUOTE_END = 120;
/** How far around the old place is searched first. */
const NEAR = 800;
/** Bounds the time of a search through the whole text. */
const MAX_STEPS = 6_000_000;
const SPACE = /\s/;
const WORD = /[\p{L}\p{N}\p{M}]/u;

/**
 * @param {string} text
 * @param {number} start
 * @param {number} end
 * @returns {TextAnchor}
 */
export function createTextAnchor(text, start, end) {
  return {
    range: { start, end },
    quote: text.slice(start, end),
    prefix: text.slice(Math.max(0, start - CONTEXT_LENGTH), start),
    suffix: text.slice(end, end + CONTEXT_LENGTH),
  };
}

/**
 * @param {string} text
 * @param {TextAnchor} anchor
 * @returns {TextAnchorPlace}
 */
export function findTextAnchor(text, anchor) {
  const { quote } = anchor;
  if (!quote) return toGone(text, anchor);

  const exact = findQuote(text, anchor);
  if (exact?.isSure)
    return {
      start: exact.start,
      end: exact.start + quote.length,
      status: "found",
    };

  // What stood around the words is still there, without them. The same words
  // elsewhere are other ones.
  const between = findBetween(text, anchor);
  if (between)
    return isSameThing(text, between, anchor)
      ? { ...toWords(text, between, anchor), status: "changed" }
      : { start: between.start, end: between.start, status: "gone" };

  if (exact && isLikely(text, anchor, exact.start, exact.start + quote.length))
    return {
      start: exact.start,
      end: exact.start + quote.length,
      status: "found",
    };
  const similar = findSimilar(text, quote, anchor.range.start);
  if (similar && isLikely(text, anchor, similar.start, similar.end))
    return { ...toWords(text, similar, anchor), status: "changed" };
  return toGone(text, anchor);
}

/**
 * What stood before the words, or after them, tells where they were.
 * @param {string} text
 * @param {TextAnchor} anchor
 * @returns {TextAnchorPlace}
 */
function toGone(text, { prefix = "", suffix = "", range }) {
  const before = prefix.trimEnd();
  const after = suffix.trimStart();
  const beforeAt =
    before.length < MIN_CONTEXT ? -1 : findNearest(text, before, range.start);
  const afterAt =
    after.length < MIN_CONTEXT ? -1 : findNearest(text, after, range.start);
  const start =
    beforeAt === -1
      ? afterAt === -1
        ? Math.min(range.start, text.length)
        : afterAt
      : beforeAt + before.length;
  return {
    start,
    end: start,
    status: "gone",
    isGuess: beforeAt === -1 && afterAt === -1,
  };
}

/**
 * @param {string} text
 * @param {string} words
 * @param {number} around
 */
function findNearest(text, words, around) {
  const after = text.indexOf(words, around);
  const before = text.lastIndexOf(words, around);
  return after === -1 || (before !== -1 && around - before < after - around)
    ? before
    : after;
}

/**
 * The quote can stand in the text more than once. What stands around it
 * decides, then how near it is to its old place.
 * @param {string} text
 * @param {TextAnchor} anchor
 * @returns {{ start: number; isSure: boolean } | null}
 */
function findQuote(text, { quote, prefix = "", suffix = "", range }) {
  let best = -1;
  let bestContext = -1;
  let bestDistance = 0;
  for (
    let at = text.indexOf(quote);
    at !== -1;
    at = text.indexOf(quote, at + 1)
  ) {
    const end = at + quote.length;
    let context = 0;
    for (let i = 1; i <= prefix.length && text[at - i] === prefix.at(-i); i++)
      context++;
    for (let i = 0; i < suffix.length && text[end + i] === suffix[i]; i++)
      context++;
    const distance = Math.abs(at - range.start);
    if (
      context > bestContext ||
      (context === bestContext && distance < bestDistance)
    ) {
      best = at;
      bestContext = context;
      bestDistance = distance;
    }
  }
  if (best === -1) return null;
  return {
    start: best,
    isSure: bestContext === prefix.length + suffix.length,
  };
}

/**
 * Whether words found without all that stood around them are the ones that
 * were meant. A short quote needs part of it, such as "thirty days", which
 * can stand in every section.
 * @param {string} text
 * @param {TextAnchor} anchor
 * @param {number} start
 * @param {number} end
 */
function isLikely(
  text,
  { quote, prefix = "", suffix = "", range },
  start,
  end,
) {
  if (prefix.length + suffix.length < MIN_CONTEXT) return true;
  if (quote.length >= CONTEXT_LENGTH && Math.abs(start - range.start) <= NEAR)
    return true;
  return (
    isAlike(prefix, text.slice(Math.max(0, start - prefix.length), start)) ||
    isAlike(suffix, text.slice(end, end + suffix.length))
  );
}

/**
 * @param {string} before
 * @param {string} after
 */
function isAlike(before, after) {
  return (
    before.length >= MIN_CONTEXT &&
    getDistance(before, after) <= before.length * MAX_CONTEXT_CHANGE
  );
}

/**
 * The number of characters to change, add or take out (Levenshtein).
 * @param {string} before
 * @param {string} after
 */
function getDistance(before, after) {
  let costs = Array.from({ length: before.length + 1 }, (_, i) => i);
  for (let at = 0; at < after.length; at++) {
    const next = [at + 1];
    for (let i = 1; i <= before.length; i++)
      next[i] = Math.min(
        costs[i - 1] + (before[i - 1] === after[at] ? 0 : 1),
        costs[i] + 1,
        next[i - 1] + 1,
      );
    costs = next;
  }
  return costs[before.length];
}

/**
 * @param {string} text
 * @param {string} quote
 * @param {number} around
 * @returns {TextRange | null}
 */
function findSimilar(text, quote, around) {
  if (quote.length < MIN_LENGTH) return null;
  if (quote.length <= LONG_QUOTE) return search(text, quote, around);
  const head = search(text, quote.slice(0, LONG_QUOTE_END), around);
  if (!head) return null;
  const tail = search(
    text,
    quote.slice(-LONG_QUOTE_END),
    head.start + quote.length - LONG_QUOTE_END,
  );
  if (!tail) return null;
  const length = tail.end - head.start;
  return length > quote.length * 0.5 && length < quote.length * 1.5
    ? { start: head.start, end: tail.end }
    : null;
}

/**
 * @param {string} text
 * @param {string} pattern
 * @param {number} around
 */
function search(text, pattern, around) {
  const reach = Math.max(NEAR, pattern.length);
  const from = Math.max(0, around - reach);
  const to = Math.min(text.length, around + pattern.length + reach);
  const near = searchIn(text, from, to, pattern, around);
  if (near || text.length * pattern.length > MAX_STEPS) return near;
  return searchIn(text, 0, text.length, pattern, around);
}

/**
 * Finds the part of the text with the fewest changed characters (Sellers'
 * algorithm).
 * @param {string} text
 * @param {number} from
 * @param {number} to
 * @param {string} pattern
 * @param {number} around
 * @returns {TextRange | null}
 */
function searchIn(text, from, to, pattern, around) {
  const { length } = pattern;
  let costs = Int32Array.from({ length: length + 1 }, (_, i) => i);
  let starts = new Int32Array(length + 1).fill(from);
  let nextCosts = new Int32Array(length + 1);
  let nextStarts = new Int32Array(length + 1);
  let bestCost = Math.floor(length * MAX_CHANGE) + 1;
  /** @type {TextRange | null} */
  let best = null;
  for (let at = from; at < to; at++) {
    const code = text.charCodeAt(at);
    nextStarts[0] = at + 1;
    for (let i = 1; i <= length; i++) {
      let cost = costs[i - 1] + (pattern.charCodeAt(i - 1) === code ? 0 : 1);
      let start = starts[i - 1];
      if (costs[i] + 1 < cost) {
        cost = costs[i] + 1;
        start = starts[i];
      }
      if (nextCosts[i - 1] + 1 < cost) {
        cost = nextCosts[i - 1] + 1;
        start = nextStarts[i - 1];
      }
      nextCosts[i] = cost;
      nextStarts[i] = start;
    }
    const cost = nextCosts[length];
    const start = nextStarts[length];
    if (
      cost < bestCost ||
      (best &&
        cost === bestCost &&
        Math.abs(start - around) < Math.abs(best.start - around))
    ) {
      bestCost = cost;
      best = { start, end: at + 1 };
    }
    [costs, nextCosts] = [nextCosts, costs];
    [starts, nextStarts] = [nextStarts, starts];
  }
  return best;
}

/**
 * What stands now between the words that were before and after the quote.
 * Empty when the quote was taken out.
 * @param {string} text
 * @param {TextAnchor} anchor
 * @returns {TextRange | null}
 */
function findBetween(text, { quote, prefix = "", suffix = "", range }) {
  // One space is left where there was one on each side of the quote.
  const before = prefix.trimEnd();
  const after = suffix.trimStart();
  if (Math.min(before.length, after.length) < MIN_CONTEXT) return null;
  /** @type {TextRange | null} */
  let best = null;
  for (
    let at = text.indexOf(before);
    at !== -1;
    at = text.indexOf(before, at + 1)
  ) {
    const start = at + before.length;
    const end = text.indexOf(after, start);
    if (end === -1) break;
    if (
      end - start <= quote.length * 2 + CONTEXT_LENGTH &&
      (!best ||
        Math.abs(start - range.start) < Math.abs(best.start - range.start))
    )
      best = { start, end };
  }
  return best;
}

/**
 * Whether other words in the place of the quote are still about what it was
 * about, such as "sixty" for "thirty". A few words are. A sentence, or more,
 * has to be similar.
 * @param {string} text
 * @param {TextRange} range
 * @param {TextAnchor} anchor
 */
function isSameThing(
  text,
  { start, end },
  { quote, prefix = "", suffix = "" },
) {
  const words = text.slice(start, end).trim();
  if (!words) return false;
  const isSentence =
    SENTENCE_START.test(prefix) &&
    (SENTENCE_END.test(quote) || SENTENCE_END_AFTER.test(suffix));
  if (!isSentence && Math.max(quote.length, words.length) <= CONTEXT_LENGTH)
    return true;
  if (quote.length > LONG_QUOTE) {
    const similar = findSimilar(text, quote, start);
    return similar !== null && similar.start < end && similar.end > start;
  }
  return (
    getDistance(quote, words) <=
    Math.max(quote.length, words.length) * MAX_SENTENCE_CHANGE
  );
}

/**
 * A quote of whole words is one after a change too.
 * @param {string} text
 * @param {TextRange} range
 * @param {TextAnchor} anchor
 */
function toWords(text, { start, end }, { quote, prefix = "", suffix = "" }) {
  const isWord = (/** @type {string | undefined} */ character) =>
    character !== undefined && WORD.test(character);
  let from = start;
  let to = end;
  while (from < to && SPACE.test(text[from])) from++;
  while (to > from && SPACE.test(text[to - 1])) to--;
  if (isWord(quote[0]) && !isWord(prefix.at(-1)))
    while (isWord(text[from]) && isWord(text[from - 1])) from--;
  if (isWord(quote.at(-1)) && !isWord(suffix[0]))
    while (isWord(text[to - 1]) && isWord(text[to])) to++;
  return { start: from, end: to };
}
