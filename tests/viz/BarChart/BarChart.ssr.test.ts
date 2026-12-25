// @vitest-environment node
import BarChart from "carbon-components-svelte/viz/BarChart/BarChart.svelte";
import { renderSSR } from "../../utils/ssr";

type Row = { quarter: string; region: string; revenue: number };

describe("BarChart server render", () => {
  it("draws the bars, and points each at a pattern the markup has", () => {
    const { document } = renderSSR(BarChart, {
      data: [
        { quarter: "Q1", region: "a", revenue: 40 },
        { quarter: "Q2", region: "a", revenue: 50 },
        { quarter: "Q1", region: "b", revenue: 80 },
        { quarter: "Q2", region: "b", revenue: 70 },
      ],
      x: (row) => (row as Row).quarter,
      y: (row) => (row as Row).revenue,
      series: (row) => (row as Row).region,
      title: "Revenue",
      patterns: "auto",
      id: "revenue-chart",
    });

    const svg = document.querySelector(".bx--viz-chart__svg");
    expect(svg?.querySelectorAll(".bx--viz-bars__bar")).toHaveLength(4);
    expect(svg?.outerHTML).not.toContain("NaN");

    const used = Array.from(
      svg?.outerHTML.matchAll(/url\(#(revenue-chart-pattern[^)]*)\)/g) ?? [],
      (match) => match[1],
    );
    // The first series is solid.
    expect(used).toHaveLength(2);
    for (const id of used) {
      expect(document.getElementById(id)?.tagName).toBe("pattern");
    }
  });
});
