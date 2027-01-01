import { render, screen, within } from "@testing-library/svelte";
import { rowTexts } from "../../utils/row-texts";
import { user } from "../../utils/user";
import RankBars from "./RankBars.test.svelte";

const cells = (id: string) => rowTexts(screen.getByTestId(id)).slice(1);

describe("RankBars", () => {
  it("is a captioned table of ranked rows, sorted by value", () => {
    render(RankBars);

    expect(screen.getByRole("table", { name: "Browser share" })).toBe(
      screen.getByTestId("basic"),
    );
    expect(cells("basic")).toEqual([
      ["1", "Chrome", "64"],
      ["2", "Safari", "19"],
      ["3", "Opera", "8"],
      ["4", "Edge", "5"],
      ["5", "Firefox", "4"],
    ]);
    expect(
      within(screen.getByTestId("basic"))
        .getAllByRole("columnheader")
        .map((th) => th.textContent),
    ).toEqual(["Rank", "Item", "Value"]);
  });

  it("reads a marked value in a column of its own, written as the values are", () => {
    render(RankBars, {
      data: [
        { id: "press", label: "Press", value: 30, marker: 45 },
        { id: "oven", label: "Oven", value: 10 },
      ],
    });

    expect(rowTexts(screen.getByTestId("basic"))).toEqual([
      ["Rank", "Item", "Usual", "Value"],
      ["1", "Press", "45", "30"],
      ["2", "Oven", "10"],
    ]);
    expect(cells("unsorted")[0]).toEqual(["Press", "45 pts", "30 pts"]);
    expect(cells("top")[0]).toEqual(["1", "Press", "113%", "75%"]);
  });

  it("keeps its caption and has no rows to read while it loads", () => {
    render(RankBars, { loading: true });

    const table = screen.getByRole("table", { name: "Browser share" });
    expect(table).toHaveAttribute("aria-busy", "true");
    expect(within(table).getAllByRole("row")).toHaveLength(1);
  });

  it.each([
    ["error", { error: true }, "Could not load this chart"],
    ["empty", { data: [] }, "No data"],
  ])("says so in place of the rows: %s", (_, props, text) => {
    render(RankBars, props);

    expect(cells("basic")).toEqual([[text]]);
  });

  it("sizes bars against the largest row and colors them", () => {
    render(RankBars);

    const root = screen.getByTestId("basic");
    const rows = Array.from(
      root.querySelectorAll<HTMLElement>(".bx--viz-rank-bars__row"),
    );
    expect(rows[0].style.getPropertyValue("--bx-viz-pct")).toBe("100");
    expect(rows[3].style.getPropertyValue("--bx-viz-pct")).toBe("7.8125");
    expect(rows[1].style.getPropertyValue("--bx-viz-color")).toBe(
      "var(--cds-viz-success)",
    );
  });

  it("grays the rows that aren't highlighted", async () => {
    const { rerender } = render(RankBars, { highlight: ["safari"] });
    const gray = (id = "basic") =>
      Array.from(
        screen
          .getByTestId(id)
          .querySelectorAll<HTMLElement>(".bx--viz-rank-bars__row"),
        (row) =>
          row.style.getPropertyValue("--bx-viz-color").includes("border"),
      );
    expect(gray()).toEqual([true, false, true, true, true]);
    await rerender({ highlight: ["netscape"] });
    expect(gray()).toEqual([false, false, false, false, false]);

    await rerender({ highlight: ["edge"] });
    expect(gray()).toEqual([true, true, true, false, true]);
    // Edge is one of the rest here, so no row shows it.
    expect(gray("top")).toEqual([false, false, false, false]);
  });

  it("links a row that has an href", () => {
    render(RankBars);

    expect(
      within(screen.getByTestId("basic")).getByRole("link", { name: "Chrome" }),
    ).toHaveAttribute("href", "/chrome");
  });

  it("keeps the top rows, folds the rest, and writes shares", () => {
    render(RankBars);

    const root = screen.getByTestId("top");
    expect(cells("top")).toEqual([
      ["1", "Chrome", "64%"],
      ["2", "Safari", "19%"],
      ["3", "Opera", "8%"],
      ["Rest", "9%"],
    ]);
    expect(root).toHaveClass("bx--viz-rank-bars--sm");
    expect(root.style.getPropertyValue("--bx-viz-color")).toBe(
      "var(--cds-viz-cat-03)",
    );
    const other = root.querySelector<HTMLElement>(
      ".bx--viz-rank-bars__row--other",
    );
    expect(other?.style.getPropertyValue("--bx-viz-color")).toBe(
      "var(--cds-viz-neutral)",
    );
  });

  it("writes exact numbers by default", () => {
    render(RankBars, { data: [{ id: "a", label: "A", value: 6321 }] });

    expect(cells("basic")).toEqual([["1", "A", "6,321"]]);
  });

  it("keeps the input order, hides ranks, and formats values", () => {
    render(RankBars);

    expect(cells("unsorted")[0]).toEqual(["Edge", "5 pts"]);
    expect(
      within(screen.getByTestId("unsorted")).getAllByRole("columnheader"),
    ).toHaveLength(2);
  });

  it("renders no buttons unless selectable", () => {
    render(RankBars);

    expect(
      within(screen.getByTestId("basic")).queryAllByRole("button"),
    ).toEqual([]);
  });

  it("selects by click and keyboard with one tab stop", async () => {
    const onselect = vi.fn();
    const onhover = vi.fn();
    render(RankBars, { props: { onselect, onhover } });

    const buttons = within(screen.getByTestId("selectable")).getAllByRole(
      "button",
    );
    expect(buttons.map((b) => b.tabIndex)).toEqual([0, -1, -1]);

    await user.click(buttons[1]);
    expect(buttons[1]).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("selected")).toHaveTextContent("safari");
    expect(onselect.mock.calls[0][0]).toMatchObject({
      row: { item: { id: "safari" }, rank: 2 },
      originalEvent: expect.any(Event),
    });
    expect(onhover).toHaveBeenCalledWith(expect.objectContaining({ rank: 2 }));

    await user.keyboard("{ArrowDown}");
    expect(buttons[2]).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByTestId("selected")).toHaveTextContent("opera");
  });
});
