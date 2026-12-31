import { createLogRange } from "carbon-components-svelte/LogViewer/log-range.js";

const items = (...ids: number[]) => ids.map((id) => ({ id }));

describe("createLogRange", () => {
  it("takes the ends in either order", () => {
    const range = createLogRange();
    expect(range.find(items(1, 2, 3, 4), { from: 4, to: 2 })).toEqual([1, 3]);
    expect(range.find(items(1, 2, 3, 4), { from: 3, to: 3 })).toEqual([2, 2]);
    expect(range.find(items(1, 2), null)).toBeNull();
  });

  it("marks the one end that is there", () => {
    const range = createLogRange();
    expect(range.find(items(5, 6, 7), { from: 2, to: 6 })).toEqual([1, 1]);
    expect(range.find(items(5, 6, 7), { from: 6, to: 9 })).toEqual([1, 1]);
    expect(range.find(items(5, 6, 7), { from: 2, to: 9 })).toBeNull();
  });

  it("keeps the rest of a range whose oldest items are dropped", () => {
    const range = createLogRange();
    const selection = { from: 4, to: 2 };
    range.find(items(1, 2, 3, 4, 5), selection);
    expect(range.find(items(3, 4, 5, 6), selection)).toEqual([0, 1]);
    expect(range.find(items(5, 6), selection)).toBeNull();
  });

  it("starts over in another log", () => {
    const range = createLogRange();
    const selection = { from: 2, to: 4 };
    range.find(items(1, 2, 3, 4), selection);
    range.reset();
    expect(range.find(items(3, 4), selection)).toEqual([1, 1]);
  });
});
