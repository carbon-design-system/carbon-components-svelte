import {
  headOf,
  lineOf,
} from "carbon-components-svelte/viz/GraphCanvas/graph-geometry.js";

describe("graph geometry", () => {
  it("ends a line in its arrow head, whichever way it runs", () => {
    const back = [
      { x: 40, y: 0 },
      { x: 0, y: 0 },
    ];
    expect(lineOf(back)).toBe("M40,0L7,0");
    expect(headOf(back)).toBe("M0,0L8,-4L8,4Z");
    const down = [
      { x: 0, y: 0 },
      { x: 20, y: 0 },
      { x: 20, y: 40 },
    ];
    expect(lineOf(down)).toBe("M0,0L20,0L20,33");
    expect(headOf(down)).toBe("M20,40L16,32L24,32Z");
  });
});
