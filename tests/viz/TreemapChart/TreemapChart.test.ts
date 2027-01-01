import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { user } from "../../utils/user";
import TreemapChart from "./TreemapChart.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Cloud spend" });
const blocks = () =>
  Array.from(document.querySelectorAll<SVGGElement>(".bx--viz-block"));
const textOf = (block: Element) =>
  Array.from(block.querySelectorAll("tspan")).map((node) => node.textContent);
const colorOf = (block: SVGGElement) =>
  block.style.getPropertyValue("--bx-viz-color");
const cells = () =>
  Array.from(screen.getByRole("table").querySelectorAll("tr")).map((row) =>
    Array.from(row.children).map((cell) => cell.textContent?.trim()),
  );

describe("TreemapChart", () => {
  it("writes the name and the value of a block, and nothing in a sliver", () => {
    render(TreemapChart);

    expect(blocks().map(textOf)).toEqual([
      ["Compute", "4K"],
      ["Storage", "2K"],
      ["Warehouse", "4K"],
      [],
    ]);
  });

  it("colors by group, or in one color without groups", () => {
    const { unmount } = render(TreemapChart);

    const [compute, storage, warehouse] = blocks().map(colorOf);
    expect(storage).toBe(compute);
    expect(warehouse).not.toBe(compute);
    unmount();

    render(TreemapChart, { options: { group: undefined } });
    expect(new Set(blocks().map(colorOf)).size).toBe(1);
    expect(screen.queryByRole("button", { name: "Platform" })).toBeNull();
  });

  it("turns all but a group or a block gray, also in the legend", async () => {
    const GRAY = "var(--cds-border-strong-01)";
    const { rerender } = render(TreemapChart, {
      options: { highlight: ["Data"] },
    });
    const grays = () => blocks().map((block) => colorOf(block) === GRAY);
    const key = (name: string) =>
      screen.getByRole("button", { name }).outerHTML.includes(GRAY);

    expect(grays()).toEqual([true, true, false, true]);
    expect([key("Platform"), key("Data")]).toEqual([true, false]);

    await rerender({ options: { highlight: ["Platform/Storage"] } });
    expect(grays()).toEqual([true, false, true, true]);
    expect([key("Platform"), key("Data")]).toEqual([false, true]);

    await rerender({
      options: { highlight: ["Storage"], group: undefined },
    });
    expect(grays()).toEqual([true, true, false, true]);
  });

  it("leaves the colors for a typo, and gray when the group is hidden", async () => {
    const GRAY = "var(--cds-border-strong-01)";
    const grays = () => blocks().map((block) => colorOf(block) === GRAY);
    const { rerender } = render(TreemapChart, {
      options: { highlight: ["Dat"] },
    });
    expect(grays()).toEqual([false, false, false, false]);

    await rerender({ options: { highlight: ["Data"] }, hidden: ["Data"] });
    expect(grays()).toEqual([true, true, true]);
  });

  it("goes from block to block with the keys, and selects one", async () => {
    const onselect = vi.fn();
    render(TreemapChart, { options: { selectable: true }, onselect });

    expect(slider()).toHaveAccessibleDescription(
      "4 parts, 10K in all. Largest: Compute, 4K.",
    );
    slider().focus();
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Warehouse: 4K, 40%, Data",
    );

    await user.keyboard("{Enter}");
    expect(screen.getByTestId("selected")).toHaveTextContent("Data/Warehouse");
    expect(onselect).toHaveBeenLastCalledWith(
      expect.objectContaining({
        id: "Data/Warehouse",
        label: "Warehouse",
        group: "Data",
        value: 3950,
        originalEvent: expect.any(Event),
      }),
    );
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Warehouse: 4K, 40%, Data, selected",
    );

    await user.keyboard("{Enter}");
    expect(screen.getByTestId("selected").textContent).toBe("");
  });

  it("draws a line around the block under the pointer, and names its group", async () => {
    const onhover = vi.fn();
    render(TreemapChart, { onhover });

    await fireEvent.mouseEnter(blocks()[1]);
    expect(onhover).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "Platform/Storage", share: 0.2 }),
    );
    expect(document.querySelectorAll(".bx--viz-block-outline")).toHaveLength(1);
    await waitFor(() =>
      expect(
        document.querySelector(".bx--viz-chart-tooltip"),
      ).toHaveTextContent(/Platform\s*Storage\s*2K \(20%\)/),
    );

    await fireEvent.mouseLeave(blocks()[1]);
    expect(onhover).toHaveBeenLastCalledWith(null);
    expect(document.querySelector(".bx--viz-block-outline")).toBeNull();
  });

  it("keeps the color of a group inside of it, and leads back out", async () => {
    const { rerender } = render(TreemapChart);
    const color = colorOf(blocks()[2]);

    await rerender({ root: "Data" });
    expect(blocks().map(textOf)).toEqual([["Warehouse", "4K"]]);
    expect(colorOf(blocks()[0])).toBe(color);
    expect(screen.queryByRole("button", { name: "Platform" })).toBeNull();
    const trail = screen.getByRole("navigation", { name: "Cloud spend" });
    expect(trail).toHaveTextContent(/All teams\s*Data/);

    await user.click(screen.getByRole("button", { name: "All teams" }));
    expect(blocks()).toHaveLength(4);
    expect(slider()).toHaveFocus();
  });

  it("hides a group from the legend, but never the last one", async () => {
    const ontoggle = vi.fn();
    render(TreemapChart, { ontoggle });
    const color = colorOf(blocks()[2]);

    await user.click(screen.getByRole("button", { name: "Platform" }));
    expect(ontoggle).toHaveBeenLastCalledWith({
      series: "Platform",
      hidden: true,
    });
    expect(colorOf(blocks()[0])).toBe(color);

    await user.click(screen.getByRole("button", { name: "Web" }));
    await user.click(screen.getByRole("button", { name: "Data" }));
    expect(screen.getByTestId("hidden")).toHaveTextContent("Platform,Web");
    expect(blocks().map(textOf)).toEqual([["Warehouse", "4K"]]);
  });

  it("lists the group, the value and the share in the table", async () => {
    render(TreemapChart, { options: { toolbar: true } });

    await user.click(screen.getByRole("button", { name: "Show as table" }));
    expect(cells()).toEqual([
      ["Name", "Group", "Value", "Share"],
      ["Compute", "Platform", "4K", "40%"],
      ["Storage", "Platform", "2K", "20%"],
      ["Warehouse", "Data", "4K", "40%"],
      ["Edge", "Web", "50", "1%"],
    ]);
  });

  it("leaves a group hidden from an open table out of it", async () => {
    render(TreemapChart, { options: { view: "table" } });
    expect(cells()).toHaveLength(5);

    await user.click(screen.getByRole("button", { name: "Platform" }));
    expect(cells().map(([name]) => name)).toEqual([
      "Name",
      "Warehouse",
      "Edge",
    ]);
  });

  it("shows the state of the chart in place of a table without data", async () => {
    const shown = { view: "table", error: false, loading: false } as const;
    const data = [{ team: "Web", service: "Edge", cost: 50 }];
    const { rerender } = render(TreemapChart, {
      options: { ...shown, data: [] },
    });
    expect(screen.getByText("No data")).toBeVisible();
    expect(screen.queryByRole("table")).toBeNull();

    await rerender({ options: { ...shown, data, error: true } });
    expect(screen.getByText("Could not load this chart")).toBeVisible();

    await rerender({ options: { ...shown, data, loading: true } });
    expect(screen.queryByRole("table")).toBeNull();

    await rerender({ options: { ...shown, data } });
    expect(screen.getByRole("table")).toBeVisible();
  });

  it("shows the text or the slot of the error state, and of no data", async () => {
    const { rerender } = render(TreemapChart, { options: { data: [] } });
    expect(screen.getByText("No data")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();

    await rerender({ options: { data: [], error: true } });
    expect(screen.getByText("Could not load this chart")).toBeInTheDocument();
  });
});
