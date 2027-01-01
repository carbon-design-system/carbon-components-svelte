import { render, screen, within } from "@testing-library/svelte";
import { user } from "../../utils/user";
import { showTable } from "../table-view";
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

  it("turns all but the named tasks gray, by id, name or workstream", async () => {
    const grays = () =>
      Array.from(
        document.querySelectorAll("tr.bx--viz-gantt__task--context th"),
      ).map((name) => plain(name.textContent));
    const { rerender } = render(GanttChart, {
      options: { highlight: ["bay", "Build the press"] },
    });
    expect(grays()).toEqual(["Lay the power line"]);

    await rerender({ options: { highlight: ["Hall"] } });
    expect(grays()).toEqual(["Build the press"]);

    await rerender({ options: { highlight: ["Hal"] } });
    expect(grays()).toEqual([]);
  });

  it("draws a red link over a gray one, and those of a hovered task last", async () => {
    const task = { stream: "Hall", done: 0 };
    const onTop = () =>
      Array.from(document.querySelectorAll(".bx--viz-gantt__link"))
        .at(-1)
        ?.classList.contains("bx--viz-gantt__link--early");
    render(GanttChart, {
      data: [
        {
          ...task,
          id: "power",
          name: "Power",
          start: "2026-11-23",
          end: "2026-12-09",
        },
        {
          ...task,
          id: "build",
          name: "Build",
          start: "2026-11-16",
          end: "2026-12-10",
        },
        {
          ...task,
          id: "connect",
          name: "Connect",
          start: "2026-12-11",
          end: "2026-12-18",
          after: ["power", "build"],
        },
      ],
      options: { highlight: ["power"] },
    });
    expect(onTop()).toBe(true);

    await user.hover(screen.getByRole("rowheader", { name: "Build" }));
    expect(onTop()).toBe(false);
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

  it("writes columns before and after the bars", () => {
    render(GanttChart, {
      options: {
        columns: [
          { key: "owner", header: "Owner", place: "start" },
          { key: "done", header: "Share", format: { style: "percent" } },
        ],
      },
    });
    const table = within(screen.getByRole("table", { name: "Plan" }));
    expect(
      table.getAllByRole("columnheader").map((cell) => plain(cell.textContent)),
    ).toEqual(["Task", "Owner", "Dates", "Share"]);
    const cells = (name: string) =>
      within(table.getByRole("row", { name: new RegExp(`^${name}`) }))
        .getAllByRole("cell")
        .map((cell) => plain(cell.textContent));
    expect(cells("Clear the bay")).toEqual(["", "Nov 2 – 13, Done", "100%"]);
    expect(cells("Build the press")).toEqual([
      "",
      "Nov 16 – Dec 18, Planned",
      "0%",
    ]);
  });

  it("gives the cell slot its task", () => {
    render(GanttChart, {
      withCell: true,
      options: { columns: [{ key: "stream", header: "Where" }] },
    });
    expect(
      screen.getAllByTestId("cell").map((cell) => plain(cell.textContent)),
    ).toEqual(["bay Hall", "power Hall", "build Press"]);
  });

  it("tells the closed time once, and lists a name without room once", () => {
    render(GanttChart, {
      options: {
        closed: [
          { from: "2026-11-07", to: "2026-11-08" },
          { from: "2026-11-11", to: "2026-11-11", label: "Holiday" },
          { from: "2026-11-26", to: "2026-11-26", label: "Holiday" },
          { from: "2026-11-30", to: "2026-12-10", label: "Freeze" },
          { from: "2027-03-01", to: "2027-03-02", label: "Later" },
        ],
      },
    });
    expect(
      plain(
        document.getElementById(
          screen
            .getByRole("table", { name: "Plan" })
            .getAttribute("aria-describedby") ?? "",
        )?.textContent,
      ),
    ).toBe("Holiday, Nov 11; Holiday, Nov 26; Freeze, Nov 30 – Dec 10");
    expect(legend()).toEqual(["Done", "Planned", "Late", "Holiday"]);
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

  it("shows dates with their year, the state and its columns as a table", async () => {
    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue();
    render(GanttChart, {
      data: [
        {
          id: "bay",
          name: "Clear the bay",
          stream: "Hall",
          start: "2026-11-02",
          end: "2026-11-13",
          done: 0.7,
        },
        {
          id: "lift",
          name: "Rent a lift",
          stream: "Hall",
          done: 0,
          after: ["bay"],
        },
      ],
      options: {
        toolbar: { copy: true },
        columns: [{ key: "done", header: "Share", align: "end" }],
      },
    });

    expect(await showTable()).toEqual([
      [
        "Task",
        "Group",
        "Start",
        "End",
        "State",
        "Progress",
        "Waits for",
        "Share",
      ],
      [
        "Clear the bay",
        "Hall",
        "Nov 2, 2026",
        "Nov 13, 2026",
        "31 days late",
        "70%",
        "–",
        "0.7",
      ],
      ["Rent a lift", "Hall", "–", "–", "Planned", "0%", "Clear the bay", "0"],
    ]);

    await user.click(screen.getByRole("button", { name: "Copy data" }));
    expect(writeText.mock.calls[0][0].split("\r\n")[2]).toBe(
      "Rent a lift\tHall\t\t\tPlanned\t0\tClear the bay\t0",
    );
  });
});
