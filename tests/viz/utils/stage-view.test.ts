import {
  keepIn,
  reveal,
  showAll,
  showStart,
  zoomBy,
} from "carbon-components-svelte/viz/utils/stage-view.js";

const size = { width: 200, height: 100 };
const wide = { x: 0, y: 0, width: 600, height: 50 };

describe("stage view", () => {
  it("shows all of a drawing in the middle, never larger than it is", () => {
    expect(showAll({ x: 0, y: 0, width: 100, height: 50 }, size)).toEqual({
      k: 1,
      tx: 50,
      ty: 25,
    });
    expect(showAll({ x: -100, y: 0, width: 400, height: 50 }, size)).toEqual({
      k: 0.5,
      tx: 50,
      ty: 37.5,
    });
  });

  it("stops at the ends of a side that is larger, and centers a smaller one", () => {
    expect(keepIn({ k: 1, tx: 30, ty: -10 }, wide, size)).toEqual({
      k: 1,
      tx: 0,
      ty: 25,
    });
    expect(keepIn({ k: 1, tx: -900, ty: 80 }, wide, size)).toEqual({
      k: 1,
      tx: -400,
      ty: 25,
    });
  });

  it("zooms around a point, up to a limit", () => {
    expect(zoomBy({ k: 1, tx: 0, ty: 0 }, 1.5, { x: 100, y: 50 })).toEqual({
      k: 1.5,
      tx: -50,
      ty: -25,
    });
    expect(zoomBy({ k: 1, tx: 0, ty: 0 }, 9, { x: 0, y: 0 }).k).toBe(2);
    expect(zoomBy({ k: 1, tx: 0, ty: 0 }, 0.01, { x: 0, y: 0 }).k).toBe(0.25);
    // All of a very large drawing is smaller than that, and stays there.
    expect(zoomBy({ k: 0.1, tx: 0, ty: 0 }, 0.5, { x: 0, y: 0 }).k).toBe(0.1);
  });

  it("starts with the first ones in the middle, or from the first of them", () => {
    const graph = { x: 0, y: 0, width: 600, height: 600 };
    const column = (y: number) => ({ x: 0, y, width: 100, height: 20 });
    const options = { isVertical: false, around: 10 };
    expect(
      showStart([column(300), column(340)], graph, size, options),
    ).toMatchObject({ tx: 0, ty: expect.closeTo(50 - 330 * 0.85) });
    expect(
      showStart([column(300), column(500)], graph, size, options).ty,
    ).toBeCloseTo(10 - 300 * 0.85);

    const row = [300, 560].map((x) => ({ x, y: 0, width: 40, height: 20 }));
    expect(
      showStart(row, graph, size, { ...options, isVertical: true }),
    ).toMatchObject({ tx: expect.closeTo(10 - 300 * 0.85), ty: 0 });
  });

  it("moves as little as it takes to show a box", () => {
    const view = { k: 1, tx: 0, ty: 0 };
    const box = { x: 20, y: 20, width: 40, height: 20 };
    expect(reveal(view, box, size, 10)).toEqual(view);
    expect(reveal(view, { ...box, x: 300 }, size, 10).tx).toBe(-150);
    expect(reveal({ ...view, tx: -100 }, box, size, 10).tx).toBe(-10);
  });
});
