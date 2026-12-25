// @vitest-environment node
import LineChart from "carbon-components-svelte/viz/LineChart/LineChart.svelte";
import { renderSSR } from "../../utils/ssr";

type Row = { day: number; region: string; revenue: number };

describe("LineChart server render", () => {
  it("draws the whole chart at its nominal width", () => {
    const { document } = renderSSR(LineChart, {
      data: [
        { day: 0, region: "a", revenue: 40 },
        { day: 1, region: "a", revenue: 50 },
        { day: 0, region: "b", revenue: 80 },
        { day: 1, region: "b", revenue: 70 },
      ],
      x: (row) => (row as Row).day,
      y: (row) => (row as Row).revenue,
      series: (row) => (row as Row).region,
      title: "Revenue",
      labels: "none",
    });

    const svg = document.querySelector(".bx--viz-chart__svg");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 640 288");
    expect(svg?.querySelectorAll(".bx--viz-line__path")).toHaveLength(2);
    expect(svg?.outerHTML).not.toContain("NaN");
    expect(
      document.querySelector("input[type=range]")?.getAttribute("max"),
    ).toBe("1");
  });
});
