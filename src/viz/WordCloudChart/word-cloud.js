// @ts-check

/** How much smaller the words get each time one has no room. */
const SHRINK = 0.92;
/** How long a step along the spiral is, in pixels. */
const STEP = 8;
/** How far the spiral goes out in one radian, in pixels. */
const PITCH = 1.5;
/** The height of a word, by its font size. */
const LINE = 1.1;
/** Around each word, in pixels. */
const PADDING = 2;
/** Beside a word, by the font size of the larger one. Less reads as a space. */
const ASIDE = 0.6;
/** How far from a word the pointer still takes it, in pixels. */
const REACH = 6;

/**
 * Add up the rows of each word, the largest first. A word has the group of
 * its first row.
 *
 * @template T
 * @param {ReadonlyArray<T>} rows
 * @param {import("./word-cloud.d.ts").ReadWords<T>} read
 * @returns {import("./word-cloud.d.ts").CloudWord<T>[]}
 */
export function sumWords(rows, { word, value, group }) {
  /** @type {Map<string, import("./word-cloud.d.ts").CloudWord<T>>} */
  const words = new Map();
  rows.forEach((row, i) => {
    const text = String(word(row, i) ?? "");
    const amount = Number(value(row, i));
    if (!text || !Number.isFinite(amount) || amount <= 0) return;
    const entry = words.get(text);
    if (entry) {
      entry.value += amount;
      entry.rows.push(row);
    } else {
      words.set(text, {
        text,
        value: amount,
        group: group ? String(group(row, i) ?? "") : "",
        rows: [row],
      });
    }
  });
  return [...words.values()].sort((a, b) => b.value - a.value);
}

/**
 * Give each word a place, the largest in the middle and the others around it.
 * The area of a word goes with its value. When one has no room, all are drawn
 * smaller. At half of the size, the smallest are left out instead, so that the
 * differences stay in sight. Without any, the words get as small as `minSize`.
 *
 * @param {ReadonlyArray<{ text: string; value: number }>} words The largest first.
 * @param {import("./word-cloud.d.ts").CloudOptions} options
 * @returns {import("./word-cloud.d.ts").PlacedWord[]}
 */
export function layoutWords(
  words,
  { width, height, minSize, maxSize, widthOf },
) {
  const room = width - 2 * PADDING;
  // One that is too wide at any size must not take the smaller ones with it.
  const shown = words
    .map(({ text, value }, index) => ({
      index,
      root: Math.sqrt(value),
      em: widthOf(text),
    }))
    .filter(({ em }) => em * minSize <= room);
  if (shown.length === 0) return [];
  const parts = shown.map(({ root }) => root / shown[0].root);
  // The size of the largest word at which the wide ones fit too.
  const widest = shown.reduce(
    (size, { em }, i) => Math.min(size, room / em / parts[i]),
    Math.max(minSize, maxSize),
  );
  const least = Math.max(
    minSize,
    minSize + (widest / 2 - minSize) * (1 - parts[parts.length - 1]),
  );

  /** @type {import("./word-cloud.d.ts").PlacedWord[]} */
  let best = [];
  for (let size = widest; ; size = Math.max(least, size * SHRINK)) {
    best = place(
      shown.map(({ index, em }, i) => ({
        index,
        em,
        size: Math.floor(Math.max(minSize, size * parts[i])),
      })),
      width,
      height,
    );
    if (best.length === shown.length || size <= least) return best;
  }
}

/**
 * Along a spiral from the middle, each word takes the first place where it
 * covers no other. It stops at the first one that has none.
 *
 * @param {ReadonlyArray<{ index: number; em: number; size: number }>} words
 * @param {number} width
 * @param {number} height
 */
function place(words, width, height) {
  // As wide as the plot, or the words would be a circle in its middle.
  const stretch = Math.max(1, Math.min(width / height, 2));
  const reach = Math.hypot(width, height) / 2;
  /** @type {import("./word-cloud.d.ts").PlacedWord[]} */
  const placed = [];
  for (const { index, em, size } of words) {
    const halfWidth = (em * size) / 2 + PADDING;
    const halfHeight = (size * LINE) / 2 + PADDING;
    const spot = findSpot(
      placed,
      { width, height, stretch, reach },
      { size, halfWidth, halfHeight },
    );
    if (!spot) break;
    placed.push({ index, size, ...spot, halfWidth, halfHeight });
  }
  return placed;
}

/**
 * @param {ReadonlyArray<import("./word-cloud.d.ts").PlacedWord>} placed
 * @param {{ width: number; height: number; stretch: number; reach: number }} plot
 * @param {{ size: number; halfWidth: number; halfHeight: number }} word
 */
function findSpot(
  placed,
  { width, height, stretch, reach },
  { size, halfWidth, halfHeight },
) {
  let last = 0;
  /** @param {number} x @param {number} y */
  const covers = (x, y) => {
    // Most often it's the one that was in the way a step before.
    for (let i = 0; i < placed.length; i++) {
      const at = (last + i) % placed.length;
      const other = placed[at];
      if (
        Math.abs(x - other.x) <
          halfWidth +
            other.halfWidth +
            Math.max(0, ASIDE * Math.max(size, other.size) - 2 * PADDING) &&
        Math.abs(y - other.y) < halfHeight + other.halfHeight
      ) {
        last = at;
        return true;
      }
    }
    return false;
  };
  for (let angle = 0, radius = 0; radius <= reach; radius = PITCH * angle) {
    const x = width / 2 + radius * Math.cos(angle) * stretch;
    const y = height / 2 + radius * Math.sin(angle);
    angle += radius > STEP ? STEP / radius : 0.5;
    if (
      x >= halfWidth &&
      x <= width - halfWidth &&
      y >= halfHeight &&
      y <= height - halfHeight &&
      !covers(x, y)
    ) {
      return { x, y };
    }
  }
  return null;
}

/**
 * The word under the pointer, or the nearest one if it is close.
 *
 * @param {ReadonlyArray<import("./word-cloud.d.ts").PlacedWord>} words
 * @param {number} x
 * @param {number} y
 */
export function wordAt(words, x, y) {
  let found = -1;
  let least = REACH;
  words.forEach((word, i) => {
    const distance = Math.max(
      Math.abs(x - word.x) - word.halfWidth,
      Math.abs(y - word.y) - word.halfHeight,
      0,
    );
    if (distance < least) {
      least = distance;
      found = i;
    }
  });
  return found;
}
