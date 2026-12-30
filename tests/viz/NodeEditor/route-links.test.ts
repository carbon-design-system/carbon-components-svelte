import {
  nameArea,
  placeNames,
} from "carbon-components-svelte/viz/NodeEditor/link-names.js";
import {
  type EditorBox,
  type Point,
  portPoint,
  routeLinks,
} from "carbon-components-svelte/viz/NodeEditor/route-links.js";

const box = (id: string, x: number, y: number): EditorBox => ({
  id,
  label: id,
  x,
  y,
  width: 100,
  height: 40,
  ports: [
    { id: "in", kind: "in", side: "left" },
    { id: "out", kind: "out", side: "right" },
  ],
});
const route = (
  boxes: EditorBox[],
  pairs: Array<[from: number, to: number, name?: string]>,
) =>
  routeLinks(
    boxes,
    pairs.map(([from, to, name]) => ({
      from: portPoint(boxes[from], undefined, "out"),
      to: portPoint(boxes[to], undefined, "in"),
      name,
    })),
  );
const isBehind = (points: Point[], { x, y, width, height }: EditorBox) =>
  points.slice(1).some((end, i) => {
    const start = points[i];
    return (
      Math.min(start.x, end.x) < x + width &&
      Math.max(start.x, end.x) > x &&
      Math.min(start.y, end.y) < y + height &&
      Math.max(start.y, end.y) > y
    );
  });
/** Where a line runs up or down. */
const turnsOf = (points: Point[]) =>
  points.slice(1).flatMap(({ x }, i) => (x === points[i].x ? [x] : []));

