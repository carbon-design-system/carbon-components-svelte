import { render, screen } from "@testing-library/svelte";
import { tick } from "svelte";
import { nextFrame } from "../../utils/next-frame";
import { stubResizeObserver } from "../../utils/stub-resize-observer";
import { user } from "../../utils/user";
import LineChart from "./LineChart.test.svelte";

const chart = () => screen.getByRole("slider", { name: "Revenue" });
const yLabels = () =>
  Array.from(
    document.querySelectorAll(".bx--viz-axis--left .bx--viz-axis__label"),
  ).map((node) => node.textContent);

type Domains = { xDomain?: [number, number]; yDomain?: [number, number] };

/** The x of the second point of a path. */
const MIDDLE = /L([\d.]+)/;

describe("LineChart", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("composes grid, axes, lines, and a legend", () => {
    render(LineChart);

    expect(document.querySelectorAll(".bx--viz-line__path")).toHaveLength(2);
    expect(document.querySelector(".bx--viz-grid")).not.toBeNull();
    expect(document.querySelectorAll(".bx--viz-axis")).toHaveLength(2);
    expect(screen.getByRole("group", { name: "Series" })).toBeInTheDocument();
  });

  it("forwards Chart props and attributes", () => {
    render(LineChart);

    expect(chart().parentElement?.querySelector("svg")).toHaveAttribute(
      "viewBox",
      "0 0 640 240",
    );
    expect(screen.getByTestId("chart").tagName).toBe("FIGURE");
  });

  it("fits the data by default, and includes zero on request", async () => {
    const { rerender } = render(LineChart);
    expect(yLabels()[0]).toBe("40");

    await rerender({ zero: true });
    expect(yLabels()[0]).toBe("0");
  });

  it("does not read the title again as the name of a lone series", async () => {
    render(LineChart, {
      series: null,
      data: [
        { day: 0, region: "a", revenue: 40 },
        { day: 1, region: "a", revenue: 50 },
      ],
    });

    chart().focus();
    await user.keyboard("{ArrowRight}");
    expect(chart()).toHaveAttribute("aria-valuetext", "0: 40");
  });

  it("can drop the grid, the legend, and the tooltip", async () => {
    render(LineChart, { grid: false, legend: false, tooltip: false });

    expect(document.querySelector(".bx--viz-grid")).toBeNull();
    expect(screen.queryByRole("group", { name: "Series" })).toBeNull();

    chart().focus();
    await user.keyboard("{ArrowRight}");
    expect(document.querySelector(".bx--viz-chart-tooltip")).toBeNull();
    expect(document.querySelector(".bx--viz-ruler")).toBeNull();
  });

  it("writes no change from a prior value below zero", async () => {
    const profit = [-12, 8, 15, 10];
    render(LineChart, {
      data: profit.map((revenue, day) => ({ day, region: "a", revenue })),
      compare: { period: 2 },
    });

    screen.getByRole("slider", { name: "Revenue" }).focus();
    await user.keyboard("{End}{ArrowLeft}");
    const tooltip = document.querySelector(".bx--viz-chart-tooltip");
    expect(tooltip).toHaveTextContent(/15 prior −12$/);
    await user.keyboard("{End}");
    expect(tooltip).toHaveTextContent("8 (+25.0%)");
  });

  it("shows the tooltip and ruler for the focused point", async () => {
    render(LineChart);

    chart().focus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(document.querySelector(".bx--viz-ruler")).not.toBeNull();
    expect(document.querySelector(".bx--viz-chart-tooltip")).toHaveTextContent(
      "a",
    );
  });

  it("keeps the ruler on the focused point when its place gets narrower", async () => {
    const { report } = stubResizeObserver();
    render(LineChart, { width: "auto" });
    chart().focus();
    await user.keyboard("{Home}{ArrowRight}");
    const middle = () =>
      Number(
        document
          .querySelector(".bx--viz-line__path")
          ?.getAttribute("d")
          ?.match(MIDDLE)?.[1],
      );
    const before = middle();

    report(() => 320, 240);
    await nextFrame();
    await tick();
    expect(middle()).toBeLessThan(before);
    expect(
      Number(document.querySelector(".bx--viz-ruler")?.getAttribute("x1")),
    ).toBeCloseTo(middle());
  });

  it("passes the curve to the lines and the title to the axis", () => {
    render(LineChart, { curve: "monotone", yTitle: "Revenue (USD)" });

    expect(
      document.querySelector(".bx--viz-line__path")?.getAttribute("d"),
    ).toContain("C");
    expect(document.querySelector(".bx--viz-axis--left")).toHaveTextContent(
      "Revenue (USD)",
    );
  });

  it("renders extra marks from the default slot", () => {
    render(LineChart, { withMarker: true });

    expect(document.querySelector(".bx--viz-marker")).toHaveTextContent(
      "Release 4.2",
    );
  });

  it("keeps the forecast's label off a marker's", () => {
    render(LineChart, {
      withMarker: true,
      forecastFrom: 1,
      forecastLabel: "Today",
    });

    const [marker, forecast] = document.querySelectorAll(
      ".bx--viz-marker__label",
    );
    expect(marker).toHaveTextContent("Release 4.2");
    expect(forecast).toHaveTextContent("Today");
    expect(
      Math.abs(
        Number(marker.getAttribute("y")) - Number(forecast.getAttribute("y")),
      ),
    ).toBe(14);
  });

  it("forwards select and legend:toggle, and binds hidden", async () => {
    const onselect = vi.fn();
    const ontoggle = vi.fn();
    render(LineChart, { onselect, ontoggle });

    chart().focus();
    await user.keyboard("{ArrowRight}{Enter}");
    expect(onselect).toHaveBeenCalledWith(
      expect.objectContaining({ series: "a", index: 0 }),
    );

    await user.click(screen.getByRole("button", { name: "b" }));
    expect(ontoggle).toHaveBeenCalledWith({ series: "b", hidden: true });
    expect(screen.getByTestId("hidden")).toHaveTextContent("b");
    expect(document.querySelectorAll(".bx--viz-line__path")).toHaveLength(1);
  });

  it.each<[string, Domains, boolean]>([
    ["no domain", {}, false],
    ["an x domain that holds the data", { xDomain: [0, 3] }, false],
    ["an x domain that starts after the data", { xDomain: [1, 2] }, true],
    ["a y domain that holds the data", { yDomain: [40, 80] }, false],
    ["a y domain that ends below the data", { yDomain: [0, 70] }, true],
  ])(
    "clips the lines to the plot only when data lies outside: %s",
    (_, props, clipped) => {
      render(LineChart, props);

      expect(
        document.querySelector(".bx--viz-line")?.hasAttribute("clip-path"),
      ).toBe(clipped);
    },
  );
});
