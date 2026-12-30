// @vitest-environment node
import {
  fitActionBar,
  type FitEntry,
  sameIds,
} from "carbon-components-svelte/ActionBar/action-bar-fit.js";

const item = (id: string, extra: Partial<FitEntry> = {}): FitEntry => ({
  id,
  kind: "item",
  width: 40,
  priority: 0,
  pinned: false,
  ...extra,
});
const divider = (id: string): FitEntry => ({
  id,
  kind: "divider",
  width: 17,
  priority: 0,
  pinned: false,
});
const hiddenIds = (entries: FitEntry[], available: number) =>
  [...fitActionBar({ entries, available, moreWidth: 40 }).hidden].sort();

describe("fitActionBar", () => {
  it("collapses nothing while everything fits, trigger or not", () => {
    const entries = [item("a"), item("b"), item("c")];
    expect(hiddenIds(entries, 120)).toEqual([]);
  });

  it("collapses from the end, leaving room for the trigger", () => {
    const entries = [item("a"), item("b"), item("c"), item("d")];
    expect(hiddenIds(entries, 160)).toEqual([]);
    // Without room for the fourth, the third goes too: the trigger takes one.
    expect(hiddenIds(entries, 159)).toEqual(["c", "d"]);
    expect(hiddenIds(entries, 120)).toEqual(["c", "d"]);
    expect(hiddenIds(entries, 119)).toEqual(["b", "c", "d"]);
  });

  it("collapses the lowest priority first, then the later of equals", () => {
    const entries = [
      item("a", { priority: 1 }),
      item("b"),
      item("c", { priority: 1 }),
      item("d"),
    ];
    expect(hiddenIds(entries, 159)).toEqual(["b", "d"]);
    expect(hiddenIds(entries, 119)).toEqual(["b", "c", "d"]);
    expect(hiddenIds(entries, 79)).toEqual(["a", "b", "c", "d"]);
  });

  it("never collapses a pinned entry, even when it overflows", () => {
    const entries = [item("a", { pinned: true }), item("b"), item("c")];
    expect(hiddenIds(entries, 10)).toEqual(["b", "c"]);
  });

  it("shrinks, then drops the texts, then a pinned button", () => {
    const text = (id: string) =>
      item(id, { kind: "text", width: 120, least: 72, lastResort: 1 });
    const entries = [
      item("field", { pinned: true, width: 100, least: 64 }),
      text("t1"),
      item("a"),
      text("t2"),
      item("run", { pinned: true, width: 80, lastResort: 2 }),
    ];
    const fit = (available: number) => {
      const { hidden, tight } = fitActionBar({
        entries,
        available,
        moreWidth: 40,
      });
      return { hidden: [...hidden], tight };
    };
    expect(fit(460)).toEqual({ hidden: [], tight: false });
    // Without its button, 100 + 120 + 120 + 80 and the trigger need as much.
    expect(fit(459)).toEqual({ hidden: ["a"], tight: true });
    // The field keeps its 100 while a text can go: 100 + 72 + 72 + 80 + 40.
    expect(fit(364)).toEqual({ hidden: ["a"], tight: true });
    expect(fit(363)).toEqual({ hidden: ["a", "t2"], tight: true });
    expect(fit(291)).toEqual({ hidden: ["a", "t2", "t1"], tight: true });
    // 64 + 80 + 40.
    expect(fit(184)).toEqual({ hidden: ["a", "t2", "t1"], tight: true });
    expect(fit(183)).toEqual({ hidden: ["a", "t2", "t1", "run"], tight: true });
  });

  it("shows a divider only between two buttons that show", () => {
    const entries = [
      item("a"),
      divider("d1"),
      item("b"),
      divider("d2"),
      item("c"),
    ];
    // 3 * 40 + 2 * 17 = 154.
    expect(hiddenIds(entries, 154)).toEqual([]);
    // c goes: b ends the row, so the divider before c goes with it.
    expect(hiddenIds(entries, 153)).toEqual(["c", "d2"]);
    expect(hiddenIds(entries, 120)).toEqual(["b", "c", "d1", "d2"]);
  });

  it("hides a leading, a doubled and a trailing divider", () => {
    const entries = [
      divider("d1"),
      item("a"),
      divider("d2"),
      divider("d3"),
      item("b"),
      divider("d4"),
    ];
    expect(hiddenIds(entries, 500)).toEqual(["d1", "d3", "d4"]);
  });

  it("counts the width of the dividers it keeps", () => {
    const entries = [item("a"), divider("d"), item("b"), item("c")];
    // a, d, b, c: 40 + 17 + 40 + 40.
    expect(hiddenIds(entries, 137)).toEqual([]);
    // The divider has nothing after it once b and c are gone.
    expect(hiddenIds(entries, 136)).toEqual(["b", "c", "d"]);
  });

  it("takes every collapsible entry when nothing fits", () => {
    const entries = [item("a"), item("b")];
    expect(hiddenIds(entries, 0)).toEqual(["a", "b"]);
  });

  it("collapses as few as it must, from a long list", () => {
    const entries = Array.from({ length: 1000 }, (_, i) => item(`i${i}`));
    for (const available of [40000, 39999, 20000, 1234, 79, 0]) {
      const fitting = Math.floor((available - 40) / 40);
      const expected = available >= 40000 ? 0 : 1000 - Math.max(0, fitting);
      expect(hiddenIds(entries, available)).toHaveLength(expected);
    }
  });
});

describe("sameIds", () => {
  it("compares by content", () => {
    expect(sameIds(new Set(["a", "b"]), new Set(["b", "a"]))).toBe(true);
    expect(sameIds(new Set(["a"]), new Set(["a", "b"]))).toBe(false);
    expect(sameIds(new Set(["a"]), new Set(["b"]))).toBe(false);
  });
});
