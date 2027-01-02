/**
 * Context shared by `Chart` and the marks composed inside it.
 */
import type { Readable, Writable } from "svelte/store";
import type {
  ChartGroup,
  ChartMargins,
  ChartScales,
  ChartSeriesKey,
  ChartSize,
} from "./model.js";

export type ChartHoverPoint<T> = {
  series: ChartSeriesKey;
  datum: T;
  /** Index of the datum within its series. */
  index: number;
  /** Data-space x of the sample. */
  x: number;
  y: number;
  /** Pixel position of `y`, on the y scale its series is plotted on. */
  py: number;
  /** Which y scale the series is plotted on. Defaults to the first. */
  axis?: "y" | "y2";
  color: string;
};

export type ChartHover<T> = {
  /** Data-space x of the ruler, which may fall between samples. */
  x: number;
  /** Pixel position of `x`. */
  px: number;
  points: ChartHoverPoint<T>[];
} | null;

/**
 * A value the chart is read against, such as a target or an accepted range,
 * or a span of the x axis, such as an outage.
 */
export type ChartLimit =
  | {
      label: string;
      from: number;
      to?: number;
      axis: "x" | "y" | "y2";
    }
  /** Points of the data that a mark names. */
  | {
      label: string;
      points: ReadonlyArray<{ x: number; y: number; axis?: "y" | "y2" }>;
    }
  /** How many points a mark names, where they are too many to say. */
  | { label: string; count: number };

/** What a mark says about an x, or about one of the series there. */
export type ChartNote = {
  x: number;
  label: string;
  series?: ChartSeriesKey;
  /** Its drawing. While the cursor is there, the chart puts it over the data. */
  mark?: ChartNoteMark;
};

/** The drawing of a note: a ring, or a diamond for an anomaly. */
export type ChartNoteMark = {
  /** Its middle, in pixels. */
  x: number;
  y: number;
  size: number;
  kind?: "anomaly" | "error" | "warning" | "success" | "info";
  clip?: string;
};

/** Configuration a preset gives its chart before its marks mount. */
export type ChartSeed = {
  /** Values the first y axis has to hold. */
  include?: ReadonlyArray<number>;
  limits?: ReadonlyArray<ChartLimit>;
  /** The name of the y field, for a preset that reads it with a function. */
  yHeading?: () => string | undefined;
  /** What the description calls y. Defaults to the name of its field. */
  yName?: () => string;
  /** The sample x at a shared hover position, or undefined when none covers it. */
  syncHoverSampleX?: (x: number) => number | undefined;
};

/** Controls over the plot, which can't be part of its drawing. */
export type ChartOverlay = {
  component: typeof import("./ChartBrushHandles.svelte.js").default;
  props: { startLabel: string; endLabel: string };
};

/** A place in the drawing, in pixels. */
export type ChartRect = { x: number; y: number; width: number; height: number };

/** The label over a vertical rule at `at` pixels. */
export type ChartMarkerLabel = { key: object; at: number; text: string };

/**
 * What a mark may read and do. Marks render SVG only, subscribe to the
 * stores they draw from, and never measure the DOM.
 */
