import { render, screen, within } from "@testing-library/svelte";
import { user } from "../../utils/user";
import GanttChart from "./GanttChart.test.svelte";

/** ICU writes a range with thin spaces. */
const plain = (text: string | null | undefined) =>
  text?.replace(/\s+/g, " ").trim();
const rows = () =>
  within(screen.getByRole("table", { name: "Plan" }))
    .getAllByRole("row")
    .slice(1)
    .map((row) => plain(row.textContent));
const tooltip = () =>
  plain(document.querySelector(".bx--viz-chart-tooltip")?.textContent);
const legend = () =>
  Array.from(document.querySelectorAll(".bx--viz-legend__name")).map((entry) =>
    plain(entry.textContent),
  );
const faded = () =>
  Array.from(document.querySelectorAll("tr.bx--viz-gantt__faded th")).map(
    (name) => plain(name.textContent),
  );

describe("GanttChart", () => {
  it("is a table that says when, how far, how late and after what", () => {
    render(GanttChart);
    expect(rows()).toEqual([
      "Hall",
      "Clear the bay Nov 2 – 13, Done",
      expect.stringMatching(
        /^Lay the power line .*Nov 23 – Dec 9, 5 days late, 70%, Waits for Clear the bay$/,
      ),
      "Press",
      "Build the press Nov 16 – Dec 18, Planned",
    ]);
    expect(legend()).toEqual(["Done", "Planned", "Late"]);
  });

  it("keeps what a task waits for, and fades the rest", async () => {
    const onhover = vi.fn();
    render(GanttChart, { onhover });
    await user.hover(screen.getByRole("rowheader", { name: "Clear the bay" }));
    expect(faded()).toEqual(["Build the press"]);
    expect(onhover).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "bay", state: "done", progress: 1 }),
    );
    await user.unhover(
      screen.getByRole("rowheader", { name: "Clear the bay" }),
    );
    expect(faded()).toEqual([]);
    expect(onhover).toHaveBeenLastCalledWith(null);
  });

  it("moves with the keys in the order that is drawn, and selects", async () => {
    const onselect = vi.fn();
    render(GanttChart, {
      onselect,
      selected: "bay",
      options: { selectable: true },
    });
    await user.tab();
    expect(
      screen.getByRole("button", { name: /^Clear the bay/ }),
    ).toHaveFocus();
    await user.keyboard("{ArrowDown}");
    const next = screen.getByRole("button", { name: /^Lay the power line/ });
    expect(next).toHaveFocus();
    expect(tooltip()).toBe(
      "Lay the power line 5 days late 70% Nov 23 – Dec 9 17d Waits for Clear the bay",
    );
    await user.keyboard("{Escape}");
    expect(tooltip()).toBeUndefined();

    await user.keyboard("{Enter}");
    expect(next).toHaveAttribute("aria-pressed", "true");
    expect(onselect).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "power",
        daysLate: 5,
        waitsFor: ["bay"],
        originalEvent: expect.any(Event),
      }),
    );
    await user.keyboard("{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent(/^$/);
  });

  it("says what has no dates, and what isn't over yet", async () => {
    const onhover = vi.fn();
    const own = { stream: "", done: 0 };
    render(GanttChart, {
      onhover,
      options: { today: undefined },
      data: [
        {
          ...own,
          id: "a",
          name: "Dig",
          start: "2026-11-02",
          end: "2026-11-13",
        },
        {
          ...own,
          id: "b",
          name: "Paint",
          start: "2026-11-02",
          end: "2026-11-04",
        },
        {
          ...own,
          id: "c",
          name: "Build",
          start: "2026-11-09",
          end: "2026-11-20",
          after: ["b", "a"],
        },
        { ...own, id: "d", name: "Open", start: "2026-11-23", after: ["c"] },
      ],
    });
    expect(rows().slice(2)).toEqual([
      "Build Nov 9 – 20, Planned, Waits for Paint; Dig, not over yet",
      "Open No dates, Planned, Waits for Build",
    ]);
    await user.hover(screen.getByRole("rowheader", { name: "Open" }));
    expect(onhover).toHaveBeenLastCalledWith(
      expect.objectContaining({ from: null, to: null, duration: null }),
    );
  });

  it("goes without a task that is gone", async () => {
    const { rerender } = render(GanttChart, { options: { selectable: true } });
    await user.tab();
    await user.keyboard("{ArrowDown}");
    await rerender({
      data: [
        {
          id: "build",
          name: "Build the press",
          stream: "Press",
          start: "2026-11-16",
          end: "2026-12-18",
          done: 0,
        },
      ],
    });
    expect(tooltip()).toBeUndefined();
    expect(faded()).toEqual([]);
    expect(
      screen.getByRole("button", { name: /^Build the press/ }),
    ).toHaveAttribute("tabindex", "0");
  });
});
