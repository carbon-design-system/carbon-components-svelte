import {
  layoutWords,
  sumWords,
  wordAt,
} from "../../../src/viz/WordCloudChart/word-cloud.js";

const list = (count: number, text = "word") =>
  Array.from({ length: count }, (_, i) => ({
    text: `${text} ${i}`,
    value: 1000 / (i + 1),
  }));
const options = {
  width: 400,
  height: 300,
  minSize: 12,
  maxSize: 56,
  widthOf: (text: string) => text.length * 0.55,
};

describe("sumWords", () => {
  test("adds up the rows of a word, the largest first", () => {
    const rows = [
      { word: "late", count: 2, tone: "Bad" },
      { word: "fast", count: 4, tone: "Good" },
      { word: "late", count: 3, tone: "Other" },
      { word: "none", count: 0, tone: "Bad" },
      { word: "", count: 9, tone: "Bad" },
    ];
    expect(
      sumWords(rows, {
        word: (row) => row.word,
        value: (row) => row.count,
        group: (row) => row.tone,
      }),
    ).toEqual([
      { text: "late", value: 5, group: "Bad", rows: [rows[0], rows[2]] },
      { text: "fast", value: 4, group: "Good", rows: [rows[1]] },
    ]);
  });
});

describe("layoutWords", () => {
  test("keeps all words in the plot and off each other", () => {
    const placed = layoutWords(list(40), options);

    expect(placed).toHaveLength(40);
    placed.forEach((word, i) => {
      expect(word.x - word.halfWidth).toBeGreaterThanOrEqual(0);
      expect(word.x + word.halfWidth).toBeLessThanOrEqual(400);
      expect(word.y - word.halfHeight).toBeGreaterThanOrEqual(0);
      expect(word.y + word.halfHeight).toBeLessThanOrEqual(300);
      for (const other of placed.slice(0, i)) {
        expect(
          Math.abs(word.x - other.x) >= word.halfWidth + other.halfWidth ||
            Math.abs(word.y - other.y) >= word.halfHeight + other.halfHeight,
        ).toBe(true);
      }
    });
  });

  test("leaves more than a space between two words of a line", () => {
    const placed = layoutWords(list(40), options);
    const inked = (word: (typeof placed)[number]) => word.halfWidth - 2;
    let beside = 0;
    placed.forEach((word, i) => {
      for (const other of placed.slice(0, i)) {
        const apart = Math.abs(word.y - other.y);
        if (apart >= word.halfHeight + other.halfHeight) continue;
        beside++;
        expect(
          Math.abs(word.x - other.x) - inked(word) - inked(other),
        ).toBeGreaterThanOrEqual(0.6 * Math.max(word.size, other.size) - 1e-6);
      }
    });
    expect(beside).toBeGreaterThan(0);
  });

  test("draws two words of nearly the same value at nearly the same size", () => {
    const placed = layoutWords(
      [
        { text: "late", value: 100 },
        { text: "fast", value: 96 },
        { text: "rare", value: 1 },
      ],
      options,
    );
    expect(placed.map(({ size }) => size)).toEqual([56, 54, 12]);
  });

  test("draws all words smaller before it leaves one out", () => {
    const words = list(16);
    expect(layoutWords(words, options)[0].size).toBe(56);

    const tight = layoutWords(words, { ...options, height: 140 });
    expect(tight).toHaveLength(16);
    expect(tight[0].size).toBeLessThan(56);
  });

  test("leaves out the smallest at half of the size", () => {
    const words = list(100);
    const placed = layoutWords(words, { ...options, height: 120 });

    // A tenth of the way from the half to `minSize`, as the smallest root is
    // a tenth of the largest.
    expect(placed[0].size).toBe(26);
    expect(placed.length).toBeLessThan(100);
    expect(placed.map(({ index }) => index)).toEqual(placed.map((_, i) => i));
  });

  test("draws words of one value as small as `minSize` before it leaves one out", () => {
    const words = list(28).map(({ text }) => ({ text, value: 5 }));
    const placed = layoutWords(words, { ...options, height: 200 });

    expect(placed).toHaveLength(28);
    expect(placed[0].size).toBeLessThan(28);
  });

  test("a word too wide for the plot doesn't take the others with it", () => {
    const words = [
      { text: "a".repeat(100), value: 9 },
      { text: "a".repeat(20), value: 8 },
      { text: "late", value: 7 },
    ];
    const placed = layoutWords(words, options);

    expect(placed.map(({ index }) => index)).toEqual([1, 2]);
    // Smaller than half of `maxSize`, so that it fits.
    expect(placed[0].size).toBeLessThanOrEqual(36);
  });
});

describe("wordAt", () => {
  test("takes the nearest word, but none from far away", () => {
    const word = { index: 0, size: 12, y: 20, halfWidth: 20, halfHeight: 8 };
    const words = [
      { ...word, x: 30 },
      { ...word, index: 1, x: 76 },
    ];
    expect(wordAt(words, 30, 20)).toBe(0);
    expect(wordAt(words, 54, 20)).toBe(1);
    expect(wordAt(words, 30, 60)).toBe(-1);
  });
});
