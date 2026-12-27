import { shareParts } from "../../../src/viz/utils/share-parts.js";
import { getShares } from "../../../src/viz/utils/shares.js";

const GRAY = "var(--cds-border-strong-01)";

const colors = (
  highlight: string[] | undefined,
  options: { maxSegments?: number } = {},
) => {
  const { segments } = getShares(
    [
      { id: "a", label: "Desktop", value: 4 },
      { id: "b", label: "Mobile", value: 3, color: "error" as const },
      { id: "c", label: "Tablet", value: 2 },
      { id: "d", label: "TV", value: 1 },
    ],
    options,
  );
  return shareParts(segments, {
    palette: "distinct",
    valueType: "percent",
    formatValue: String,
    locale: "en-US",
    pinned: { Tablet: "success" },
    highlight,
  }).map((part) => part.color);
};

describe("shareParts", () => {
  it("grays all but the highlighted parts, which keep the color they had", () => {
    const [, error, success] = colors(undefined);
    expect(colors(["b"])).toEqual([GRAY, error, GRAY, GRAY]);
    expect(colors(["c"])).toEqual([GRAY, GRAY, success, GRAY]);
  });

  it("grays nothing for an id that isn't drawn", () => {
    expect(colors(["x"])).toEqual(colors(undefined));
    expect(colors(["d"], { maxSegments: 2 })).toEqual(
      colors(undefined, { maxSegments: 2 }),
    );
  });
});
