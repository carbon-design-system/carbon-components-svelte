import {
  colorPlaces,
  describePlaces,
  PLACE_WORDS,
} from "../../../src/viz/utils/places.js";

type Row = { at: string; n: unknown };
const regions = ["a", "b", "c"].map((id) => ({ id, label: id.toUpperCase() }));
const by = {
  region: (row: Row) => row.at,
  value: (row: Row) => row.n,
  palette: "blue" as const,
};

describe("colorPlaces", () => {
  test("sums the rows of a region, and leaves out those of no region", () => {
    const { places, range } = colorPlaces(
      regions,
      [
        { at: "a", n: 1 },
        { at: "b", n: 9 },
        { at: "a", n: 2 },
        { at: "elsewhere", n: 99 },
      ],
      by,
    );
    expect(places.map(({ value, rows }) => [value, rows.length])).toEqual([
      [3, 2],
      [9, 1],
      [null, 0],
    ]);
    expect(range).toEqual([3, 9]);
  });

  test("gives no color to a region without a value, and one to zero", () => {
    const { places, range } = colorPlaces(
      regions,
      [
        { at: "a", n: 0 },
        { at: "b", n: null },
        { at: "c", n: Number.NaN },
      ],
      by,
    );
    expect(places.map(({ value }) => value)).toEqual([0, null, null]);
    expect(places.map(({ color }) => color !== undefined)).toEqual([
      true,
      false,
      false,
    ]);
    expect(range).toEqual([0, 0]);
  });

  test("a diverging palette has as much on both sides of zero", () => {
    const { places, range } = colorPlaces(
      regions,
      [
        { at: "a", n: -2 },
        { at: "b", n: 0 },
        { at: "c", n: 8 },
      ],
      { ...by, palette: "red-cyan" },
    );
    expect(range).toEqual([-8, 8]);
    expect(places.map(({ isPale }) => isPale)).toEqual([false, true, false]);
  });
});

describe("describePlaces", () => {
  const said = (values: Array<number | null>) =>
    describePlaces(
      regions.map((region, i) => ({ ...region, value: values[i], rows: [] })),
      String,
      PLACE_WORDS,
    ).summary;

  test("names the ends that there are", () => {
    expect(said([5, null, 2])).toBe(
      "3 regions, 2 with a value. Highest: A, 5. Lowest: C, 2.",
    );
    expect(said([null, 5, null])).toBe(
      "3 regions, 1 with a value. Highest: B, 5.",
    );
    expect(said([null, null, null])).toBe("3 regions, 0 with a value.");
  });
});
