import { render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import { showTable } from "../table-view";
import EventTimeline from "./EventTimeline.test.svelte";

// Some versions of the date formatter write "at" before the time.
const plain = (text: string | null | undefined) =>
  text?.replace(/\s+/g, " ").replaceAll(" at ", ", ").trim();
/** What a screen reader hears of each mark, by row. */
const marks = () =>
  Object.fromEntries(
    Array.from(document.querySelectorAll("tbody tr"), (row) => [
      row.querySelector("th")?.textContent,
      Array.from(row.querySelectorAll(".bx--visually-hidden"), (mark) =>
        plain(mark.textContent),
      ),
    ]),
  );
const legend = () =>
  Array.from(document.querySelectorAll(".bx--viz-legend__name"), (entry) =>
    plain(entry.textContent),
  );
const tooltip = () =>
  plain(document.querySelector(".bx--viz-chart-tooltip")?.textContent);

describe("EventTimeline", () => {
  it("has a row for each kind, and one mark for events that would touch", () => {
    render(EventTimeline);
    expect(screen.getByRole("table", { name: "Events" })).toBeInTheDocument();
    expect(marks()).toEqual({
      Alarm: [
        "Too hot, Dec 14, 2026, 6:00 AM",
        "2 events. Pressure low, Dec 14, 2026, 4:00 PM. Stopped, Dec 14, 2026, 4:05 PM",
      ],
      Repair: [
        "New hose, Dec 14, 2026, 12:00 PM",
        "New valve, Dec 14, 2026, 6:00 PM",
      ],
    });
    expect(legend()).toEqual([]);
  });

  it("names the kinds in the legend and in each mark with a `row`", () => {
    render(EventTimeline, { options: { row: "machine", size: "lg" } });
    expect(Object.keys(marks())).toEqual(["Press", "Welder"]);
    expect(marks().Press[0]).toBe("Alarm: Too hot, Dec 14, 2026, 6:00 AM");
    expect(legend()).toEqual(["Repair", "Alarm"]);
  });

  it("goes through the marks with the keys, and selects all of one", async () => {
    const onselect = vi.fn();
    const onhover = vi.fn();
    render(EventTimeline, { onselect, onhover, options: { selectable: true } });
    await user.tab();
    await user.keyboard("{ArrowRight}");
    const mark = screen.getByRole("button", { name: /^2 events/ });
    expect(mark).toHaveFocus();
    expect(tooltip()).toBe(
      "Alarm Pressure low Dec 14, 4:00 PM Stopped Dec 14, 4:05 PM",
    );
    const events = [
      expect.objectContaining({ id: "Alarm/2", label: "Pressure low" }),
      expect.objectContaining({
        id: "Alarm/3",
        row: "Alarm",
        kind: "Alarm",
        label: "Stopped",
        at: Date.UTC(2026, 11, 14, 16, 5),
        index: 3,
      }),
    ];
    expect(onhover).toHaveBeenLastCalledWith({ events });

    await user.keyboard("{Escape}");
    expect(tooltip()).toBeUndefined();
    await user.keyboard("{Enter}");
    expect(onselect).toHaveBeenCalledWith({
      events,
      originalEvent: expect.any(Event),
    });
    expect(mark).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Alarm/2");
  });

  it("shows which mark a selected event is in", async () => {
    render(EventTimeline, {
      selected: "Alarm/3",
      options: { selectable: true },
    });
    const mark = screen.getByRole("button", { name: /^2 events/ });
    expect(mark).toHaveAttribute("aria-pressed", "true");
    await user.tab();
    expect(mark).toHaveFocus();
    await user.click(mark);
    expect(screen.getByRole("status")).toHaveTextContent(/^$/);
  });

  it("lists six events of a mark, and counts the rest", () => {
    render(EventTimeline, {
      data: Array.from({ length: 1500 }, (_, i) => ({
        kind: "Alarm",
        machine: "Press",
        time: new Date(Date.UTC(2026, 11, 14, 6, 0, i)).toISOString(),
        text: "Too hot",
      })),
      options: {
        domain: ["2026-12-01", "2026-12-31"],
        selectable: true,
      },
    });
    const name = screen.getByRole("button").getAttribute("aria-label");
    expect(name).toMatch(/^1,500 events\. /);
    expect(name?.match(/Too hot/g)).toHaveLength(6);
    expect(name).toMatch(/\. 1,494 more$/);
  });

  it("gives a mark for several kinds the color of the worst", () => {
    const colorOf = (...kinds: string[]) => {
      const { unmount } = render(EventTimeline, {
        data: kinds.map((kind) => ({
          kind,
          machine: "Press",
          time: "2026-12-14T06:00Z",
          text: "",
        })),
        options: {
          row: "machine",
          kinds: { Repair: "success", Drift: "warning", Alarm: "error" },
        },
      });
      const color = document
        .querySelector<HTMLElement>(".bx--viz-timeline__event")
        ?.style.getPropertyValue("--bx-viz-color");
      unmount();
      return color;
    };
    expect(colorOf("Repair", "Drift", "Alarm")).toBe(colorOf("Alarm"));
    expect(colorOf("Repair", "Drift")).toBe(colorOf("Drift"));
    expect(colorOf("Repair", "Check")).toBe("");
  });

  it("goes without a name for an event without a row or a kind", () => {
    render(EventTimeline, {
      data: [{ time: "2026-12-14T06:00Z", text: "Hot" }],
      options: { row: "machine" },
    });
    expect(marks()).toEqual({ "": ["Event: Hot, Dec 14, 2026, 6:00 AM"] });
    expect(legend()).toEqual(["Event"]);
  });

  it("puts a single event in the middle", () => {
    render(EventTimeline, {
      data: [
        { kind: "Alarm", machine: "", time: "2026-12-14T06:00Z", text: "Hot" },
      ],
    });
    expect(
      document.querySelector<HTMLElement>(".bx--viz-timeline__event")?.style
        .left,
    ).toBe("50%");
  });

  it("goes without a row that is gone", async () => {
    const { rerender } = render(EventTimeline);
    await rerender({
      data: [
        {
          kind: "Check",
          machine: "",
          time: "2026-12-14T06:00Z",
          text: "Daily",
        },
      ],
    });
    expect(marks()).toEqual({ Check: ["Daily, Dec 14, 2026, 6:00 AM"] });
  });

  it("lists each event as a table, also those that share a mark", async () => {
    render(EventTimeline, { options: { row: "machine", toolbar: true } });

    expect(await showTable()).toEqual([
      ["Row", "Kind", "Event", "Time"],
      ["Press", "Alarm", "Too hot", "Dec 14, 2026, 6:00 AM"],
      ["Press", "Repair", "New hose", "Dec 14, 2026, 12:00 PM"],
      ["Welder", "Alarm", "Pressure low", "Dec 14, 2026, 4:00 PM"],
      ["Welder", "Alarm", "Stopped", "Dec 14, 2026, 4:05 PM"],
      ["Welder", "Repair", "New valve", "Dec 14, 2026, 6:00 PM"],
    ]);
  });
});
