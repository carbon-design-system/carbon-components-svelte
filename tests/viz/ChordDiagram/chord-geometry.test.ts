import {
  buildChord,
  groupArc,
  layoutCircle,
  ribbonPath,
} from "../../../src/viz/ChordDiagram/chord-geometry.js";

const TURN = Math.PI * 2;
const names = ["Turin", "Lyon", "Porto"];
const links = [
  { source: "Turin", target: "Lyon", value: 6 },
  { source: "Lyon", target: "Turin", value: 8 },
  { source: "Lyon", target: "Porto", value: 1 },
  { source: "Porto", target: "Porto", value: 3 },
];

describe("buildChord", () => {
  test("gives each name a part of the circle as long as what it sends", () => {
    const { groups } = buildChord(names, links);
    expect(groups.map(({ sent, received }) => [sent, received])).toEqual([
      [6, 8],
      [9, 6],
      [3, 4],
    ]);
    const units = groups.map(({ start, end, sent }) => (end - start) / sent);
    expect(Math.max(...units) - Math.min(...units)).toBeCloseTo(0);
    expect(groups[2].end).toBeLessThan(TURN);
  });

  test("joins two names once, from the one that sends more", () => {
    const { groups, ribbons } = buildChord(names, links);
    expect(
      ribbons.map(({ source, target, forward, backward }) => [
        names[source],
        names[target],
        forward,
        backward,
      ]),
    ).toEqual([
      ["Lyon", "Turin", 8, 6],
      ["Lyon", "Porto", 1, 0],
      ["Porto", "Porto", 3, 0],
    ]);
    for (const { source, target, ends } of ribbons) {
      expect(ends[0][0]).toBeGreaterThanOrEqual(groups[source].start - 1e-9);
      expect(ends[1][1]).toBeLessThanOrEqual(groups[target].end + 1e-9);
    }
  });

  test("has room for a ring of many names", () => {
    const many = Array.from({ length: 300 }, (_, i) => `Name ${i}`);
    const { groups } = buildChord(
      many,
      many.map((source, i) => ({
        source,
        target: many[(i + 1) % many.length],
        value: 1,
      })),
    );
    expect(groups.every(({ start, end }) => end > start)).toBe(true);
  });
});

describe("layoutCircle", () => {
  const widthOf = { name: (name: string) => name.length * 7, value: () => 30 };
  const long = names.map((name) => `${name} terminal`);
  const chord = buildChord(
    long,
    links.map(({ source, target, value }) => ({
      source: `${source} terminal`,
      target: `${target} terminal`,
      value,
    })),
  );
  const at = (width: number) =>
    layoutCircle(chord, { width, diameter: 256, widthOf });

  test("makes the circle smaller, then drops the amounts, then breaks and cuts the names", () => {
    expect(at(700)).toMatchObject({ radius: 128, hasValues: true });
    const smaller = at(480);
    expect(smaller.radius).toBeLessThan(128);
    expect(smaller.hasValues).toBe(true);
    expect(at(400).hasValues).toBe(false);
    expect(at(400).labels.map(({ lines }) => lines.join(" "))).toEqual(long);
    const broken = at(300);
    expect(broken.radius).toBeGreaterThan(56);
    expect(broken.labels.map(({ lines }) => lines)).toContainEqual([
      "Turin",
      "terminal",
    ]);
    const least = at(200);
    expect(least.radius).toBe(56);
    expect(
      least.labels.some(({ lines }) => lines.join(" ").endsWith("…")),
    ).toBe(true);
  });

  test("keeps every name inside the width", () => {
    for (const width of [200, 300, 400, 480, 700]) {
      const { labels, hasValues, cx } = at(width);
      expect(cx * 2).toBeLessThanOrEqual(width);
      for (const { lines, x } of labels)
        expect(
          Math.abs(x) +
            Math.max(...lines.map(widthOf.name)) +
            (hasValues ? 30 : 0),
        ).toBeLessThanOrEqual(width / 2 + 1);
    }
  });

  test("moves names of one side apart", () => {
    const tiny = buildChord(
      ["Big", "a", "b", "c", "d"],
      [
        { source: "Big", target: "a", value: 1000 },
        ...["a", "b", "c", "d"].map((source) => ({
          source,
          target: "Big",
          value: 1,
        })),
      ],
    );
    const { labels } = layoutCircle(tiny, {
      width: 600,
      diameter: 256,
      widthOf,
    });
    const left = labels
      .filter(({ anchor }) => anchor === "end")
      .map(({ y }) => y)
      .sort((a, b) => a - b);
    expect(left.length).toBeGreaterThan(2);
    left.slice(1).forEach((y, i) => {
      expect(y - left[i]).toBeGreaterThanOrEqual(16 - 0.02);
    });
  });
});

test("moves names of two lines further apart than their lines, or cuts them when there are too many", () => {
  const widthOf = { name: (name: string) => name.length * 7, value: () => 30 };
  const at = (count: number) => {
    const many = Array.from({ length: count }, (_, i) => `Long name ${i}`);
    const ring = buildChord(
      many,
      many.map((source, i) => ({
        source,
        target: many[(i + 1) % count],
        value: 1,
      })),
    );
    return layoutCircle(ring, { width: 230, diameter: 256, widthOf }).labels;
  };
  for (const count of [8, 9, 10, 11, 12]) {
    const right = at(count)
      .filter(({ anchor }) => anchor === "start")
      .sort((a, b) => a.y - b.y);
    if (right.every(({ lines }) => lines.length === 1)) continue;
    right.slice(1).forEach(({ y, lines }, i) => {
      expect(y - right[i].y).toBeGreaterThanOrEqual(
        8 * (lines.length + right[i].lines.length) + 6 - 0.1,
      );
    });
  }
  expect(at(8).some(({ lines }) => lines.length === 2)).toBe(true);
  expect(at(16).every(({ lines }) => lines.length === 1)).toBe(true);
});

test("groupArc has an arc for a name that sends nothing", () => {
  const angle = 1;
  const [x0, y0] = (
    groupArc({ start: angle, end: angle }, 100).match(/-?[\d.]+/g) ?? []
  ).map(Number);
  expect(Math.hypot(x0, y0)).toBeCloseTo(100, 0);
  const off = Math.hypot(x0 - 100 * Math.sin(1), y0 + 100 * Math.cos(1));
  expect(off).toBeCloseTo(1, 1);
});

test("ribbonPath closes a ribbon from a name to itself with one arc", () => {
  const { ribbons } = buildChord(names, links);
  const path = ribbonPath(ribbons[2], 100);
  expect(path.match(/A/g)).toHaveLength(1);
  expect(path.endsWith("Z")).toBe(true);
});
