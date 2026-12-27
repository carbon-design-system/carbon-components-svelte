// @vitest-environment node
import { toJson } from "carbon-components-svelte/DataTable/data-table-utils.js";
import {
  exportFile,
  exportFilename,
} from "carbon-components-svelte/DataTable/export-rows.js";

const headers = [
  { key: "name", value: "Name" },
  { key: "net.port", value: "Port", display: (port: unknown) => `:${port}` },
  { key: "secret", value: "Secret", columnHidden: true },
  { key: "actions", empty: true },
];
const rows = [
  { id: "a", name: "A\tB", net: { port: 80 }, secret: "x" },
  { id: "b", name: undefined, net: { port: 443 }, secret: "y" },
];

it("toJson applies display, skips columns and writes null for no value", () => {
  expect(JSON.parse(toJson(headers, rows))).toEqual([
    { name: "A\tB", "net.port": ":80" },
    { name: null, "net.port": ":443" },
  ]);
});

it("exportFile separates TSV by tabs, and csvOptions wins", () => {
  expect(exportFile(headers, rows, "tsv").content).toBe(
    'Name\tPort\r\n"A\tB"\t:80\r\n\t:443',
  );
  expect(
    exportFile(headers, rows, "csv", { csvOptions: { delimiter: ";" } })
      .content,
  ).toBe("Name;Port\r\nA\tB;:80\r\n;:443");
});

it("exportFile puts the byte order mark in CSV, not in JSON", () => {
  const options = { bom: true };
  expect(exportFile(headers, rows, "csv", options).content).toStartWith(
    "\uFEFFName",
  );
  expect(exportFile(headers, rows, "json", options).content).toStartWith("[");
});

it.each([
  ["orders", "orders.csv"],
  ["orders.CSV", "orders.CSV"],
  ["orders.v2", "orders.v2.csv"],
])("exportFilename turns %s into %s", (name, expected) => {
  expect(exportFilename(name, "csv")).toBe(expected);
});