describe("routes of links", () => {
  it("turns those of one port at the same place, sooner for a long name", () => {
    const boxes = [box("a", 0, 100), box("b", 200, 0), box("c", 300, 200)];
    const plain = route(boxes, [
      [0, 1],
      [0, 2],
    ]);
    expect(plain.map(turnsOf)).toEqual([[150], [150]]);

    const named = route(boxes, [
      [0, 1, "On budget"],
      [0, 2],
    ]);
    expect(named.map(turnsOf)).toEqual([[125], [125]]);
  });

  it("doesn't turn on top of a line that leads elsewhere", () => {
    const boxes = [
      box("a", 0, 0),
      box("b", 0, 80),
      box("c", 200, 160),
      box("d", 200, 240),
    ];
    const [first, second] = route(boxes, [
      [0, 2],
      [1, 3],
    ]).flatMap(turnsOf);
    expect(Math.abs(first - second)).toBeGreaterThanOrEqual(8);
  });

  it.each([
    ["ahead", 0, 2],
    ["back", 2, 0],
    ["back to its own node", 0, 0],
  ])("goes around the nodes when it leads %s", (_, from, to) => {
    const boxes = [box("a", 0, 0), box("b", 200, 0), box("c", 400, 0)];
    const [points] = route(boxes, [[from, to]]);
    expect(boxes.filter((each) => isBehind(points, each))).toEqual([]);
    expect(points[0]).toEqual({ x: boxes[from].x + 100, y: 20 });
    expect(points.at(-1)).toEqual({ x: boxes[to].x, y: 20 });
    // Out of the right side and into the left one.
    expect(points[1].x).toBeGreaterThan(points[0].x);
    expect(points.at(-2)?.x).toBeLessThan(boxes[to].x);
  });

  it("gives each run back its own line, the shorter one inside", () => {
    const boxes = [box("a", 0, 0), box("b", 200, 0), box("c", 400, 0)];
    const [long, short, own, joined] = route(boxes, [
      [1, 0],
      [1, 1],
      [2, 2],
      [2, 0],
    ]);
    const levels = [own, joined, short, long].map((points) =>
      Math.min(...points.map(({ y }) => y)),
    );
    expect(levels[0] - levels[1]).toBeGreaterThanOrEqual(12);
    expect(levels[2] - levels[3]).toBe(12);
    expect(Math.max(...long.map(({ x }) => x))).toBe(
      Math.max(...short.map(({ x }) => x)) + 12,
    );
  });

  it("takes the far side of a node without room for two runs back", () => {
    const boxes = [box("a", 0, 60), box("b", 200, 60), box("c", 400, 0)];
    const [short, long] = route(boxes, [
      [1, 0],
      [2, 0],
    ]);
    // 20px between the bottom of c and the top of b hold one run.
    const levels = [short, long].map((points) =>
      points.slice(1).flatMap(({ y }, i) => (y === points[i].y ? [y] : [])),
    );
    const longest = levels.map((ys) => ys[1]);
    expect(Math.abs(longest[0] - longest[1])).toBeGreaterThanOrEqual(12);
    expect(boxes.filter((each) => isBehind(long, each))).toEqual([]);
  });

  it("turns a link ahead off the lines that run back", () => {
    const boxes = [box("a", 0, 0), box("b", 164, 0), box("c", 328, 100)];
    const [ahead, ...back] = route(boxes, [
      [1, 2],
      [1, 0],
      [1, 1],
    ]);
    const [turn] = turnsOf(ahead);
    for (const points of back)
      expect(turn - points[1].x).toBeGreaterThanOrEqual(8);
  });

  it("puts a name beside the upright run before it cuts it", () => {
    const boxes = [box("a", 0, 100), box("b", 124, 0), box("c", 124, 200)];
    const names = ["No", "Yes, for this year and the next"];
    const lines = route(boxes, [
      [0, 1, names[0]],
      [0, 2, names[1]],
    ]);
    const [short, long] = placeNames(lines, names, boxes);
    expect(short).toMatchObject({ lines: ["No"], isCut: false });
    expect(short?.y).toBeGreaterThan(40);
    expect(long).toMatchObject({
      lines: ["Yes, for this", "year and the next"],
      isCut: false,
    });

    // Nothing is free beside this one.
    const walls = [...boxes, box("d", 196, 125), box("e", 0, 160)];
    const [, cut] = placeNames(lines, names, walls);
    expect(cut?.lines.join(" ")).toMatch(/^Yes, .*…$/);
    expect(cut?.isCut).toBe(true);
  });

  it("puts the name of a run back on its outer side", () => {
    const down = (id: string, y: number): EditorBox => ({
      ...box(id, 0, y),
      ports: [
        { id: "in", kind: "in", side: "top" },
        { id: "out", kind: "out", side: "bottom" },
      ],
    });
    const boxes = [down("a", 0), down("b", 300)];
    const lines = route(boxes, [[1, 0]]);
    const [spot] = placeNames(lines, ["Out"], boxes);
    const xs = lines[0].map(({ x }) => x);
    const isRight = Math.max(...xs) > 100;
    expect(spot).toMatchObject(
      isRight
        ? { anchor: "start", x: Math.max(...xs) + 8 }
        : { anchor: "end", x: Math.min(...xs) - 8 },
    );
  });

  it("keeps names apart and off the nodes", () => {
    const boxes = [box("a", 0, 0), box("b", 200, 0), box("c", 400, 0)];
    const names = ["Leaks again", "Still leaks", "Too loud"];
    const lines = route(boxes, [
      [2, 0],
      [1, 0],
      [2, 1],
    ]);
    const areas = placeNames(lines, names, boxes).flatMap((spot) =>
      spot ? nameArea(spot) : [],
    );
    expect(areas).toHaveLength(3);
    const all = [...areas, ...boxes];
    const over = all.flatMap((a, i) =>
      all
        .slice(i + 1)
        .filter(
          (b) =>
            a.x < b.x + b.width &&
            b.x < a.x + a.width &&
            a.y < b.y + b.height &&
            b.y < a.y + a.height,
        ),
    );
    expect(over).toEqual([]);
  });
});
