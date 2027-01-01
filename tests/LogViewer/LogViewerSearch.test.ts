import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import LogViewerSearch from "./LogViewerSearch.test.svelte";

const item = (text: string, level?: string, source?: string) => ({
  text,
  level,
  source,
});

const RED = "\u001b[31m";
const ITEMS = [
  item("start", "debug"),
  item("Verbindung verweigert für Zürich", "info", "refused-api"),
  item("connection refused\n  at refused (a.js)", "error"),
  item("pool is full", "warn"),
  item("refused again, and refused", "info"),
  item("no level", "notice"),
  item("refused at last", "error"),
];

const shown = () =>
  [...document.querySelectorAll(".bx--log-viewer__text")].map(
    (node) => node.textContent,
  );
const marks = () =>
  [...document.querySelectorAll("mark")].map((node) => node.textContent);

const setup = (props = {}) =>
  render(LogViewerSearch, { items: ITEMS, ...props }).component;

describe("LogViewer search", () => {
  it("opens a row of equal items for a match in it, set with the search", () => {
    const items = [item("a"), item("refused"), item("refused"), item("b")];
    const component = setup({
      items,
      collapseRepeats: true,
      searchText: "refused",
      currentMatch: items[2],
    });
    expect(component.currentMatch).toBe(items[2]);
    expect(component.matches).toEqual([items[1], items[2]]);
    expect(shown()).toEqual(["a", "refused", "refused", "b"]);
  });

  it("finds a text that changes its color, and marks it as one", () => {
    const items = [item(`is re${RED}fused\u001b[0m here`), item("no 31m")];
    const component = setup({ items, searchText: "refused here" });
    expect(component.matches).toEqual([items[0]]);
    expect(marks()).toEqual(["refused here"]);
    expect(shown()).toEqual(["is refused here", "no 31m"]);
  });

  it("marks each place in the text, and only there", async () => {
    const component = setup({ searchText: "REFUSED" });
    await tick();
    expect(component.matches).toEqual([ITEMS[2], ITEMS[4], ITEMS[6]]);
    expect(marks()).toHaveLength(5);
    expect(shown()).toHaveLength(8);
    expect(
      document.querySelectorAll(".bx--log-viewer__mark--current"),
    ).toHaveLength(1);

    component.searchText = "zurich";
    await tick();
    expect(marks()).toEqual(["Zürich"]);
    component.searchText = "  ";
    await tick();
    expect(component.matches).toEqual([]);
    expect(component.currentMatch).toBeNull();
  });

  it("shows only the items that have it, with all of their lines", async () => {
    const component = setup({ matchesOnly: true });
    expect(shown()).toHaveLength(8);
    component.searchText = "a.js";
    await tick();
    expect(shown()).toEqual(["connection refused", "  at refused (a.js)"]);
    component.searchText = "missing";
    await tick();
    expect(screen.getByText("No lines")).toBeInTheDocument();
  });

  it.each([
    ["error", 3],
    ["warn", 4],
    ["info", 7],
    ["debug", 8],
  ] as const)("with minLevel %s, shows %i lines", (minLevel, count) => {
    const component = setup({ minLevel });
    expect(shown()).toHaveLength(count);
    expect(component.levelCounts).toEqual({
      error: 2,
      warn: 1,
      info: 2,
      debug: 1,
    });
  });

  it("shows, finds and counts only what the filter lets through", async () => {
    const component = setup({ searchText: "refused", currentMatch: ITEMS[4] });
    await tick();
    component.filter = ({ text }) => !text.startsWith("refused");
    await tick();
    expect(shown()).toEqual([
      "start",
      "Verbindung verweigert für Zürich",
      "connection refused",
      "  at refused (a.js)",
      "pool is full",
      "no level",
    ]);
    expect(component.matches).toEqual([ITEMS[2]]);
    expect(component.currentMatch).toBe(ITEMS[2]);
    expect(component.levelCounts).toEqual({
      error: 1,
      warn: 1,
      info: 1,
      debug: 1,
    });

    component.filter = undefined;
    component.minLevel = "error";
    await tick();
    expect(shown()).toHaveLength(3);
    expect(component.levelCounts?.error).toBe(2);
  });

  it("goes to the closest match left when a level hides the current one", async () => {
    const component = setup({ searchText: "refused", currentMatch: ITEMS[4] });
    await tick();
    expect(component.currentMatch).toBe(ITEMS[4]);
    component.minLevel = "error";
    await tick();
    expect(component.currentMatch).toBe(ITEMS[6]);
    component.minLevel = "warn";
    component.searchText = "again";
    await tick();
    expect(component.currentMatch).toBeNull();
  });

  it("keeps the current match as items come, and goes on when it is dropped", async () => {
    const component = setup({ searchText: "refused" });
    await tick();
    component.next();
    await tick();
    expect(component.currentMatch).toBe(ITEMS[4]);

    const added = item("refused once more");
    component.items = [...ITEMS.slice(3), added];
    await tick();
    expect(component.currentMatch).toBe(ITEMS[4]);
    expect(component.matches).toEqual([ITEMS[4], ITEMS[6], added]);

    component.items = [...ITEMS.slice(5), added];
    await tick();
    expect(component.currentMatch).toBeNull();
    component.next();
    await tick();
    expect(component.currentMatch).toBe(ITEMS[6]);
    component.previous();
    await tick();
    expect(component.currentMatch).toBe(added);
  });

  it("finds the first match in a log that arrives after the search", async () => {
    const component = setup({ items: [], searchText: "refused" });
    component.items = ITEMS;
    await tick();
    expect(component.currentMatch).toBe(ITEMS[2]);
  });
});
