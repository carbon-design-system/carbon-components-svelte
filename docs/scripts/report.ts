/** What the build scripts print: a line per step, and aligned sizes. */
import { styleText } from "node:util";

const INTEGER = new Intl.NumberFormat("en-US");
const DECIMAL = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const LABEL_WIDTH = 14;
const CLEAR_LINE = "\x1b[2K";

export function dim(text: string): string {
  return styleText("dim", text);
}

export function formatNumber(n: number): string {
  return INTEGER.format(n);
}

export function formatCount(n: number, noun: string): string {
  return `${formatNumber(n)} ${noun}${n === 1 ? "" : "s"}`;
}

export function formatTime(ms: number): string {
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`;
}

export function formatSize(bytes: number): string {
  return bytes < 1e6
    ? `${DECIMAL.format(bytes / 1e3)} kB`
    : `${DECIMAL.format(bytes / 1e6)} MB`;
}

/** Prints a finished step; `ms` defaults to the time since the script started. */
export function logStep(
  label: string,
  detail: string,
  ms: number = performance.now(),
): void {
  const line = `${styleText("green", "✓")} ${label.padEnd(LABEL_WIDTH)} ${detail} ${dim(formatTime(ms))}`;
  console.log(process.stdout.isTTY ? `${CLEAR_LINE}${line}` : line);
}

/** Shows a running step on a terminal, until the next line replaces it. */
export function logProgress(label: string, detail: string): void {
  if (!process.stdout.isTTY) return;
  const line = `${styleText("cyan", "…")} ${label.padEnd(LABEL_WIDTH)} ${dim(detail)}`;
  process.stdout.write(`${CLEAR_LINE}${line}\r`);
}

export type SizeRow = { name: string; size: number; gzip?: number };

/** Prints titled groups of rows, their columns aligned across groups. */
export function logSizes(groups: { title: string; rows: SizeRow[] }[]): void {
  const cells = groups.map(({ title, rows }) => ({
    title,
    rows: rows.map(({ name, size, gzip }) => ({
      name,
      size: formatSize(size),
      gzip: gzip === undefined ? "" : formatSize(gzip),
    })),
  }));
  const all = cells.flatMap(({ rows }) => rows);
  const width = (key: "name" | "size" | "gzip") =>
    Math.max(...all.map((row) => row[key].length));
  const [name, size, gzip] = [width("name"), width("size"), width("gzip")];
  for (const { title, rows } of cells) {
    console.log(`\n${styleText("bold", title)}`);
    for (const row of rows) {
      const compressed = row.gzip
        ? `  ${dim("gzip")} ${row.gzip.padStart(gzip)}`
        : "";
      console.log(
        `  ${row.name.padEnd(name)}  ${row.size.padStart(size)}${compressed}`,
      );
    }
  }
}
