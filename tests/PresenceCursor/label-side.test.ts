import { labelSide } from "carbon-components-svelte/PresenceCursor/label-side.js";

const area = { width: 600, height: 300 };
const label = { width: 100, height: 20 };

describe("labelSide", () => {
  it.each([
    [40, 40, false, false],
    [488, 40, false, false],
    [489, 40, true, false],
    [40, 267, false, false],
    [40, 268, false, true],
    [590, 290, true, true],
  ])("at %i, %i", (x, y, before, above) => {
    expect(labelSide({ x, y, label, area })).toEqual({ before, above });
  });

  it("takes the side with more room when neither has enough", () => {
    const wide = { width: 500, height: 290 };
    expect(labelSide({ x: 200, y: 20, label: wide, area })).toEqual({
      before: false,
      above: false,
    });
    expect(labelSide({ x: 400, y: 200, label: wide, area })).toEqual({
      before: true,
      above: true,
    });
  });
});
