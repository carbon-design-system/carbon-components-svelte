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

  test("keeps areas true in equal-earth", () => {
    const areaPerSize = (latitude: number) => {
      const { shapes, y0, y1 } = projectFeatures(
        [polygon("a", square(0, latitude, 1))],
        { idOf, projection: "equal-earth" },
      );
      const [[x0], [x1], [x2], [x3]] = shapes[0].rings[0];
      const sine = (degrees: number) => Math.sin((degrees * Math.PI) / 180);
      return (
        ((x1 - x0 + x2 - x3) * (y1 - y0)) /
        (sine(latitude + 1) - sine(latitude))
      );
    };
    for (const latitude of [30, 60, 80, -60]) {
      expect(areaPerSize(latitude) / areaPerSize(0)).toBeCloseTo(1, 3);
    }
  });

  test("is as wide as Equal Earth is", () => {
    const globe = polygon("globe", [
      [-180, 0],
      [0, 90],
      [180, 0],
      [0, -90],
    ]);
    const { x0, x1, y0, y1 } = projectFeatures([globe], {
      idOf,
      projection: "equal-earth",
    });
    expect((x1 - x0) / (y1 - y0)).toBeCloseTo(2.05458, 4);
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

  test("keeps circles at the edge inside, and a map without them as it is", () => {
    const plane = projectFeatures([polygon("a", square(0, 0, 10))], flat);
    const circles = [
      { x: 0, y: -5, r: 29 },
      { x: 10, y: -10, r: 9 },
      { x: 5, y: -5, r: 20 },
    ];
    const room = { width: 200, height: 900, padding: 2 };
    const { height, placeOf } = fitPlane(plane, { ...room, circles });
    const [west, corner] = circles.map(({ x, y }) => placeOf(x, y));
    expect(west.x).toBe(29);
    expect(corner).toEqual({ x: 191, y: 9 });
    // 162 wide, with 9 above and 2 below.
    expect(height).toBe(173);
    expect(fitPlane(plane, { ...room, circles: [circles[2]] }).height).toBe(
      200,
    );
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
