import { render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import { showTable } from "../table-view";
import CalendarHeatmap from "./CalendarHeatmap.test.svelte";

describe("CalendarHeatmap", () => {
  it("reads each day with its sum, and one without data apart from a zero", () => {
    render(CalendarHeatmap, { options: { format: {} } });

    const row = screen.getByRole("rowheader", { name: "Mon" }).closest("tr");
    expect(row).toHaveTextContent("Monday, March 2: 1,500");
    expect(row).toHaveTextContent("Monday, March 9: No data");
  });

  it("says the date and the value in the tooltip, until Escape", async () => {
    render(CalendarHeatmap, { options: { selectable: true, format: {} } });
    const tooltip = () => document.querySelector(".bx--viz-chart-tooltip");

    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(tooltip()).toHaveTextContent(
      /^Wednesday, March 11\s*Parts\s*No data$/,
    );
    await user.keyboard("{ArrowLeft}");
    expect(tooltip()).toHaveTextContent(/^Wednesday, March 4\s*Parts\s*900$/);
    await user.keyboard("{Escape}");
    expect(tooltip()).toBeNull();
  });

  it("moves by date, and stays in the year at its ends", async () => {
    render(CalendarHeatmap, { options: { selectable: true } });
    const day = () =>
      document.activeElement?.closest("[data-day]")?.getAttribute("data-day");

    await user.tab();
    await user.keyboard("{End}");
    expect(day()).toBe("2026-12-31");
    await user.keyboard("{ArrowRight}{ArrowDown}");
    expect(day()).toBe("2026-12-31");
    await user.keyboard("{Home}{ArrowLeft}{ArrowUp}");
    expect(day()).toBe("2026-01-01");
    // From Saturday to Sunday, in the next column.
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(day()).toBe("2026-01-04");
  });

  it("starts at the last day with data, moves by day and week, and selects", async () => {
    const onselect = vi.fn();
    render(CalendarHeatmap, { onselect, options: { selectable: true } });

    await user.tab();
    expect(document.activeElement).toHaveAccessibleName(/^Wednesday, March 4/);
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toHaveAccessibleName(/^Wednesday, March 11/);
    await user.keyboard("{ArrowLeft}{Enter}");
    expect(onselect).toHaveBeenCalledWith({
      day: "2026-03-04",
      value: 900,
      rows: [{ day: "2026-03-04", parts: 900 }],
      originalEvent: expect.any(Event),
    });
    expect(document.activeElement).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("status")).toHaveTextContent("2026-03-04");
  });

  it("lists the days with a value as a table, by date", async () => {
    const { rerender } = render(CalendarHeatmap, {
      options: { toolbar: true, format: {} },
    });

    expect(await showTable()).toEqual([
      ["Day", "Parts"],
      ["Monday, March 2, 2026", "1,500"],
      ["Wednesday, March 4, 2026", "900"],
    ]);

    await rerender({ data: [{ day: "2026-03-05", parts: 70 }] });
    expect(screen.getAllByRole("cell").at(-1)).toHaveTextContent(/^70$/);
  });
});
