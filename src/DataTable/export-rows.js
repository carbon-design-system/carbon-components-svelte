// @ts-check
import { toCsv, toJson } from "./data-table-utils.js";

/** @typedef {"csv" | "tsv" | "json"} ExportFormat */

/**
 * @param {string} filename
 * @param {ExportFormat} format
 */
export function exportFilename(filename, format) {
  const extension = `.${format}`;
  return filename.toLowerCase().endsWith(extension)
    ? filename
    : `${filename}${extension}`;
}

/**
 * @template {Record<string, unknown>} Row
 * @param {ReadonlyArray<import("./data-table-utils.js").ToCsvHeader<Row>>} headers
 * @param {ReadonlyArray<Row>} rows
 * @param {ExportFormat} format
 * @param {{ bom?: boolean; csvOptions?: import("./data-table-utils.js").ToCsvOptions }} [options]
 * @returns {{ content: string; type: string }}
 */
export function exportFile(headers, rows, format, options = {}) {
  if (format === "json") {
    return { content: toJson(headers, rows), type: "application/json" };
  }
  const isTsv = format === "tsv";
  const content = toCsv(headers, rows, {
    delimiter: isTsv ? "\t" : ",",
    ...options.csvOptions,
  });
  return {
    content: options.bom ? `\uFEFF${content}` : content,
    type: `text/${isTsv ? "tab-separated-values" : "csv"};charset=utf-8`,
  };
}
