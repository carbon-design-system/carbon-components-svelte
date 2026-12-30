import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { user } from "../../utils/user";
import ChoroplethChart from "./ChoroplethChart.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Sales" });
const said = () => slider().getAttribute("aria-valuetext");
const regions = () =>
  Array.from(document.querySelectorAll(".bx--viz-map__region"));
const key = () => document.querySelector(".bx--viz-heatmap__legend");
const cells = () =>
  Array.from(screen.getByRole("table").querySelectorAll("tr")).map((row) =>
    Array.from(row.children).map((cell) => cell.textContent?.trim()),
  );

describe("ChoroplethChart", () => {
  it("goes through the regions by name, and says their values", async () => {
    const onhover = vi.fn();
    render(ChoroplethChart, { onhover });
    expect(said()).toBe("3 regions, 2 with a value.");

    slider().focus();
    await user.keyboard("{ArrowRight}");
    expect(said()).toBe("Central: No data");
    await user.keyboard("{ArrowDown}");
    expect(said()).toBe("East: 100");
    expect(onhover).toHaveBeenLastCalledWith({
      id: "east",
      label: "East",
      value: 100,
      rows: [{ area: "east", sales: 100 }],
      feature: expect.objectContaining({ id: "east" }),
    });

    await user.keyboard("{Escape}");
    expect(onhover).toHaveBeenLastCalledWith(null);
  });

  it("shows the region under the pointer in a tooltip", async () => {
    render(ChoroplethChart);
    await fireEvent.mouseEnter(regions()[2]);
    await fireEvent.mouseMove(regions()[2]);
    await waitFor(() =>
      expect(
        document.querySelector(".bx--viz-chart-tooltip"),
      ).toHaveTextContent(/West\s*40/),
    );
  });

  it("selects a region on a click or with Enter when `selectable`", async () => {
    const onselect = vi.fn();
    const { rerender } = render(ChoroplethChart, { onselect });
    await user.click(regions()[2]);
    expect(onselect).not.toHaveBeenCalled();

    await rerender({ options: { selectable: true } });
    await user.click(regions()[2]);
    expect(onselect).toHaveBeenCalledWith({
      id: "west",
      label: "West",
      value: 40,
      rows: [
        { area: "west", sales: 10 },
        { area: "west", sales: 30 },
      ],
      feature: expect.objectContaining({ id: "west" }),
      originalEvent: expect.any(Event),
    });
    expect(screen.getByTestId("selected")).toHaveTextContent("west");

    slider().focus();
    await user.keyboard("{End}");
    expect(said()).toBe("West: 40, selected");
    await user.keyboard("{Enter}");
    expect(screen.getByTestId("selected").textContent).toBe("");
  });

  it("names regions without a value in the key only when there are", async () => {
    const { rerender } = render(ChoroplethChart);
    expect(key()).toHaveTextContent(/^40\s*100\s*No data$/);

    await rerender({
      options: {
        data: ["west", "central", "east"].map((area, i) => ({
          area,
          sales: i,
        })),
      },
    });
    expect(key()).toHaveTextContent(/^0\s*2$/);
  });

  it("hatches a region without a value, and has one value in the key for equal ones", () => {
    render(ChoroplethChart, {
      options: { data: [{ area: "west", sales: 4 }] },
    });
    const { id } = document.querySelector("pattern") ?? {};
    expect(regions().map((region) => region.getAttribute("style"))).toEqual([
      expect.stringContaining(`url("#${id}")`),
      expect.stringContaining(`url("#${id}")`),
      expect.not.stringContaining("url"),
    ]);
    expect(key()).toHaveTextContent(/^4\s*No data$/);
  });

  it("lists every region by name in the table", () => {
    render(ChoroplethChart, { options: { view: "table" } });
    expect(cells()).toEqual([
      ["Region", "Value"],
      ["Central", "No data"],
      ["East", "100"],
      ["West", "40"],
    ]);
  });

  it("matches rows with `featureId`, and names regions with `featureLabel`", () => {
    render(ChoroplethChart, {
      options: {
        view: "table",
        featureId: (feature) => String(feature.properties?.name),
        featureLabel: (feature) => `${feature.properties?.name} area`,
        data: [{ area: "West", sales: 7 }],
      },
    });
    expect(cells()[3]).toEqual(["West area", "7"]);
  });

  it("is empty while the map is missing", () => {
    render(ChoroplethChart, { options: { features: [] } });
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.getByText("No data")).toBeInTheDocument();
  });
});
