import { render, screen, waitFor, within } from "@testing-library/svelte";
import { user } from "../../utils/user";
import Heatmap from "./Heatmap.test.svelte";
import HeatmapHeads from "./HeatmapHeads.test.svelte";

const table = () => screen.getByRole("table", { name: "Requests by day" });
const tooltip = () => document.querySelector(".bx--viz-chart-tooltip");
const texts = (role: string) =>
  within(table())
    .getAllByRole(role)
    .map((cell) => cell.textContent?.trim());
const colorOf = (cell: HTMLElement) =>
  cell.style.getPropertyValue("--bx-viz-color");

describe("Heatmap", () => {
  it("is a table with headers and a value in every cell", () => {
    render(Heatmap);

    expect(texts("columnheader")).toEqual(["Block", "Mon", "Tue", "Wed"]);
    expect(texts("rowheader")).toEqual(["AM", "PM"]);
    expect(texts("cell")).toEqual(["0", "10", "No data", "4", "No data", "6"]);
  });

  it("says a value in the tooltip, unless it is written in the cell", async () => {
    const { unmount } = render(Heatmap);
    const cells = () => within(table()).getAllByRole("cell");

    await user.hover(cells()[1]);
    await waitFor(() =>
      expect(tooltip()).toHaveTextContent(/^AM, Tue\s*Requests\s*10$/),
    );
    await user.hover(cells()[2]);
    expect(tooltip()).toHaveTextContent(/^AM, Wed\s*Requests\s*No data$/);
    await user.hover(within(table()).getByRole("rowheader", { name: "AM" }));
    expect(tooltip()).toBeNull();
    unmount();

    render(Heatmap, { options: { cellLabels: true } });
    await user.hover(cells()[2]);
    await waitFor(() => expect(tooltip()).toHaveTextContent("No data"));
    await user.hover(cells()[1]);
    expect(tooltip()).toBeNull();
  });

  it("follows the keys with its tooltip, until an Escape that stays in the chart", async () => {
    const onkeydown = vi.fn();
    document.body.addEventListener("keydown", onkeydown);
    render(Heatmap, { options: { selectable: true, valueLabel: "Calls" } });

    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(tooltip()).toHaveTextContent(/^AM, Tue\s*Calls\s*10$/);
    onkeydown.mockClear();
    await user.keyboard("{Escape}");
    expect(tooltip()).toBeNull();
    expect(onkeydown).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(onkeydown).toHaveBeenCalledTimes(1);
    document.body.removeEventListener("keydown", onkeydown);
  });

  it("keeps room in every column for its header, and for a value that is written", () => {
    render(Heatmap, {
      data: [{ day: "Mon", block: "AM", requests: 1_234_567 }],
      options: { cellLabels: true },
    });
    // "1.2M" is wider than "Mon".
    expect(table().style.getPropertyValue("--bx-viz-column-chars")).toBe("4");
  });

  it("colors by value, and centers a diverging palette on the domain", () => {
    const { unmount } = render(Heatmap);
    const first = within(table()).getAllByRole("cell");
    expect(colorOf(first[0])).toBe("var(--cds-viz-seq-blue-02)");
    expect(colorOf(first[1])).toBe("var(--cds-viz-seq-blue-11)");
    unmount();

    render(Heatmap, { options: { palette: "red-cyan", domain: [-10, 10] } });
    expect(colorOf(within(table()).getAllByRole("cell")[0])).toBe(
      "var(--cds-viz-div-red-cyan-09)",
    );
  });

  it("makes the area of a circle follow the value", () => {
    render(Heatmap, { options: { shape: "circle" } });
    const parts = Array.from(
      table().querySelectorAll<HTMLElement>(".bx--viz-heatmap__circle"),
    ).map((circle) => Number(circle.style.getPropertyValue("--bx-viz-part")));
    // Zero has no circle.
    expect(parts).toEqual([1, 0.632, 0.775]);
  });

  it("selects a cell, with one tab stop and arrow keys", async () => {
    const onselect = vi.fn();
    render(Heatmap, { onselect, options: { selectable: true } });
    const buttons = within(table()).getAllByRole("button");
    expect(buttons.map((button) => button.tabIndex)).toEqual([0, -1, -1, -1]);

    await user.tab();
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}{Enter}");
    expect(
      within(table()).getByRole("button", { name: "PM, Wed: 6" }),
    ).toHaveFocus();
    expect(buttons[3]).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("selected")).toHaveTextContent("PM/Wed");
    expect(onselect.mock.calls[0][0]).toMatchObject({
      cell: { row: "PM", column: "Wed", value: 6 },
    });

    await user.keyboard("{Enter}");
    expect(buttons[3]).toHaveAttribute("aria-pressed", "false");
  });

  it("keeps the names of rows and columns when slots draw their heads", () => {
    render(HeatmapHeads);

    const [column] = screen.getAllByRole("columnheader", { name: "Hana Mori" });
    expect(column).toHaveTextContent(/^H$/);
    const row = screen.getByRole("rowheader", { name: "Ada Lind" });
    expect(within(row).getByRole("link", { name: "A" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ada Lind, Hana Mori: 12" }),
    ).toBeInTheDocument();
  });

  it.each([
    { name: "no data", props: { data: [] }, text: "No data" },
    {
      name: "an error",
      props: { options: { error: true } },
      text: "Could not load this chart",
    },
  ])("says so with $name, and keeps its title", ({ props, text }) => {
    render(Heatmap, props);
    const figure = screen.getByRole("figure");
    expect(figure.querySelector("figcaption")).toHaveTextContent(
      "Requests by day",
    );
    expect(within(figure).getByText(text)).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });
});
