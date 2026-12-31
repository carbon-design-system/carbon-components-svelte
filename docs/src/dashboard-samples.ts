// Sample data for the examples of "Dashboard".

export type TileWidth = 1 | 2 | 3 | 4;

export interface SampleTile {
  id: string;
  name: string;
  kind: string;
  width: TileWidth;
}

/** Every tile a page can have. */
export const catalog: SampleTile[] = [
  { id: "payments", name: "Payments", kind: "Number", width: 1 },
  { id: "settled", name: "Settled within 10 s", kind: "Number", width: 1 },
  { id: "rejected", name: "Rejected", kind: "Number", width: 1 },
  { id: "value", name: "Value", kind: "Number", width: 1 },
  { id: "flow", name: "Payments per 30 min", kind: "Line", width: 3 },
  { id: "reasons", name: "Rejected by reason", kind: "Bars", width: 1 },
  { id: "time", name: "Settlement time", kind: "Line", width: 2 },
  { id: "liquidity", name: "Liquidity", kind: "Area", width: 2 },
  { id: "queued", name: "Queued", kind: "Number", width: 1 },
  { id: "banks", name: "Banks", kind: "Table", width: 4 },
];

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "UTC",
});
export const formatTime = (time: Date) => timeFormat.format(time);

const start = Date.UTC(2026, 11, 3, 6);
const times = Array.from(
  { length: 12 },
  (_, i) => new Date(start + i * 30 * 60_000),
);
const toSeries = (series: string, values: number[]) =>
  times.map((time, i) => ({ time, series, value: values[i] }));

export const flow = [
  ...toSeries(
    "Today",
    [21, 26, 32, 39, 47, 51, 55, 58, 61, 34, 72, 65].map((n) => n * 1000),
  ),
  ...toSeries(
    "Last Thursday",
    [20, 25, 31, 38, 46, 52, 54, 57, 58, 59, 60, 62].map((n) => n * 1000),
  ),
];

export const settlement = [
  ...toSeries(
    "Slowest 1%",
    [4.1, 3.9, 4.2, 4, 4.3, 4.1, 4.4, 4.2, 4.6, 19.8, 12.7, 5.1],
  ),
  ...toSeries(
    "Median",
    [1.3, 1.2, 1.3, 1.3, 1.4, 1.3, 1.3, 1.4, 1.4, 8.9, 3.2, 1.4],
  ),
];

export const liquidity = toSeries(
  "Liquidity",
  [392, 388, 390, 379, 371, 358, 341, 322, 301, 420, 402, 381],
);

export const reasons = [
  { id: "AB06", label: "No answer", value: 6261 },
  { id: "MS03", label: "No reason", value: 1877 },
  { id: "AC01", label: "Wrong account", value: 1471 },
  { id: "AC04", label: "Account closed", value: 939 },
];

export const banks = [
  { id: 1, name: "Nordhaven Bank", state: "Degraded", queued: 318 },
  { id: 2, name: "Banca Adriatica", state: "Catching up", queued: 74 },
  { id: 3, name: "Crédit Lumière", state: "Normal", queued: 0 },
  { id: 4, name: "Banco del Norte", state: "Normal", queued: 0 },
];

export interface Figure {
  value: number;
  format?: Intl.NumberFormatOptions;
  subtitle?: string;
  delta?: number;
  trend?: number[];
}

/** The tiles that are one number. */
export const figures: Record<string, Figure> = {
  payments: {
    value: 597_000,
    delta: 0.012,
    trend: [21, 26, 32, 39, 47, 51, 55, 58, 61, 34, 72, 65],
  },
  settled: {
    value: 0.99,
    format: { style: "percent", minimumFractionDigits: 2 },
    subtitle: "99.95% promised",
  },
  rejected: {
    value: 11_360,
    format: { notation: "standard" },
    subtitle: "2.1× last Thursday",
    trend: [4, 4, 4, 5, 5, 5, 6, 5, 6, 48, 9, 6],
  },
  value: {
    value: 707_000_000,
    format: { style: "currency", currency: "EUR", notation: "compact" },
    subtitle: "€1,185 on average",
  },
  queued: { value: 392, subtitle: "2 banks" },
};
