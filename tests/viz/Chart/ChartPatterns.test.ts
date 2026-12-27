import { render } from "@testing-library/svelte";
import AreaChart from "carbon-components-svelte/viz/AreaChart/AreaChart.svelte";
import BarChart from "carbon-components-svelte/viz/BarChart/BarChart.svelte";

type Row = { day: number; city: string; visits: number };

const names = ["solid", "東京", "大阪", "a b", "a_b", "a_20_b"];
const props = {
  data: names.flatMap((city) => [
    { day: 0, city, visits: 10 },
    { day: 1, city, visits: 20 },
  ]),
  x: (row: unknown) => (row as Row).day,
  y: (row: unknown) => (row as Row).visits,
  series: (row: unknown) => (row as Row).city,
  title: "Visits",
  patterns: "auto",
  width: 640,
} as const;

describe("chart patterns", () => {
  it.each([
    ["bar", () => render(BarChart, props)],
    ["area", () => render(AreaChart, props)],
  ])("gives each series of a %s chart its own pattern", (_, renderChart) => {
    const { container } = renderChart();
    const ids = [...container.querySelectorAll("pattern")].map(({ id }) => id);
    expect(ids.length).toBeGreaterThanOrEqual(names.length - 1);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
