import { render, screen, within } from "@testing-library/svelte";
import { user } from "../../utils/user";
import FunnelCompare from "./FunnelCompare.test.svelte";

const table = () =>
  screen.getByRole("table", { name: "Signup funnel by channel" });
const rowText = () =>
  within(table())
    .getAllByRole("row")
    .map((row) =>
      Array.from(row.children)
        .map((cell) => cell.textContent?.replace(/\s+/g, " ").trim() ?? "")
        .filter(Boolean),
    );
const pcts = () =>
  Array.from(
    table().querySelectorAll<HTMLElement>(
      "tbody .bx--viz-funnel-compare__cell",
    ),
  ).map((cell) =>
    Math.round(Number(cell.style.getPropertyValue("--bx-viz-pct"))),
  );

describe("FunnelCompare", () => {
  it("lines stages up by id across funnels and closes with each overall rate", () => {
    render(FunnelCompare);

    expect(rowText()).toEqual([
      ["Stage", "Organic", "Paid"],
      ["Visit", "10K", "8K"],
      ["Signup", "6K", "3K"],
      ["Trial", "None –", "1.5K"],
      ["Paid", "1.2K", "640"],
      ["Overall conversion", "12%", "8%"],
    ]);
  });

  it("scales every bar against the largest stage of any funnel", () => {
    render(FunnelCompare);

    expect(pcts()).toEqual([100, 80, 60, 30, 0, 15, 12, 6]);
  });

  it("scales each funnel against its own largest stage when independent", () => {
    render(FunnelCompare, { scale: "independent" });

    expect(pcts()).toEqual([100, 100, 60, 38, 0, 19, 12, 8]);
  });

  it("drops the footer without a rate", () => {
    render(FunnelCompare, { rate: "none" });

    expect(table().querySelector("tfoot")).toBeNull();
  });

  it("keeps its caption and has no stages to read while it loads", () => {
    render(FunnelCompare, { loading: true });

    expect(table()).toHaveAttribute("aria-busy", "true");
    expect(rowText()[0]).toEqual(["Stage", "Organic", "Paid"]);
    expect(within(table()).getAllByRole("row")).toHaveLength(1);
  });

  it.each([
    ["error", { error: true }, "Could not load this chart"],
    ["empty", { funnels: [] }, "No data"],
  ])("says so in place of the stages: %s", (_, props, text) => {
    render(FunnelCompare, props);

    expect(rowText().slice(1)).toEqual([[text]]);
  });

  it("colors a funnel's bars by its own color", () => {
    render(FunnelCompare);

    const cells = table().querySelectorAll<HTMLElement>(
      ".bx--viz-funnel-compare__cell",
    );
    expect(cells[0].style.getPropertyValue("--bx-viz-color")).toBe("");
    expect(cells[1].style.getPropertyValue("--bx-viz-color")).toBe(
      "var(--cds-viz-success)",
    );
  });

  it("is a set of named toggles with one tab stop when selectable", async () => {
    const onselect = vi.fn();
    render(FunnelCompare, { selectable: true, onselect });

    const buttons = within(table()).getAllByRole("button");
    // Seven bars: the organic funnel has no trial stage.
    expect(buttons).toHaveLength(7);
    expect(buttons.map((button) => button.tabIndex)).toEqual([
      0, -1, -1, -1, -1, -1, -1,
    ]);
    expect(buttons[1]).toHaveAccessibleName("Paid, Visit: 8K");

    buttons[0].focus();
    await user.keyboard("{ArrowRight}{Enter}");
    expect(onselect).toHaveBeenCalledWith(
      expect.objectContaining({
        funnel: { id: "paid", label: "Paid" },
        stage: expect.objectContaining({ index: 0 }),
      }),
    );
    expect(screen.getByTestId("selected")).toHaveTextContent("paid/visit");
    expect(buttons[1]).toHaveAttribute("aria-pressed", "true");
  });

  it("moves by row with the arrow keys, over a funnel that lacks the stage", async () => {
    render(FunnelCompare, { selectable: true });

    const buttons = within(table()).getAllByRole("button");
    buttons.forEach((button, i) => {
      // Two columns, where the first has no bar in the third row.
      const cell = i < 4 ? i : i + 1;
      button.getBoundingClientRect = () =>
        new DOMRect((cell % 2) * 100, Math.floor(cell / 2) * 20, 90, 16);
    });
    buttons[0].focus();
    await user.keyboard("{ArrowDown}");
    expect(buttons[2]).toHaveFocus();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(buttons[6]).toHaveFocus();
    expect(buttons[6]).toHaveAttribute("tabindex", "0");
  });
});
