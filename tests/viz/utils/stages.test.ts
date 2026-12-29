// @vitest-environment node
import {
  bandRoom,
  compareStages,
} from "carbon-components-svelte/viz/utils/stages.js";

const stages = (values: Record<string, number>) =>
  Object.entries(values).map(([id, value]) => ({ id, label: id, value }));

describe("compareStages", () => {
  it("puts both runs on the scale of the longer one", () => {
    const { stages: rows, totalPcts } = compareStages(
      stages({ a: 60, b: 40 }),
      stages({ a: 30, b: 20 }),
    );
    expect(totalPcts).toEqual([100, 50]);
    expect(rows[1].parts.map((part) => [part.startPct, part.endPct])).toEqual([
      [60, 100],
      [30, 50],
    ]);
  });

  it("finds the stage that changed most, faster or slower", () => {
    const first = stages({ a: 10, b: 30, c: 8 });
    expect(compareStages(first, stages({ a: 12, b: 6, c: 8 })).largest).toBe(
      "b",
    );
    expect(compareStages(first, stages({ a: 40, b: 28, c: 8 })).largest).toBe(
      "a",
    );
    expect(compareStages(first, first).largest).toBeNull();
  });

  it("doesn't take what a sum leaves over for a change", () => {
    const { stages: rows, largest } = compareStages(
      stages({ a: 0.3 }),
      stages({ a: 0.1 + 0.2 }),
    );
    expect(rows[0].change).toBe(0);
    expect(largest).toBeNull();
  });

  it("ends a stage that one run lacks in a point between its neighbors", () => {
    const { stages: rows } = compareStages(
      stages({ a: 50, gone: 25, z: 25 }),
      stages({ a: 40, added: 20, z: 40 }),
    );
    expect(rows.map((row) => row.id)).toEqual(["a", "added", "gone", "z"]);
    expect(rows[1].parts[0]).toEqual({
      value: 0,
      missing: true,
      startPct: 50,
      endPct: 50,
    });
    expect(rows[2].parts[1]).toMatchObject({ startPct: 60, endPct: 60 });
  });
});

describe("bandRoom", () => {
  const part = (startPct: number, endPct: number) => ({
    value: 1,
    missing: false,
    startPct,
    endPct,
  });

  it("leaves out the corners of a band that leans", () => {
    expect(bandRoom([part(0, 40), part(0, 40)], 0.2)).toEqual({
      startPct: 0,
      endPct: 40,
    });
    const leaning = bandRoom([part(40, 60), part(0, 20)], 0.2);
    expect(leaning?.startPct).toBeCloseTo(24);
    expect(leaning?.endPct).toBeCloseTo(36);
    expect(bandRoom([part(90, 92), part(0, 2)], 0.2)).toBeNull();
  });
});
