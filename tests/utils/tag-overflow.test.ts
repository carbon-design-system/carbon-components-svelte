// @vitest-environment node
import { getVisibleTagCount } from "../../src/utils/tag-overflow.js";

describe("getVisibleTagCount", () => {
  it.each([
    ["returns 0 for an empty tagWidths list", [], 500, undefined, 0],
    ["returns 0 when availableWidth is 0", [50, 50, 50], 0, undefined, 0],
    ["fits tags that take exactly the width", [50, 50, 50], 150, undefined, 3],
    // Two tags (50 + 50 = 100) fit in 110, leaving 10px: not enough for the
    // 40px trigger, so one tag is given back to make room for it.
    ["backtracks one tag for the trigger", [50, 50, 50], 110, undefined, 1],
    // Three of the four 30px tags fit in 95, leaving 5px: not enough for the
    // 40px trigger. Giving back one tag (35px) still isn't enough; giving
    // back a second (65px) is.
    ["backtracks more than one tag", [30, 30, 30, 30], 95, undefined, 1],
    ["caps the count at maxVisible", [50, 50, 50], 500, 2, 2],
  ])("%s", (_, tagWidths, availableWidth, maxVisible, expected) => {
    expect(
      getVisibleTagCount({
        tagWidths,
        availableWidth,
        overflowWidth: 40,
        maxVisible,
      }),
    ).toBe(expected);
  });

  it.each([
    ["counts a gap between two tags, none after the last", 166, 3],
    // 50 + 8 + 50 leaves 57px of 165: the 40px trigger and its gap fit.
    ["hides one tag when the gaps don't fit", 165, 2],
    ["counts the gap before the trigger", 155, 1],
  ])("%s", (_, availableWidth, expected) => {
    expect(
      getVisibleTagCount({
        tagWidths: [50, 50, 50],
        availableWidth,
        overflowWidth: 40,
        gap: 8,
      }),
    ).toBe(expected);
  });
});