export type ChartContext<T> = {
  groups: Readable<ChartGroup<T>[]>;
  scales: Readable<ChartScales>;
  /** Writes the share of each series at an x, where the marks show shares. */
  shareAt: Readable<((x: number) => Map<ChartSeriesKey, string>) | null>;
  size: Readable<ChartSize>;
  hover: Readable<ChartHover<T>>;
  /** What last moved the hover. A tooltip waits for a pointer, not a key. */
  hoverOrigin: Readable<"pointer" | "keyboard" | "touch" | "sync">;
  /** Whether a click holds the tooltip on its point. */
  pinned: Readable<boolean>;
  /** The tooltip's show and hide timing, shared so leaving the plot waits for the tooltip. */
  tooltipTiming: import("../utils/tooltip-timing.js").TooltipTiming;
  /** Whether a mounted mark fills from the baseline, as bars do. */
  banded: Readable<boolean>;
  /** Whether the chart is loading, has no data, or is ready. The legend keeps its row in the first two. */
  state: Readable<"ready" | "loading" | "empty" | "error">;
  hidden: Readable<ReadonlyArray<ChartSeriesKey>>;
  /** Whether the chart or its data table is showing. */
  view: Readable<"chart" | "table">;
  /** The chart's title, which names the data table too. */
  title: Readable<string>;
  /** Header of the x column in the data table. Never empty. */
  xHeader: Readable<string>;
  /** Whether the chart fills the screen. */
  fullscreen: Readable<boolean>;
  /** Enter or leave fullscreen. The plot grows to fill what the screen leaves. */
  toggleFullscreen(): void;
  /**
   * The plot as a standalone image, with the title above and the visible
   * series below: SVG markup, or a PNG blob at twice the pixel density.
   */
  exportImage(format: "svg" | "png"): Promise<string | Blob>;
  /**
   * The rows of a chart that has no series over an x, unformatted, for the
   * downloads. The toolbar reads `groups` without it.
   */
  readTable?: () => import("../utils/to-csv.js").ChartTable;
  /** The visible x range, or `null` when everything shows. */
  zoom: Readable<[number, number] | null>;
  /** The x range with no zoom applied, and how x values are read. */
  fullX: Readable<{
    domain: [number, number];
    kind: "time" | "linear" | "category";
    /** Whether the range is on a log scale. */
    log: boolean;
  }>;
  /** `clip-path` value that keeps a mark inside the plot. Set while data lies outside. */
  clip: Readable<string | undefined>;
  /** The same for a mark that is larger than its data, and always reaches past the plot. */
  plotClip: string;
  /** The shared canvas behind the SVG, for marks that paint pixels. */
  canvas: import("./canvas-layer.js").CanvasLayer;
  /** Show an x range, or everything with `null`. */
  setZoom(range: [number, number] | null): void;
  /** Switch between the chart and its data table. */
  setView(view: "chart" | "table"): void;
  /**
   * Keep a value inside the domain of a y axis, the first by default. Returns
   * a function that releases it.
   */
  includeY(value: number, axis?: "y" | "y2"): () => void;
  /**
   * Say a rule or a range in the chart's description, since the drawing is
   * hidden from screen readers. Returns a function that takes it back.
   */
  describeLimit(limit: ChartLimit): () => void;
  /**
   * Give every distinct x its own slot, as bars need. A numeric or time x
   * becomes categories. Returns a release function.
   */
  useBand(): () => void;
  /**
   * Make hover follow the nearest point in both directions, as a scatter
   * plot needs, instead of the nearest x. Returns a release function.
   */
  usePointHover(): () => void;
  /**
   * Say that the names along the x axis have an order, as a line through
   * them has. Returns a function that takes it back.
   */
  useOrder(): () => void;
  /**
   * Reserve margin space, as an axis title does. Marks that write on the same
   * line pass the same `shared` name, and take the room once. Returns a
   * release function.
   */
  reserveMargin(
    side: keyof ChartMargins,
    px: number,
    shared?: string,
  ): () => void;
  /** Show or hide a series. The last visible series cannot be hidden. */
  toggleSeries(key: ChartSeriesKey): void;
  /** Hide every other series, or show them all again when already isolated. */
  isolateSeries(key: ChartSeriesKey): void;
  /** Put the ruler and the tooltip at an x value, or take them away with `null`. */
  showAt(x: number | null): void;
  /** What stands over the drawing, such as the handles of a brush. */
  overlay: Writable<ChartOverlay | null>;
  /** The brushed x range in data space, or `null`. */
  brush: Readable<[number, number] | null>;
  /** Set the brush; `live` while a drag is in progress, so nothing fires until it ends. */
  setBrush(range: [number, number] | null, live?: boolean): void;
  /** `"series:key"` of every selected datum, with the key from `ChartGroup.keys`. */
  selectedKeys: Readable<ReadonlySet<string>>;
  /** Ids for SVG references, under the chart's `id` so a server render and the client agree. */
  ids: { next(kind: string): string };
  /** The series the legend points at, which the other series dim for, or `null`. */
  emphasis: Writable<ChartSeriesKey | null>;
  /** Whether the marks name every series themselves. */
  named: Writable<boolean>;
  /** The label over each vertical rule, by a key of the rule's own. */
  markers: Writable<ReadonlyArray<ChartMarkerLabel>>;
  /** The spans that markers shade, so their labels keep clear of each other. */
  spans: Writable<ReadonlyArray<import("./marker-span.js").SpanLabel>>;
  /** What the caller wants to stand out. */
  highlight: Readable<ReadonlyArray<string | number>>;
  /** The symbol or pattern each series draws with, for the legend's swatches. */
  shapes: Readable<
    ReadonlyMap<
      ChartSeriesKey,
      {
        symbol?: import("./shapes.js").Symbol;
        pattern?: import("./shapes.js").Pattern;
      }
    >
  >;
  /** A mark reports its symbols or patterns per series; an empty map clears its kind. */
  setShapes(
    assigned: ReadonlyMap<
      ChartSeriesKey,
      import("./shapes.js").Symbol | import("./shapes.js").Pattern
    >,
    kind: "symbol" | "pattern",
  ): void;
  /** Where marks have written text, which the labels of points keep clear of. */
  written: Readable<ReadonlyArray<ChartRect>>;
  /** Say where a mark, by a key of its own, writes text. Empty takes it back. */
  keepClear(key: object, boxes: ReadonlyArray<ChartRect>): void;
  /** The ranges that marks draw around data, by `"series:index"`. */
  ranges: Readable<ReadonlyMap<string, ChartRange>>;
  /**
   * Say the ranges a mark draws, by a key of its own, so the tooltip, the
   * table, the downloads and a screen reader have them. `null` takes them back.
   */
  setRanges(key: object, own: ReadonlyMap<string, ChartRange> | null): void;
  /** What marks say about single x values. */
  notes: Readable<ReadonlyArray<ChartNote>>;
  /**
   * Say what a mark, by a key of its own, says about single x values, so the
   * tooltip and a screen reader have it. Empty takes it back.
   */
  setNotes(key: object, own: ReadonlyArray<ChartNote>): void;
};

