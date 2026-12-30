import type { ChartProps } from "../Chart/Chart.svelte.js";
import type { PriceRow } from "../utils/prices.js";

/** What a chart of prices takes from `Chart`: all but how the rows are read. */
export type PriceChartProps<T = any> = Omit<
  ChartProps<PriceRow<T>>,
  | "data"
  | "x"
  | "y"
  | "series"
  | "key"
  | "band"
  | "colors"
  | "hidden"
  | "secondary"
  | "selected"
  | "y2Domain"
  | "y2Format"
>;
