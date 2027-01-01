// @vitest-environment node
import { layoutMessages } from "carbon-components-svelte/viz/utils/messages.js";

const people = (...ids: string[]) => ids.map((id) => ({ id, label: id }));
const say = (from: string, to: string, at: number, open = false) => ({
  id: `${from}${to}${at}`,
  from,
  to,
  at,
  open,
});

describe("layoutMessages", () => {
  it("puts the text where its line leaves room", () => {
    const sides = (participants: string[], from: string, to: string) =>
      layoutMessages({
        participants: people(...participants),
        messages: [say(from, to, 0)],
      }).rows[0].side;
    const four = ["a", "b", "c", "d"];
    expect(sides(four, "a", "b")).toBe("after");
    expect(sides(four, "d", "c")).toBe("before");
    expect(sides(four, "d", "d")).toBe("before");
    expect(sides(four, "a", "d")).toBe("over");
    expect(sides(["a", "b"], "b", "a")).toBe("over");
  });

  it("takes the longest place where narrow columns leave no room", () => {
    const side = (from: string, to: string) =>
      layoutMessages({
        participants: people("a", "b", "c", "d", "e"),
        messages: [say(from, to, 0)],
        minColumnWidth: 72,
      }).rows[0].side;
    expect(side("a", "b")).toBe("after");
    expect(side("c", "d")).toBe("before");
    expect(side("b", "d")).toBe("over");
    expect(side("b", "c")).toBe("after");
  });

  it("leaves out what isn't between participants", () => {
    const { rows, works } = layoutMessages({
      participants: people("a", "b"),
      messages: [say("a", "b", 0), say("a", "x", 1)],
      work: [{ participant: "x", start: 0 }],
    });
    expect(rows.map(({ message }) => message.id)).toEqual(["ab0"]);
    expect(works).toEqual([]);
  });

  it("runs work from the message that starts it to the one that ends it", () => {
    const { works } = layoutMessages({
      participants: people("a", "b", "c"),
      messages: [
        say("a", "c", 0),
        say("a", "b", 0),
        say("b", "c", 5),
        say("b", "a", 9),
      ],
      work: [
        { participant: "b", start: 0, end: 9 },
        { participant: "c", start: 3, end: 7 },
        { participant: "c", start: 6, end: 8 },
      ],
    });
    expect(works.map(({ top, length }) => [top, length])).toEqual([
      [1.5, 2],
      [2, 1],
      [3, 0.25],
    ]);
  });

  it("goes on until now with open messages and unfinished work", () => {
    const layout = layoutMessages({
      participants: people("a", "b"),
      messages: [say("a", "b", 0, true), say("a", "b", 4)],
      work: [
        { participant: "a", start: 4 },
        { participant: "b", start: 0, end: 99 },
      ],
      now: 10,
    });
    expect(layout.end).toBe(2.5);
    expect(layout.waits).toMatchObject([{ pct: 75, top: 0.5, length: 2 }]);
    expect(layout.works.map(({ top, length }) => top + length)).toEqual([
      2.5, 2.5,
    ]);
  });

  it("leaves a gap where nobody said a thing for longer than gapAfter", () => {
    const { rows, gaps, end, lives, works, waits } = layoutMessages({
      participants: people("a", "b", "c"),
      messages: [
        say("a", "b", 0, true),
        say("b", "a", 10),
        say("b", "a", 30),
        say("b", "c", 31),
      ],
      work: [
        { participant: "b", start: 10, end: 30 },
        { participant: "c", start: 20 },
      ],
      gapAfter: 10,
    });
    expect(rows.map(({ top }) => top)).toEqual([0, 1, 3.75, 4.75]);
    expect(gaps).toMatchObject([{ top: 2, silence: 20 }]);
    expect(end).toBe(5.75);
    expect(works.map(({ top, length }) => [top, length])).toEqual([
      [1.5, 2.75],
      [2.875, 2.875],
    ]);
    expect(waits).toMatchObject([{ top: 0.5, length: 5.25 }]);
    expect(
      lives.map(({ key, top, length, silent }) => [key, top, length, silent]),
    ).toEqual([
      ["0 a", 0, 2, undefined],
      ["1 a", 2, 1.75, true],
      ["2 a", 3.75, 2, undefined],
      ["0 b", 0, 2, undefined],
      ["1 b", 2, 1.75, true],
      ["2 b", 3.75, 2, undefined],
      ["0 c", 2.875, 0.875, true],
      ["1 c", 3.75, 2, undefined],
    ]);
  });

  it("starts a column with the first thing its participant does", () => {
    const { lives } = layoutMessages({
      participants: people("a", "b", "c", "silent"),
      messages: [say("a", "b", 0), say("b", "c", 5)],
      work: [{ participant: "c", start: 0 }],
    });
    expect(lives.map(({ key, top }) => [key, top])).toEqual([
      ["0 a", 0],
      ["0 b", 0],
      ["0 c", 1],
    ]);
  });
});