/** How far the value of a datum may be off. */
export type ChartRange = {
  low: number;
  high: number;
  /** The name of the range, for the tooltip. */
  label: string;
  /** Both ends in one text, from their written values. */
  write: (low: string, high: string) => string;
};

/** What the tooltip of a chart without axes says, and where. */
export type ChartTip = {
  /** Where along the plot, as a share of its width. */
  x: number;
  /** The top and the bottom of what it is about, in pixels of the plot. */
  y: [top: number, bottom: number];
  /**
   * Which way is away from the marks, to the right and down. The tooltip goes
   * there if it has the room.
   */
  away?: [x: -1 | 0 | 1, y: -1 | 1];
  /** Empty when the first row says it all. */
  title: string;
  rows: ReadonlyArray<{ label: string; value: string; color?: string }>;
};

/** The part of the context that `ChartToolbar` reads. */
export type ChartToolbarContext = Pick<
  ChartContext<any>,
  | "groups"
  | "ranges"
  | "scales"
  | "view"
  | "setView"
  | "zoom"
  | "fullscreen"
  | "toggleFullscreen"
  | "exportImage"
  | "highlight"
  | "showAt"
  | "readTable"
>;

/** The part of the context that `ChartLegend` reads. */
export type ChartLegendContext = Pick<
  ChartContext<any>,
  | "groups"
  | "state"
  | "toggleSeries"
  | "isolateSeries"
  | "emphasis"
  | "named"
  | "shapes"
>;

export const CHART_CONTEXT: "carbon:viz:Chart";

export const CHART_COLORS_CONTEXT: "carbon:viz:ChartColors";

/** Holds a function that returns a `ChartSeed`. */
export const CHART_SEED_CONTEXT: "carbon:viz:Chart:seed";

/** What a facet grid tells the charts inside it. */
export type FacetsContext = {
  /** Where a chart's tooltip sits: a free corner of the plot, or by the point. */
  tooltipAlign: Readable<"fixed" | "follow">;
};

export const FACETS_CONTEXT: "carbon:viz:SmallMultiples";
