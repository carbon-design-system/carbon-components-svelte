import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import LogViewerSelection from "./LogViewerSelection.test.svelte";

const time = (second: number) => Date.UTC(2026, 11, 24, 9, 47, second);

const ITEMS = [
  { id: "a", number: 7, time: time(1), level: "info", text: "started" },
  { id: "b", time: time(2), level: "error", source: "db", text: "no\n  at x" },
  { id: "c", number: 9, text: "plain" },
  { id: "d", text: "without a button" },
  { number: 11, time: time(5), text: "without an \u001b[1mid\u001b[22m" },
];

const setup = (props = {}) =>
  render(LogViewerSelection, { items: ITEMS, ...props }).component;

const names = () =>
  screen
    .getAllByRole("button")
    .map((button) => button.getAttribute("aria-label"));

describe("LogViewer selection", () => {
  it("has a button for what has an id and a number or a time", () => {
    setup();
    expect(names()).toEqual([
      "Line 7, 10:47:01.000, Info",
      "10:47:02.000, Error",
      "Line 9",
    ]);
  });

  it("asks before the reader changes the selection", async () => {
    const onselect = vi.fn((event) => event.preventDefault());
    const component = setup({ onselect });
    await user.click(screen.getByRole("button", { name: "Line 9" }));
    expect(onselect.mock.calls[0][0].detail).toEqual({
      selection: { from: "c", to: "c" },
    });
    expect(component.selection).toBeNull();
  });

  it("keeps the selection of an item that doesn't show or isn't there", async () => {
    const selection = { from: "a", to: "c" };
    const component = setup({ selection });
    expect(component.selectedItems).toEqual(ITEMS.slice(0, 3));
    component.minLevel = "error";
    await tick();
    expect(component.selectedItems).toEqual([ITEMS[1]]);
    component.items = [];
    await tick();
    expect(component.selectedItems).toEqual([]);
    expect(component.getText()).toBe("");
    expect(component.selection).toEqual(selection);
  });

  it("gets the text of what is marked and shows, or of all that shows", async () => {
    const component = setup({ selection: { from: "a", to: "b" } });
    expect(component.getText()).toBe("started\nno\n  at x");
    expect(component.getText({ columns: true })).toBe(
      "2026-12-24T10:47:01.000+01:00 Info started\n" +
        "2026-12-24T10:47:02.000+01:00 Error db no\n  at x",
    );
    component.selection = null;
    await tick();
    expect(component.getText()).toMatch(/without an id$/);
    component.minLevel = "error";
    await tick();
    expect(component.getText()).toBe("no\n  at x");
  });
});
