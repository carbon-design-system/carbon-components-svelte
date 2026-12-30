import { fitPlane, projectFeatures } from "../../../src/viz/utils/geo-path.js";

const square = (x: number, y: number, size: number) => [
  [x, y],
  [x + size, y],
  [x + size, y + size],
  [x, y + size],
  [x, y],
];
const polygon = (id: string, ...coordinates: number[][][]) => ({
  id,
  geometry: { type: "Polygon", coordinates },
});
const idOf = ({ id }: { id?: string | number }) => id;
const flat = { idOf, projection: "equirectangular" } as const;

describe("projectFeatures", () => {
  test("puts north up, and stretches it in mercator", () => {
    const north = polygon("n", square(0, 60, 10));
    const south = polygon("s", square(0, 0, 10));
    const { shapes } = projectFeatures([north, south], { idOf });
    const [n, s] = shapes.map(({ rings: [ring] }) => {
      const ys = ring.map(([, y]) => y);
      return {
        top: Math.min(...ys),
        height: Math.max(...ys) - Math.min(...ys),
      };
    });
    expect(n.top).toBeLessThan(s.top);
    expect(n.height).toBeGreaterThan(s.height * 2);
  });

  test("makes one shape of the features with the same id", () => {
    const { shapes } = projectFeatures(
      {
        type: "FeatureCollection",
        features: [
          polygon("a", square(0, 0, 2)),
          polygon("b", square(5, 0, 2)),
          polygon("a", square(10, 0, 4)),
        ],
      },
      flat,
    );
    expect(shapes.map(({ id, rings }) => [id, rings.length])).toEqual([
      ["a", 2],
      ["b", 1],
    ]);
    expect(shapes[0].rings[0][0]).toEqual([10, -0]);
  });

  test("leaves out what has no area", () => {
    const { shapes } = projectFeatures(
      [
        { id: "point", geometry: { type: "Point", coordinates: [5, 5] } },
        { id: "none", geometry: null },
        polygon("empty"),
      ],
      flat,
    );
    expect(shapes).toEqual([]);
  });
});

describe("fitPlane", () => {
  const plane = projectFeatures(
    [polygon("a", square(0, 0, 10)), polygon("b", square(10, 0, 10))],
    flat,
  );

  test("fills the width, and is as high as the map then is", () => {
    const { height, shapes } = fitPlane(plane, { width: 400, height: 900 });
    expect(height).toBe(200);
    expect(shapes[0].path).toBe("M0,200L200,200L200,0L0,0L0,200Z");
    expect(shapes[1]).toMatchObject({ x: 300, top: 0, bottom: 200 });
  });

  test("stands in the middle of a place that is wider", () => {
    const { height, shapes } = fitPlane(plane, {
      width: 400,
      height: 120,
      padding: 10,
    });
    expect(height).toBe(120);
    expect(shapes.map(({ x }) => x)).toEqual([150, 250]);
  });

  test("points at the largest part, and draws the others and the holes", () => {
    const { shapes } = fitPlane(
      projectFeatures(
        [
          {
            id: "a",
            geometry: {
              type: "MultiPolygon",
              coordinates: [
                [square(30, 0, 2)],
                [square(0, 0, 10), square(4, 4, 2)],
              ],
            },
          },
        ],
        flat,
      ),
      { width: 320, height: 900 },
    );
    expect(shapes[0].path.match(/M/g)).toHaveLength(3);
    expect(shapes[0].x).toBe(50);
  });

  test("draws points in the same place once", () => {
    const coast = [
      [0, 0],
      [0.0001, 0],
      [0.0002, 0],
      [10, 0],
      [10, 10],
    ];
    const { shapes } = fitPlane(projectFeatures([polygon("a", coast)], flat), {
      width: 100,
      height: 100,
    });
    expect(shapes[0].path.match(/L/g)).toHaveLength(2);
  });
});
