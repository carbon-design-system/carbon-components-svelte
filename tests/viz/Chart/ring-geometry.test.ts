import {
  holeText,
  ringArcs,
  wayTo,
} from "../../../src/viz/Chart/ring-geometry.js";

const part = (id: string, parent: string | null, ring: number, x1 = 50) => ({
  id,
  parent,
  name: id,
  value: "",
  share: "",
  path: [],
  key: "",
  ring,
  x0: 0,
  x1,
});
const options = { side: 200, innerRadius: 0.4, faded: true };

describe("ringArcs", () => {
  test("puts the rings around the hole, all of one width", () => {
    const { hole, arcs } = ringArcs(
      [part("a", null, 0), part("b", "a", 1)],
      options,
    );

    expect(hole).toBe(40);
    // The middle of half a turn is on the right.
    expect(arcs.map(({ x, y }) => [Math.round(x), Math.round(y)])).toEqual([
      [155, 100],
      [185, 100],
    ]);
  });

  test("fades each ring, and the last of many still shows", () => {
    const deep = Array.from({ length: 12 }, (_, i) =>
      part(String(i), i ? String(i - 1) : null, i),
    );
    const { arcs } = ringArcs(deep, options);

    expect(arcs[1].opacity).toBeLessThan(1);
    expect(arcs[11].opacity).toBeGreaterThan(0.4);
    expect(ringArcs(deep, { ...options, faded: false }).arcs[11].opacity).toBe(
      1,
    );
  });
});

test("wayTo has the part and the ones inside of it", () => {
  const parts = [part("a", null, 0), part("b", "a", 1), part("c", "a", 1)];
  expect([...wayTo(parts, parts[2])]).toEqual(["c", "a"]);
});

test("holeText leaves out the name before the value", () => {
  expect(holeText(40, 50, 50)).toEqual({ hasName: true, hasValue: true });
  expect(holeText(40, 75, 50)).toEqual({ hasName: false, hasValue: true });
  expect(holeText(20, 50, 50)).toEqual({ hasName: false, hasValue: false });
});
