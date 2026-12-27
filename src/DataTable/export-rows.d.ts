import type { ToCsvHeader, ToCsvOptions } from "./data-table-utils.js";

export type ExportFormat = "csv" | "tsv" | "json";

export function exportFilename(filename: string, format: ExportFormat): string;

export function exportFile<Row extends Record<string, unknown>>(
  headers: ReadonlyArray<ToCsvHeader<Row>>,
  rows: ReadonlyArray<Row>,
  format: ExportFormat,
  options?: { bom?: boolean; csvOptions?: ToCsvOptions },
): { content: string; type: string };
