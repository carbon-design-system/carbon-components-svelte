// @vitest-environment node
import {
  clampView,
  isMarkInView,
  panView,
  placeImage,
  stepZoom,
  viewMark,
  zoomView,
} from "carbon-components-svelte/utils/image-view.js";

// A picture of 400 by 200 in a frame of 400 by 300.
const frame = { width: 400, height: 300, ratio: 2, maxZoom: 8 };
const whole = { x: 0.5, y: 0.5, zoom: 1 };

describe("image view", () => {
  it("fits the whole picture into the frame, in the middle", () => {
    expect(placeImage(whole, frame)).toEqual({
      left: 0,
      top: 50,
      width: 400,
      height: 200,
    });
  });

  it("leaves no empty edge that the picture could fill", () => {
    expect(clampView({ x: 0, y: 1, zoom: 2 }, frame)).toEqual({
      x: 0.25,
      y: 0.625,
      zoom: 2,
    });
    // Not tall enough yet to fill the frame, so it stays in the middle.
    expect(clampView({ x: 1, y: 1, zoom: 1.2 }, frame).y).toBe(0.5);
  });

  it.each([
    [{ x: Number.NaN, y: 0.5, zoom: Number.NaN }, whole],
    [{ x: 0.5, y: 0.5, zoom: 0.2 }, whole],
    [
      { x: 0.5, y: 0.5, zoom: 100 },
      { x: 0.5, y: 0.5, zoom: 8 },
    ],
  ])("takes %o as a view that can be shown", (view, shown) => {
    expect(clampView(view, frame)).toEqual(shown);
  });

  it("moves by pixels, from what is shown", () => {
    expect(panView({ x: 0.5, y: 0.5, zoom: 2 }, 80, -40, frame)).toEqual({
      x: 0.6,
      y: 0.4,
      zoom: 2,
    });
    // `x: 9` is shown as 0.75, so the first move back is already seen.
    expect(panView({ x: 9, y: 0.5, zoom: 2 }, -80, 0, frame).x).toBeCloseTo(
      0.65,
    );
  });

  it("keeps the point under the pointer where it is", () => {
    const at = { x: 300, y: 200 };
    const from = { x: 0.5, y: 0.5, zoom: 2 };
    const to = zoomView(from, 4, frame, at);
    const under = (view: typeof from) => {
      const { left, top, width, height } = placeImage(view, frame);
      return [(at.x - left) / width, (at.y - top) / height];
    };

    expect(to.zoom).toBe(4);
    expect(under(to)[0]).toBeCloseTo(under(from)[0]);
    expect(under(to)[1]).toBeCloseTo(under(from)[1]);
  });

  it("steps through round zooms, also from one in between", () => {
    const steps = [1];
    while (steps.length < 7)
      steps.push(stepZoom(steps[steps.length - 1], 1, 100));
    expect(steps).toEqual([1, 1.5, 2, 3, 4, 6, 8]);
    expect(stepZoom(8, -1, 100)).toBe(6);
    expect(stepZoom(2.67, 1, 100)).toBe(3);
    expect(stepZoom(2.67, -1, 100)).toBe(2);
    expect(stepZoom(1, -1, 100)).toBe(1);
    expect(stepZoom(4, 1, 5)).toBe(5);
  });

  it("goes to a mark, and knows when it is in view", () => {
    const mark = {
      id: "sum",
      text: "Amount",
      x: 0.7,
      y: 0.2,
      width: 0.2,
      height: 0.1,
    };
    const view = viewMark(mark, frame);

    expect(view.x).toBeCloseTo(0.8);
    expect(view.y).toBeCloseTo(0.25);
    expect(view.zoom).toBe(4);
    expect(isMarkInView(mark, view, frame)).toBe(true);
    expect(isMarkInView(mark, { x: 0.2, y: 0.5, zoom: 4 }, frame)).toBe(false);
    expect(isMarkInView(mark, whole, frame)).toBe(true);
  });
});
