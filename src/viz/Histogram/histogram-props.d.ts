import type { ChartProps } from "../Chart/Chart.svelte.js";

/** A bin as a row of the chart. `x` is its middle. */
export type HistogramRow = { x0: number; x1: number; x: number; count: number };

/** What a histogram takes from `Chart`: all but how the rows are read. */
export type HistogramChartProps = Omit<
  ChartProps<HistogramRow>,
  "data" | "x" | "y" | "series" | "key" | "xDomain" | "band" | "secondary"
>;
