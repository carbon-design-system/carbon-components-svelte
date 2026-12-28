import { render } from "@testing-library/svelte";
import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
import type { DataTableHeader } from "carbon-components-svelte/DataTable/DataTable.svelte";

type Row = { id: string; order: string; total: number; due: string };

const headers: DataTableHeader<Row>[] = [
  { key: "due", value: "Due" },
  { key: "order", value: "Order" },
  { key: "total", value: "Total" },
  { key: "menu", empty: true, value: "Actions" },
] as DataTableHeader<Row>[];
const rows: Row[] = [{ id: "a", order: "PO-1041", total: 12, due: "Jan 14" }];

const labels = () =>
  [...document.querySelectorAll("tbody tr[data-row] > td")].map((cell) =>
    cell.getAttribute("data-stacked-label"),
  );

describe("DataTable stacked", () => {
  it("labels each value, but not the first, which names the row", () => {
    render(DataTable<Row>, { headers, rows, stacked: true });
    expect(labels()).toEqual(["", "Order", "Total", null]);
  });

  it("names the row by its row header", () => {
    render(DataTable<Row>, {
      headers,
      rows,
      stacked: true,
      rowHeader: "order",
    });
    expect(
      [...document.querySelectorAll("tbody tr[data-row] > *")].map((cell) =>
        cell.getAttribute("data-stacked-label"),
      ),
    ).toEqual(["Due", "", "Total", null]);
  });

  it.each([{ virtualize: true }, { useStaticWidth: true }])(
    "doesn't stack with %o",
    (props) => {
      render(DataTable<Row>, { headers, rows, stacked: true, ...props });
      expect(labels()).toEqual([null, null, null, null]);
    },
  );
});
