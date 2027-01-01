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
      point: null,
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
      point: null,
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

  describe("with points", () => {
    const points = [
      { id: "port", label: "Port", at: [5, 5], value: 400 },
      { label: "Depot", at: [25, 5], value: 100 },
      { label: "Abroad", at: [90, 5], value: 9000 },
      { label: "Broken", at: [Number.NaN, 5] },
      { label: "Mill", at: [15, 5] },
    ];
    const circles = () =>
      Array.from(document.querySelectorAll(".bx--viz-map__point"));
    const inMap = () =>
      circles().filter((circle) => circle.closest(".bx--viz-chart__svg"));

    it("draws those on the map, the largest first, and lists all in the table", async () => {
      const { rerender } = render(ChoroplethChart, {
        options: { points, pointsLabel: "Staff" },
      });
      expect(inMap().map((circle) => circle.getAttribute("r"))).toEqual([
        "24",
        "4",
        "4",
      ]);
      expect(key()).toHaveTextContent(/No data\s*Staff\s*100\s*400$/);

      await rerender({
        options: { points, pointsLabel: "Staff", view: "table" },
      });
      expect(cells()).toEqual([
        ["Place", "Value", "Staff"],
        ["Central", "No data", "\u2013"],
        ["East", "100", "\u2013"],
        ["West", "40", "\u2013"],
        ["Abroad", "\u2013", "9K"],
        ["Broken", "\u2013", "\u2013"],
        ["Depot", "\u2013", "100"],
        ["Mill", "\u2013", "\u2013"],
        ["Port", "\u2013", "400"],
      ]);
    });

    it("come after the regions, and are selected apart from them", async () => {
      const onselect = vi.fn();
      render(ChoroplethChart, {
        options: { points, selectable: true },
        selected: "west",
        onselect,
      });
      expect(said()).toBe("3 regions, 2 with a value. 3 points.");

      slider().focus();
      await user.keyboard("{End}");
      expect(said()).toBe("Port: 400");
      await user.keyboard("{Enter}");
      expect(said()).toBe("Port: 400, selected");
      expect(onselect).toHaveBeenCalledWith({
        id: "port",
        label: "Port",
        value: 400,
        rows: [],
        feature: null,
        point: points[0],
        originalEvent: expect.any(Event),
      });
      expect(screen.getByTestId("selected").textContent).toBe("");
      expect(screen.getByTestId("selected-point")).toHaveTextContent("port");

      await user.keyboard("{ArrowLeft}");
      expect(said()).toBe("Mill");
      await user.keyboard("{Home}{Enter}");
      expect(screen.getByTestId("selected")).toHaveTextContent("central");
      expect(screen.getByTestId("selected-point").textContent).toBe("");
    });

    it("has one circle and no values in the key when all are as large", async () => {
      const { rerender } = render(ChoroplethChart, {
        options: { points, pointSizeRange: [6, 6] },
      });
      const sizes = () =>
        Array.from(key()?.querySelectorAll("circle") ?? []).map((circle) =>
          circle.getAttribute("r"),
        );
      expect(sizes()).toEqual(["6"]);
      expect(key()).toHaveTextContent(/No data\s*Points$/);

      await rerender({
        options: { points: [points[4]], pointSizeRange: [5, 9] },
      });
      expect(sizes()).toEqual(["5"]);
      expect(key()).toHaveTextContent(/No data\s*Points$/);
    });

    it("are all there is without `value`", async () => {
      const { rerender } = render(ChoroplethChart, {
        options: { points, region: undefined, value: undefined },
      });
      expect(said()).toBe("3 points.");
      expect(key()).toHaveTextContent(/^Points\s*100\s*400$/);
      slider().focus();
      await user.keyboard("{ArrowRight}");
      expect(said()).toBe("Depot: 100");

      await rerender({
        options: {
          points,
          region: undefined,
          value: undefined,
          view: "table",
        },
      });
      expect(cells().slice(0, 2)).toEqual([
        ["Place", "Points"],
        ["Abroad", "9K"],
      ]);

      await rerender({
        options: {
          points: [],
          region: undefined,
          value: undefined,
          view: "chart",
        },
      });
      expect(screen.queryByRole("slider")).toBeNull();
    });
  });

  it("is empty while the map is missing", () => {
    render(ChoroplethChart, { options: { features: [] } });
    expect(screen.queryByRole("slider")).toBeNull();
    expect(screen.getByText("No data")).toBeInTheDocument();
  });
});
