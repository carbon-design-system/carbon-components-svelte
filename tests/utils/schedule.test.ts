// @vitest-environment node
import {
  endAfter,
  findPlace,
  lengthBetween,
  lengthTo,
  nextBlock,
  openAt,
  pixelsBefore,
  planTicks,
  stepPlace,
  timeAt,
  timeAtPixel,
  toPieces,
} from "carbon-components-svelte/utils/schedule.js";

// Two days from 7 to 17, a closed one, and a third.
const DAY = 24;
const plan = toPieces([
  { from: 7, to: 17 },
  { from: DAY + 7, to: DAY + 17 },
  { from: DAY + 17, to: 3 * DAY + 7, closed: true },
  { from: 3 * DAY + 7, to: 3 * DAY + 17 },
]);

describe("time in pieces", () => {
  it("counts open time only", () => {
    expect(openAt(plan, 12)).toBe(5);
    expect(openAt(plan, 20)).toBe(10);
    expect(openAt(plan, 2 * DAY)).toBe(20);
    expect(openAt(plan, 3 * DAY + 8)).toBe(21);
  });

  it("starts after a break, and ends before it", () => {
    expect(timeAt(plan, 10)).toBe(DAY + 7);
    expect(timeAt(plan, 10, "end")).toBe(17);
    expect(timeAt(plan, 30)).toBe(3 * DAY + 17);
    expect(endAfter(plan, 15, 5)).toBe(DAY + 10);
  });

  it("keeps the length of a block that sticks out", () => {
    expect(openAt(plan, 5)).toBe(-2);
    expect(timeAt(plan, 32, "end")).toBe(3 * DAY + 19);
  });

  it("places times beside a strip of a fixed width", () => {
    expect(lengthTo(plan, 7)).toBe("0%");
    expect(lengthTo(plan, 17)).toBe("calc(33.3333% + -5.333px)");
    expect(lengthTo(plan, 3 * DAY + 17)).toBe("100%");
    expect(lengthBetween(plan, DAY + 17, 3 * DAY + 7)).toBe("calc(0% + 16px)");
  });

  it("reads a time from a point, and the end of a strip on it", () => {
    // 300px of open time, 10 for an hour.
    expect(timeAtPixel(plan, 50, 316)).toBe(12);
    expect(timeAtPixel(plan, 205, 316)).toBe(3 * DAY + 7);
    expect(timeAtPixel(plan, 226, 316)).toBe(3 * DAY + 8);
    expect(timeAtPixel(plan, 999, 316)).toBe(3 * DAY + 17);
  });

  it("reads a time before the axis for a block that starts there", () => {
    expect(pixelsBefore(plan, 5, 316)).toBe(20);
    expect(pixelsBefore(plan, 12, 316)).toBe(0);
    expect(timeAtPixel(plan, -20, 316)).toBe(5);
  });

  it("marks the days, or the hours of one", () => {
    expect(planTicks(plan)).toEqual([7, DAY + 7, 3 * DAY + 7]);
    expect(planTicks(toPieces([{ from: 790, to: 1000 }]))).toEqual(
      [800, 830, 860, 890, 920, 950, 980].map((_, index) => 810 + index * 30),
    );
  });
});

describe("places for a held block", () => {
  const hours = toPieces([{ from: 0, to: 100 }]);
  const others = [
    { from: 20, to: 30, movable: true },
    { from: 60, to: 80 },
  ];
  const move = { plan: hours, others, length: 10, gap: 2 };
  const place = (from: number, direction?: -1 | 0 | 1) =>
    findPlace({ ...move, from, direction });

  it("goes to the start of a block that can make room", () => {
    expect(place(27)).toBe(20);
    expect(place(20)).toBe(20);
    expect(place(31)).toBe(32);
  });

  it("goes beside a block that can't", () => {
    expect(place(62)).toBe(48);
    expect(place(75)).toBe(82);
    expect(place(62, 1)).toBe(82);
    expect(place(75, -1)).toBe(48);
  });

  it("stays in the plan", () => {
    expect(place(98)).toBe(90);
    expect(place(-5)).toBe(0);
    expect(
      findPlace({ ...move, others: [{ from: 0, to: 100 }], from: 50 }),
    ).toBeNull();
  });

  it("keeps a block that sticks out where it is", () => {
    expect(place(95)).toBe(90);
    expect(findPlace({ ...move, from: 95, home: 95 })).toBe(95);
    expect(findPlace({ ...move, from: -5, home: -5 })).toBe(-5);
    expect(findPlace({ ...move, from: -9, home: -5 })).toBe(-5);
  });

  it("never lands before what snap allows", () => {
    const snap = (time: number) => Math.max(time, 55);
    // Nearest is 48, before the block.
    expect(findPlace({ ...move, from: 62, snap })).toBe(82);
    // The start of the block that makes room is too early.
    expect(
      findPlace({ ...move, from: 22, snap: (time) => Math.max(time, 25) }),
    ).toBe(32);
  });

  it("never lands after what snap allows", () => {
    const snap = (time: number) => Math.min(time, 70);
    expect(findPlace({ ...move, from: 75, snap })).toBe(48);
  });

  it("reaches a block that isn't on a step", () => {
    const off = { ...move, others: [{ from: 23, to: 33, movable: true }] };
    const press = (from: number, snap?: (time: number) => number) =>
      stepPlace({ ...off, from, direction: 1, step: 10, grid: 10, snap });
    expect(press(20)).toBe(23);
    // Rounded back to 20, so it passes the block.
    expect(press(20, (time) => Math.round(time / 10) * 10)).toBe(40);
  });

  it("passes a block in two presses, and stops at the ends", () => {
    const press = (from: number, direction: -1 | 1) =>
      stepPlace({ ...move, from, direction, step: 5 });
    expect(press(17, 1)).toBe(20);
    expect(press(20, 1)).toBe(32);
    expect(press(32, -1)).toBe(20);
    expect(press(0, -1)).toBeNull();
    expect(press(90, 1)).toBeNull();
  });

  it("doesn't move when snap sends it back", () => {
    const snap = (time: number) => Math.max(time, 40);
    expect(
      stepPlace({ ...move, from: 40, direction: -1, step: 5, snap }),
    ).toBeNull();
  });
});

it("goes to the nearest block with the arrow keys", () => {
  const blocks = [
    { row: 0, from: 50, to: 60 },
    { row: 0, from: 10, to: 20 },
    { row: 2, from: 0, to: 5 },
    { row: 2, from: 48, to: 80 },
  ];
  const go = (index: number, key: string) => nextBlock(blocks, index, key);
  expect(go(1, "ArrowRight")).toBe(0);
  expect(go(0, "ArrowRight")).toBe(0);
  expect(go(0, "Home")).toBe(1);
  expect(go(0, "ArrowDown")).toBe(3);
  expect(go(2, "ArrowUp")).toBe(1);
});
