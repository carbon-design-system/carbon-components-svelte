import { projectFeatures } from "../../../src/viz/utils/geo-path.js";
import {
  fitSizes,
  markAt,
  placePoints,
} from "../../../src/viz/utils/map-points.js";

const plane = projectFeatures(
  [
    {
      id: "a",
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [0, 0],
            [10, 0],
            [10, 10],
          ],
        ],
      },
    },
  ],
  { idOf: ({ id }) => id, projection: "equirectangular" },
);
const radii = (values: unknown[], at: unknown = [5, 5]) =>
  placePoints(
    values.map((value, i) => ({
      label: String(i),
      at: at as number[],
      value: value as number,
    })),
    plane,
    { projection: "equirectangular", sizeRange: [3, 9] },
  ).map(({ r }) => r);

describe("placePoints", () => {
  test("the area follows the value, from the smallest to the largest", () => {
    // The areas are 9, 45 and 81.
    expect(radii([10, 20, 30])).toEqual([3, Math.sqrt(45), 9]);
    expect(radii([-5, 5])).toEqual([3, 9]);
  });

  test("equal values are as large as they get, and no value is the smallest", () => {
    expect(radii([7, 7, null, undefined, Number.NaN])).toEqual([9, 9, 3, 3, 3]);
  });

  test("leaves out what is off the map, and its value from the sizes", () => {
    const marks = placePoints(
      [
        { label: "In", at: [5, 5], value: 1 },
        { label: "Edge", at: [10, 10], value: 2 },
        { label: "Out", at: [10.1, 5], value: 900 },
        { label: "Text", at: ["5", 5] as unknown as number[] },
        { label: "None", at: undefined as unknown as number[] },
      ],
      plane,
      { projection: "equirectangular", sizeRange: [3, 9] },
    );
    expect(
      marks.filter((mark) => mark.isOnMap).map(({ label }) => label),
    ).toEqual(["Edge", "In"]);
    expect(marks[0].r).toBe(9);
  });
});

test("fitSizes makes the largest smaller on a narrow map, down to the smallest", () => {
  expect(fitSizes([4, 24], 900)).toEqual([4, 24]);
  expect(fitSizes([4, 24], 300)).toEqual([4, 12]);
  expect(fitSizes([8, 12], 300)).toEqual([8, 8]);
});

describe("markAt", () => {
  const marks = [
    { x: 100, y: 100, r: 24 },
    { x: 115, y: 100, r: 4 },
  ];

  test("the closest center wins where two can be pressed", () => {
    expect(markAt(marks, 104, 100)).toBe(0);
    expect(markAt(marks, 110, 100)).toBe(1);
  });

  test("a small one can be pressed in 24 pixels, and no further", () => {
    expect(markAt(marks, 126.9, 100)).toBe(1);
    expect(markAt(marks, 127.1, 100)).toBe(-1);
  });
});
