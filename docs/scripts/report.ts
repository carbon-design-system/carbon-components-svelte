/** What the build scripts print: a line per step, and aligned sizes. */
import { styleText } from "node:util";

const INTEGER = new Intl.NumberFormat("en-US");
const DECIMAL = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const LABEL_WIDTH = 14;
const DETAIL_WIDTH = 36;
const TIME_WIDTH = 8;
const SIZE_WIDTH = 11;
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

/**
 * Prints a finished step, its time in yellow from a second up. `ms` defaults
 * to the time since the script started.
 */
export function logStep(
  label: string,
  detail: string,
  ms: number = performance.now(),
): void {
  const time = styleText(
    ms < 1000 ? "dim" : "yellow",
    formatTime(ms).padStart(TIME_WIDTH),
  );
  const line = `${styleText("green", "✓")} ${label.padEnd(LABEL_WIDTH)} ${dim(detail.padEnd(DETAIL_WIDTH))}${time}`;
  console.log(process.stdout.isTTY ? `${CLEAR_LINE}${line}` : line);
}

/** Shows a running step on a terminal, until the next line replaces it. */
export function logProgress(label: string, detail: string): void {
  if (!process.stdout.isTTY) return;
  const line = `${styleText("cyan", "…")} ${label.padEnd(LABEL_WIDTH)} ${dim(detail)}`;
  process.stdout.write(`${CLEAR_LINE}${line}\r`);
}

const TYPE_COLORS = { html: "green", css: "magenta", js: "cyan" } as const;

export type SizeRow = {
  name: string;
  /** Printed dim after the name. */
  note?: string;
  type: keyof typeof TYPE_COLORS;
  size: number;
  gzip: number;
  /** Prints the gzip size as a warning. */
  large?: boolean;
};

export type SizeGroup = { title: string; note?: string; rows: SizeRow[] };

/** Prints groups of rows, their columns aligned across groups. */
export function logSizes(groups: SizeGroup[]): void {
  const label = ({ name, note }: SizeRow) => (note ? `${name} ${note}` : name);
  const labelWidth = Math.max(
    ...groups.flatMap(({ rows }) => rows.map((row) => label(row).length)),
  );
  const column = (text: string) => text.padStart(SIZE_WIDTH);

  for (const [index, { title, note = "", rows }] of groups.entries()) {
    const heading = `${styleText("bold", title)} ${dim(note)}`;
    const gap = " ".repeat(
      Math.max(0, labelWidth + 1 - title.length - note.length),
    );
    const columns = dim(`${column("size")}${column("gzip")}`);
    console.log(
      index === 0 ? `\n${heading}${gap}${columns}` : `\n${heading.trimEnd()}`,
    );
    for (const row of rows) {
      const slash = row.name.lastIndexOf("/") + 1;
      const name = `${dim(row.name.slice(0, slash))}${styleText(TYPE_COLORS[row.type], row.name.slice(slash))}`;
      const padding = " ".repeat(labelWidth - label(row).length);
      const rowNote = row.note ? ` ${dim(row.note)}` : "";
      const gzip = styleText(
        row.large ? ["bold", "yellow"] : "bold",
        column(formatSize(row.gzip)),
      );
      console.log(
        `  ${name}${rowNote}${padding}${dim(column(formatSize(row.size)))}${gzip}`,
      );
    }
  }
}
