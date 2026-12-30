import {
  createColors,
  linesInView,
  toSegments,
} from "carbon-components-svelte/CodeEditor/code-rows.js";

describe("linesInView", () => {
  it("covers the view wherever it stands", () => {
    for (let top = 0; top <= 20_000; top += 70) {
      const [from, to] = linesInView(1000, top, 400, 20);
      expect(from).toBeLessThanOrEqual(top / 20);
      expect(to).toBeGreaterThanOrEqual(Math.min(1000, top / 20 + 20));
      expect(to - from).toBeLessThan(80);
    }
  });

  it("stays inside the text", () => {
    expect(linesInView(3, 0, 400, 20)).toEqual([0, 3]);
    const [from, to] = linesInView(3, 9999, 400, 20);
    expect(from).toBeLessThanOrEqual(3);
    expect(to).toBe(3);
  });
});

describe("createColors", () => {
  const highlight = vi.fn((code: string) =>
    code
      .split(/(\bx\b)/)
      .map((text) => ({ type: text === "x" ? "keyword" : null, text })),
  );
  const lines = Array.from({ length: 1500 }, (_, i) =>
    i % 50 === 49 ? "" : `line ${i} x`,
  );
  beforeEach(() => {
    highlight.mockClear();
  });

  it("gives any lines the colors of the whole text", () => {
    const colors = createColors();
    const all = colors(lines, highlight, "", 0, lines.length);
    expect(all).toHaveLength(1500);
    expect(all[7]).toEqual([
      { type: null, text: "line 7 " },
      { type: "keyword", text: "x" },
    ]);
    for (const [from, to] of [
      [0, 40],
      [390, 460],
      [1490, 1500],
    ]) {
      expect(createColors()(lines, highlight, "", from, to)).toEqual(
        all.slice(from, to),
      );
    }
  });

  it("colors one block again for a change, not the text", () => {
    const colors = createColors();
    colors(lines, highlight, "", 380, 420);
    highlight.mockClear();
    const next = [...lines];
    next[10] = "x";
    colors(next, highlight, "", 380, 420);
    expect(highlight).toHaveBeenCalledTimes(1);
    expect(highlight.mock.calls[0][0].split("\n").length).toBeLessThan(800);
  });

  it("starts over for another language", () => {
    const colors = createColors();
    colors(lines, highlight, "js", 0, 10);
    colors(lines, highlight, "css", 0, 10);
    expect(highlight).toHaveBeenCalledTimes(2);
  });

  it("leaves an unknown language plain", () => {
    expect(createColors()(["a"], () => undefined, "", 0, 1)).toEqual([[]]);
  });
});

describe("toSegments", () => {
  const tokens = [
    { type: "keyword", text: "let" },
    { type: null, text: " a" },
  ];
  const cut = (...args: Parameters<typeof toSegments>) =>
    toSegments(...args).map(({ text, type, marked }) => [text, type, marked]);

  it("cuts at a color and around a mark", () => {
    expect(cut("let a", tokens, [[1, 5]])).toEqual([
      ["l", "keyword", false],
      ["et", "keyword", true],
      [" a", null, true],
    ]);
  });

  it("shows the text of the field when the tokens have another", () => {
    expect(cut("let  a", tokens, [])).toEqual([["let  a", null, false]]);
  });
});
