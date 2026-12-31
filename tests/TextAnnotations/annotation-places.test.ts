// @vitest-environment node
import { createAnnotationPlaces } from "../../src/TextAnnotations/annotation-places.js";
import { createTextAnchor } from "../../src/TextAnnotations/text-anchor.js";

const TEXT = Array.from(
  { length: 12 },
  (_, i) => `Clause ${i} binds the ${"abcdefghijkl"[i].repeat(9)} party only.`,
).join("\n");

const annotate = (...quotes: string[]) =>
  quotes.map((quote) => {
    const start = TEXT.indexOf(quote);
    return {
      id: quote,
      ...createTextAnchor(TEXT, start, start + quote.length),
    };
  });

describe("createAnnotationPlaces", () => {
  it("keeps words that are gone with all around them after the ones before", () => {
    const lines = TEXT.split("\n");
    const annotations = annotate("ccccccccc", "ggggggggg", "jjjjjjjjj");
    const text = ["New. ".repeat(20), ...lines.slice(0, 5), ...lines.slice(8)];
    const places = createAnnotationPlaces().locate(
      text.join("\n"),
      annotations,
    );
    const [first, gone, last] = annotations.map(({ id }) => places.get(id));
    expect(gone?.status).toBe("gone");
    expect(gone?.start).toBeGreaterThan(first?.start ?? Number.NaN);
    expect(first?.status).toBe("found");
    expect(last?.status).toBe("found");
  });

  it("says once what to store, and again after the next change", () => {
    const places = createAnnotationPlaces();
    const annotations = annotate("ccccccccc", "ggggggggg");
    const changesIn = (text: string) =>
      places
        .getChanges(text, annotations, places.locate(text, annotations))
        .map(({ id, range }) => [id, range.start]);
    const later = `New.\n${TEXT}`;

    expect(changesIn(TEXT)).toEqual([]);
    expect(changesIn(later)).toEqual([
      ["ccccccccc", annotations[0].range.start + 5],
      ["ggggggggg", annotations[1].range.start + 5],
    ]);
    expect(changesIn(later)).toEqual([]);
    expect(changesIn(`New.\n${later}`)).toHaveLength(2);
  });

  it("keeps what stood around words that are gone", () => {
    const places = createAnnotationPlaces();
    const annotations = annotate("ccccccccc");
    const text = TEXT.replace(" ccccccccc", "");
    const [change] = places.getChanges(
      text,
      annotations,
      places.locate(text, annotations),
    );
    expect(change).toEqual({
      id: "ccccccccc",
      range: {
        start: text.indexOf(" party only.\nClause 3"),
        end: expect.any(Number),
      },
    });

    const stored = [{ ...annotations[0], ...change }];
    expect(places.locate(TEXT, stored).get("ccccccccc")).toEqual({
      ...annotations[0].range,
      status: "found",
    });
  });
});
