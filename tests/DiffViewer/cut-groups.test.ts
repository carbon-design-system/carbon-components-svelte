import {
  cutGroups,
  findLongest,
  findUnit,
  keyOfRow,
  layOutGroups,
  measureOffsets,
} from "../../src/DiffViewer/cut-groups.js";
import {
  buildDiff,
  type DiffDetail,
  foldRows,
  groupRows,
  placeDetails,
} from "../../src/DiffViewer/diff-rows.js";

const METRICS = { lineHeight: 20, room: 40 };

/** Folds, details, and a change with more new lines than old ones. */
function build(split: boolean) {
  const before = Array.from({ length: 60 }, (_, i) => `line ${i}`);
  const after = [...before];
  after.splice(30, 2, "new 1", "new 2", "new 3", "new 4", "new 5");
  after[50] = `changed ${"word ".repeat(20)}`;
  const details: DiffDetail[] = [
    { side: "new", number: 32 },
    { side: "old", number: 31 },
    { side: "old", number: 34 },
    { side: "new", number: 37 },
  ];
  const { rows } = buildDiff(before.join("\n"), after.join("\n"));
  const placed = placeDetails(rows, details);
  return groupRows(foldRows(rows, 3, [], placed.keys()), split, placed);
}

describe.each([
  ["one column", false, false],
  ["side by side", true, true],
  ["side by side without the room for it", true, false],
])("cutGroups, %s", (_, split, isGrid) => {
  const groups = build(split);
  const layout = layOutGroups(groups, isGrid);
  const offsets = measureOffsets(layout, new Map(), METRICS);
  const all = layout.keys.map((_, unit) => unit);
  const total = offsets[all.length];

  it("leaves out nothing when all is drawn", () => {
    const drawn = cutGroups(groups, layout, offsets, all);
    expect(drawn.map(({ index }) => index)).toEqual(
      groups.map(({ index }) => index),
    );
    expect(drawn.flatMap(({ parts }) => parts.map(({ key }) => key))).toEqual(
      groups.flatMap(({ parts }) => parts.map(({ key }) => key)),
    );
  });

  it("keeps the height of what isn't drawn", () => {
    for (let step = 2; step < 12; step++) {
      const units = all.filter((unit) => (unit * 7) % step < 2);
      let height = 0;
      const seen = new Set<number>();
      for (const group of cutGroups(groups, layout, offsets, units)) {
        height += group.height ?? 0;
        for (const part of group.parts) {
          if (part.kind === "space") height += part.height;
          else if (part.kind === "code") {
            for (const line of part.lines) {
              if (line.row) seen.add(line.unit ?? -1);
              else height += line.height;
            }
          } else seen.add(part.unit ?? -1);
        }
      }
      expect([...seen].sort((a, b) => a - b)).toEqual(
        units.map((unit) => layout.keys[unit]).sort((a, b) => a - b),
      );
      for (const unit of units) height += offsets[unit + 1] - offsets[unit];
      expect(height).toBe(total);
    }
  });
});

it("gives both sides of a change one row", () => {
  const inColumn = layOutGroups(build(false), false);
  const inGrid = layOutGroups(build(true), true);
  expect(inGrid.unitOfRow[30]).toBe(inGrid.unitOfRow[32]);
  expect(inColumn.unitOfRow[30]).not.toBe(inColumn.unitOfRow[32]);
});

it("takes measured heights, and guesses the others from their length", () => {
  const layout = layOutGroups(build(false), false);
  const long = layout.columns.findIndex((columns) => columns > 40);
  const heights = new Map([[keyOfRow(30), 75]]);
  const offsets = measureOffsets(layout, heights, METRICS);
  const heightOf = (unit: number) => offsets[unit + 1] - offsets[unit];
  expect(heightOf(layout.unitOfRow[30])).toBe(75);
  expect(heightOf(long)).toBe(60);
  expect(findUnit(offsets, offsets[long] + 59)).toBe(long);
  expect(findUnit(offsets, -100)).toBe(0);
  expect(findUnit(offsets, 1e6)).toBe(layout.keys.length - 1);
});

it("finds the widest line by its columns", () => {
  const rows = [{ text: "a".repeat(9) }, { text: "\t\t\ta" }, { text: "b" }];
  expect(findLongest(rows)).toBe("\t\t\ta");
  expect(findLongest([{ text: "abcd" }, { text: "漢字漢" }])).toBe("漢字漢");
});
