import { fireEvent, render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { joinSync } from "../../../src/viz/Chart/sync.js";
import { user } from "../../utils/user";
import StateTimeline from "./StateTimeline.test.svelte";

const plain = (text: string | null | undefined) =>
  text?.replace(/\s+/g, " ").trim();
const spans = () =>
  Array.from(document.querySelectorAll<HTMLElement>(".bx--viz-timeline__span"));
const cursors = () =>
  Array.from(
    document.querySelectorAll<HTMLElement>(".bx--viz-timeline__cursor"),
  );

describe("StateTimeline", () => {
  it("reads as a table, with the state, times and duration of each span", () => {
    render(StateTimeline);

    const table = screen.getByRole("table", { name: "Machines" });
    const [press] = Array.from(table.querySelectorAll("tbody tr"));
    expect(press.querySelector("th")).toHaveTextContent("Press");
    expect(plain(press.querySelector("td")?.textContent)).toContain(
      "Off, Dec 14, 2026, 2:00 – 4:30 PM, 2h 30m",
    );
  });

  it("says the state, its times and its duration in the tooltip, until Escape", async () => {
    render(StateTimeline, { options: { selectable: true } });
    const tooltip = () => document.querySelector(".bx--viz-chart-tooltip");

    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(plain(tooltip()?.textContent)).toMatch(
      /^Off ?Start ?Dec 14, 2026.* 2:00 PM ?End ?Dec 14, 2026.* 4:30 PM ?Duration ?2h 30m$/,
    );
    await user.keyboard("{Escape}");
    expect(tooltip()).toBeNull();
  });

  it("moves through the spans with the keys and selects one", async () => {
    const onselect = vi.fn();
    const onhover = vi.fn();
    render(StateTimeline, { onselect, onhover, options: { selectable: true } });

    const buttons = screen.getAllByRole("button");
    expect(buttons.map((button) => button.tabIndex)).toEqual([0, -1, -1]);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(buttons[1]).toHaveFocus();
    expect(onhover).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "Press/1", state: "Off", index: 1 }),
    );
    await user.keyboard("{Enter}");
    expect(buttons[1]).toHaveAttribute("aria-pressed", "true");
    expect(onselect).toHaveBeenCalledWith(
      expect.objectContaining({
        row: "Press",
        duration: 9_000_000,
        originalEvent: expect.any(Event),
      }),
    );
    await user.keyboard("{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent(/^$/);
  });

  it("starts at the selected span with Tab", async () => {
    render(StateTimeline, {
      selected: "Welder/2",
      options: { selectable: true },
    });
    await user.tab();
    expect(screen.getByRole("button", { pressed: true })).toHaveFocus();
  });

  it("marks the moment another chart is at in each row", async () => {
    render(StateTimeline, { options: { syncId: "day" } });
    const heard = vi.fn();
    const other = joinSync("day", heard);

    other.publish({
      kind: "hover",
      x: Date.UTC(2026, 11, 14, 12),
      shown: true,
    });
    await tick();
    expect(cursors().map((cursor) => cursor.style.left)).toEqual([
      "50%",
      "50%",
    ]);
    other.publish({ kind: "hover", x: null, shown: false });
    await tick();
    expect(cursors()).toEqual([]);

    const track = spans()[0].parentElement as HTMLElement;
    vi.spyOn(track, "getBoundingClientRect").mockReturnValue(
      new DOMRect(100, 0, 200, 20),
    );
    await fireEvent.mouseMove(track, { clientX: 200 });
    expect(heard).toHaveBeenLastCalledWith({
      kind: "hover",
      x: Date.UTC(2026, 11, 14, 12),
      shown: true,
    });
    other.leave();
  });

  it("turns the other rows gray for a highlighted one, and nothing for a typo", () => {
    const { rerender } = render(StateTimeline, {
      options: { highlight: ["Press"] },
    });
    const colors = () =>
      spans().map((span) => span.style.getPropertyValue("--bx-viz-color"));

    expect(colors()).toEqual([
      "var(--cds-viz-success)",
      "var(--cds-viz-error)",
      "var(--cds-border-strong-01)",
    ]);
    return rerender({ options: { highlight: ["Pres"] } }).then(() =>
      expect(colors()[2]).toBe("var(--cds-viz-success)"),
    );
  });
});
