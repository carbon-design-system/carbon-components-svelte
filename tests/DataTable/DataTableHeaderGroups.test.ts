import { render, screen, within } from "@testing-library/svelte";
import DataTable from "carbon-components-svelte/DataTable/DataTable.svelte";
import ToolbarColumnVisibility from "carbon-components-svelte/DataTable/ToolbarColumnVisibility.svelte";
import { toCsv } from "carbon-components-svelte/DataTable/data-table-utils.js";
import { user } from "../utils/user";
import { getTableRows } from "./helpers";

const headers = [
  { key: "name", value: "Cost center" },
  { key: "p1", value: "Plan", group: "Q1" },
  { key: "a1", value: "Actual", group: "Q1" },
  { key: "p2", value: "Plan", group: "Q2" },
  { key: "a2", value: "Actual", group: "Q2" },
];
const rows = [
  { id: "a", name: "Payments", p1: 10, a1: 12, p2: 20, a2: 21 },
  { id: "b", name: "Search", p1: 30, a1: 11, p2: 40, a2: 41 },
];
const hide = (...keys: string[]) =>
  headers.map((header) => ({
    ...header,
    columnHidden: keys.includes(header.key),
  }));

const columnHeaders = () =>
  screen
    .getAllByRole("columnheader")
    .map((header) => [
      header.textContent?.trim(),
      header.getAttribute("colspan"),
      header.getAttribute("rowspan"),
    ]);

describe("DataTable header groups", () => {
  it("puts a heading over the neighbors in a group", () => {
    render(DataTable, { props: { headers, rows } });

    expect(columnHeaders()).toEqual([
      ["Cost center", null, "2"],
      ["Q1", "2", null],
      ["Q2", "2", null],
      ["Plan", null, null],
      ["Actual", null, null],
      ["Plan", null, null],
      ["Actual", null, null],
    ]);
  });

  it("points at elements that exist when keys and row ids have white space", () => {
    const { container } = render(DataTable, {
      props: {
        expandable: true,
        expandedRowIds: ["row a"],
        headers: [
          { key: "See name", value: "Permission" },
          { key: "Finance editor", value: "Editor", group: "Finance" },
          { key: "Finance\tviewer", value: "Viewer", group: "Finance" },
        ],
        rows: [
          {
            id: "row a",
            "See name": "Invoices",
            "Finance editor": "Yes",
            "Finance\tviewer": "No",
          },
        ],
      },
    });
    const names = (node: Element, attribute: string) =>
      node
        .getAttribute(attribute)
        ?.split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent?.trim());

    expect(
      ["Invoices", "Yes", "No"].map((name) =>
        names(screen.getByRole("cell", { name }), "headers"),
      ),
    ).toEqual([["Permission"], ["Finance", "Editor"], ["Finance", "Viewer"]]);

    const controls = [...container.querySelectorAll("[aria-controls]")];
    expect(controls.length).toBeGreaterThan(0);
    for (const control of controls) {
      expect(names(control, "aria-controls")).not.toContain(undefined);
    }
  });

  it("puts skeleton rows with a cell per column under both header rows", () => {
    const { container } = render(DataTable, {
      props: {
        headers,
        rows: [],
        batchSelection: true,
        loading: true,
        skeletonCount: 2,
      },
    });

    expect(screen.getAllByRole("columnheader")[0]).toContainElement(
      screen.getByRole("checkbox", { name: "Select all rows" }),
    );
    expect(columnHeaders()[0]).toEqual(["", null, "2"]);
    expect(
      [...container.querySelectorAll("tbody tr")].map(
        (row) => row.querySelectorAll("td").length,
      ),
    ).toEqual([6, 6]);
  });

  it("ties the total of a row group to its column's group", () => {
    render(DataTable, {
      props: {
        headers: headers.map((header) => ({
          ...header,
          summary: header.key === "a2" ? ("sum" as const) : undefined,
        })),
        rows,
        groupBy: () => "Core",
      },
    });

    const total = screen.getByRole("cell", { name: "62" });
    expect(
      total
        .getAttribute("headers")
        ?.split(" ")
        .map((id) => document.getElementById(id)?.textContent?.trim()),
    ).toEqual(["Q2", "Actual", expect.stringContaining("Core")]);
  });

  it("prints the group in each column's name", () => {
    render(DataTable, { props: { headers, rows, print: true } });

    window.dispatchEvent(new Event("beforeprint"));
    const names = [
      ...document.querySelectorAll(".bx--data-table-print th"),
    ].map((cell) => cell.textContent);
    window.dispatchEvent(new Event("afterprint"));
    expect(names).toEqual([
      "Cost center",
      "Q1 Plan",
      "Q1 Actual",
      "Q2 Plan",
      "Q2 Actual",
    ]);
  });

  it("ties each cell to its group and its column", () => {
    render(DataTable, { props: { headers, rows } });

    const [name, , , , actual] = within(getTableRows()[1]).getAllByRole("cell");
    const labels = (cell: HTMLElement) =>
      cell
        .getAttribute("headers")
        ?.split(" ")
        .map((id) => document.getElementById(id)?.textContent?.trim());
    expect(labels(name)).toEqual(["Cost center"]);
    expect(labels(actual)).toEqual(["Q2", "Actual"]);
  });

  it("keeps one plain header row when no visible column has a group", () => {
    const { container } = render(DataTable, {
      props: { headers: hide("p1", "a1", "p2", "a2"), rows, expandable: true },
    });

    expect(container.querySelectorAll("thead tr")).toHaveLength(1);
    expect(container.querySelector("[rowspan], colgroup")).toBeNull();
  });

  it("spans only the visible columns of a group", async () => {
    const { rerender } = render(DataTable, {
      props: { headers: hide("p1", "p2", "a2"), rows },
    });
    expect(columnHeaders()).toEqual([
      ["Cost center", null, "2"],
      ["Q1", "1", null],
      ["Actual", null, null],
    ]);

    await rerender({ headers: [headers[1], headers[3], headers[2]] });
    expect(columnHeaders().slice(0, 3)).toEqual([
      ["Q1", "1", null],
      ["Q2", "1", null],
      ["Q1", "1", null],
    ]);
  });

  it("names a column with its group outside the header", async () => {
    render(DataTable, { props: { headers, rows, sortable: true } });
    await user.click(screen.getAllByRole("button", { name: /Actual/ })[0]);
    expect(await screen.findByText("Sorted by Q1 Actual, ascending")).toBe(
      screen.getByRole("status"),
    );

    expect(toCsv(headers, []).split("\r\n")[0]).toBe(
      "Cost center,Q1 Plan,Q1 Actual,Q2 Plan,Q2 Actual",
    );

    render(ToolbarColumnVisibility, { props: { headers, open: true } });
    expect(
      screen.getByRole("menuitemcheckbox", { name: "Q2 Plan" }),
    ).toBeInTheDocument();
  });
});
