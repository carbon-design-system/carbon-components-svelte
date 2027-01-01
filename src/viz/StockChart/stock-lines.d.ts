import type { PricePeriod } from "../utils/prices.js";
import type { VizColor } from "../utils/tokens.js";

/** A line computed from the closing prices and drawn over them. */
export type StockOverlay = {
  /** A simple average, an exponential one, or an average with a band. */
  type: "sma" | "ema" | "bollinger";
  /** How many periods the average takes in. Default 20. */
  period?: number;
  label?: string;
  color?: VizColor;
};

/** What a pane under the price shows. */
export type StockIndicator = {
  /** Relative strength, or the convergence of two averages. */
  type: "rsi" | "macd";
  /** How many periods `"rsi"` takes in. Default 14. */
  period?: number;
  /** The periods of the averages of `"macd"`. Default 12, 26 and 9. */
  fast?: number;
  slow?: number;
  signal?: number;
  label?: string;
  /** The line of `"rsi"`, or the one of `"macd"` its signal line follows. */
  color?: VizColor;
  /** The signal line of `"macd"`. */
  signalColor?: VizColor;
};

/** What the names of the lines beside a middle one end in. */
export type StockWords = {
  upper: string;
  lower: string;
  signal: string;
  histogram: string;
};

export type OverlayLine = {
  key: string;
  values: ReadonlyArray<number | null>;
  color: VizColor;
  /** The line a band is drawn around, or `undefined` for a line of its own. */
  around?: string;
};

export type StockPane = {
  /** Its place, since two panes may have one name. */
  index: number;
  type: StockIndicator["type"];
  title: string;
  lines: string[];
  bars: string[];
  colors: Record<string, VizColor>;
  yDomain: [number, number] | "nice";
  rows: Array<{
    x: string;
    series: string;
    value: number | null;
    datum: any;
  }>;
};

export function overlayLines(
  closes: ReadonlyArray<number>,
  overlays: ReadonlyArray<StockOverlay>,
  words: StockWords,
): OverlayLine[];

export function indicatorPanes(
  periods: ReadonlyArray<PricePeriod>,
  indicators: ReadonlyArray<StockIndicator>,
  words: StockWords,
): StockPane[];

/**
 * The lines a legend has hidden. A band goes with its average, and the prices
 * stay when all but one line goes. The same array when nothing changes.
 */
export function hiddenLines(
  hidden: ReadonlyArray<string | number>,
  lines: ReadonlyArray<OverlayLine>,
): ReadonlyArray<string | number>;
