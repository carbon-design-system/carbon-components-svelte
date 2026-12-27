import { get, writable } from "svelte/store";
import { createOptionListNavigator } from "../../src/utils/option-list-navigator.js";

function setup(
  options: Array<{ id: string; disabled?: boolean; hidden?: boolean }>,
  initial: string | null = null,
  config?: { includeHidden: boolean },
) {
  const menu = document.createElement("div");
  for (const option of options) {
    const el = document.createElement("div");
    el.id = option.id;
    el.setAttribute("role", "option");
    if (option.disabled) el.setAttribute("aria-disabled", "true");
    if (option.hidden) el.setAttribute("hidden", "");
    menu.appendChild(el);
  }
  const highlightedId = writable(initial);
  const navigator = createOptionListNavigator({
    getMenuRef: () => menu,
    highlightedId,
    ...config,
  });
  return { highlightedId, navigator };
}

describe("createOptionListNavigator", () => {
  it("getOptionElements skips aria-disabled options", () => {
    const { navigator } = setup([
      { id: "a" },
      { id: "b", disabled: true },
      { id: "c" },
    ]);

    expect(navigator.getOptionElements().map((el) => el.id)).toEqual([
      "a",
      "c",
    ]);
  });

  it("getOptionElements excludes hidden options by default", () => {
    const { navigator } = setup([{ id: "a" }, { id: "b", hidden: true }]);

    expect(navigator.getOptionElements().map((el) => el.id)).toEqual(["a"]);
  });

  it("includeHidden keeps hidden options", () => {
    const { navigator } = setup(
      [{ id: "a" }, { id: "b", hidden: true }],
      null,
      { includeHidden: true },
    );

    expect(navigator.getOptionElements().map((el) => el.id)).toEqual([
      "a",
      "b",
    ]);
  });

  it("moveActive sets null when there are no options", () => {
    const { highlightedId, navigator } = setup([], "stale");

    navigator.moveActive(1);
    expect(get(highlightedId)).toBeNull();
  });

  it.each([
    [1, "c", "a"],
    [-1, "a", "c"],
  ] as const)("moveActive(%i) from %s wraps to %s", (step, from, to) => {
    const { highlightedId, navigator } = setup(
      [{ id: "a" }, { id: "b" }, { id: "c" }],
      from,
    );

    navigator.moveActive(step);
    expect(get(highlightedId)).toBe(to);
  });

  it("moveActive from an id no longer in the list starts at the first option", () => {
    const { highlightedId, navigator } = setup(
      [{ id: "a" }, { id: "b" }],
      "stale",
    );

    navigator.moveActive(1);
    expect(get(highlightedId)).toBe("a");
  });

  it("setActiveEdge jumps to the first or last option", () => {
    const { highlightedId, navigator } = setup([
      { id: "a" },
      { id: "b" },
      { id: "c" },
    ]);

    navigator.setActiveEdge("first");
    expect(get(highlightedId)).toBe("a");

    navigator.setActiveEdge("last");
    expect(get(highlightedId)).toBe("c");
  });

  it("setActiveEdge is a no-op when there are no options", () => {
    const { highlightedId, navigator } = setup([], "kept");

    navigator.setActiveEdge("first");
    expect(get(highlightedId)).toBe("kept");
  });

  it("getOptionElements returns an empty list when the menu ref is missing", () => {
    const highlightedId = writable<string | null>(null);
    const navigator = createOptionListNavigator({
      getMenuRef: () => null,
      highlightedId,
    });

    expect(navigator.getOptionElements()).toEqual([]);
  });
});
