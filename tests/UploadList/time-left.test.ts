// @vitest-environment node
import {
  createTimeLeft,
  timeLeftText,
} from "../../src/UploadList/time-left.js";

describe("createTimeLeft", () => {
  it("goes by the last seconds, once there are enough of them", () => {
    let time = 0;
    const timeLeft = createTimeLeft(() => time);

    expect(timeLeft.update(0, 1000)).toBeUndefined();
    time = 1000;
    expect(timeLeft.update(10, 1000)).toBeUndefined();
    time = 10_000;
    expect(timeLeft.update(100, 1000)).toBe(90);
    // Four times as fast from here on.
    time = 20_000;
    expect(timeLeft.update(500, 1000)).toBe(12.5);
  });

  it("starts over when less is sent than before", () => {
    let time = 0;
    const timeLeft = createTimeLeft(() => time);
    timeLeft.update(0, 1000);
    time = 5000;
    timeLeft.update(500, 1000);
    time = 6000;
    expect(timeLeft.update(100, 1000)).toBeUndefined();
  });
});

it.each([
  [4, "a few seconds left"],
  [31, "about 40 seconds left"],
  [57, "about 1 minute left"],
  [170, "about 3 minutes left"],
  [3590, "about 1 hour left"],
  [7300, "about 2 hours left"],
])("says %i seconds in words", (seconds, text) => {
  expect(timeLeftText(seconds)).toBe(text);
});
