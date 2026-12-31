import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import DataTableNumberColumn from "./DataTable.numberColumn.test.svelte";

const rows = [
  { id: "revenue", line: "Revenue", now: 17103, change: 0.1426 },
  { id: "pretax", line: "Pretax income", now: -802, change: -0.32 },
  { id: "tax", line: "Tax", now: null, change: undefined },
];

const texts = (column: number) =>
  [...document.querySelectorAll(`tbody tr td:nth-of-type(${column})`)].map(
    (cell) => cell.textContent?.trim(),
  );

describe("DataTable number columns", () => {
  it("writes numbers in the table's locale and a dash for a missing one", async () => {
    const headers = [
      { key: "line", value: "Line" },
      { key: "now", value: "Q3 2026", kind: "number" },
      {
        key: "change",
        value: "Change",
        kind: "number",
        format: { style: "percent", signDisplay: "exceptZero" },
      },
    ] as const;
    const { rerender } = render(DataTableNumberColumn, {
      props: { headers, rows },
    });

    expect(texts(2)).toEqual(["17,103", "−802", "–"]);
    expect(texts(3)).toEqual(["+14%", "−32%", "–"]);

    await rerender({ locale: "de-DE" });
    expect(texts(2)).toEqual(["17.103", "−802", "–"]);
  });

  it("reads Arabic digits as one number", () => {
    render(DataTableNumberColumn, {
      props: {
        locale: "ar-EG",
        headers: [{ key: "now", value: "Now", kind: "number" }],
        rows,
      },
    });

    expect(texts(1)[0]).toBe("١٧٬١٠٣");
    expect(screen.getByRole("cell", { name: "١٧٬١٠٣" })).toBeInTheDocument();
  });

  it("separates the thousands of four digits in every locale", () => {
    render(DataTableNumberColumn, {
      props: {
        locale: "es-ES",
        headers: [{ key: "now", value: "Now", kind: "number" }],
        rows: [
          { id: 1, now: 14968 },
          { id: 2, now: 6548 },
        ],
      },
    });

    expect(texts(1)).toEqual(["14.968", "6.548"]);
  });

  it("keeps formatted text and lets display write the cell", () => {
    render(DataTableNumberColumn, {
      props: {
        headers: [
          { key: "now", value: "Now", kind: "number" },
          {
            key: "cost",
            value: "Cost",
            kind: "number",
            display: (cost: number | null) => (cost ? `$${cost}` : "Free"),
          },
        ],
        rows: [{ id: 1, now: "14 968", cost: null }],
      },
    });

    expect(texts(1)).toEqual(["14 968"]);
    expect(texts(2)).toEqual(["Free"]);
  });

  it("sorts by the number, and puts a missing one last", async () => {
    render(DataTableNumberColumn, {
      props: {
        headers: [{ key: "now", value: "Now", kind: "number" }],
        rows: [
          { id: 0, now: null },
          { id: 1, now: 1000 },
          { id: 2, now: 9 },
          { id: 3, now: -20 },
        ],
      },
    });

    const sort = screen.getByRole("button", { name: /^Now/ });
    await user.click(sort);
    expect(texts(1)).toEqual(["−20", "9", "1,000", "–"]);
    await user.click(sort);
    expect(texts(1)).toEqual(["1,000", "9", "−20", "–"]);
  });

  it("writes group totals and filters like the cells", () => {
    render(DataTableNumberColumn, {
      props: {
        headers: [
          { key: "region", value: "Region" },
          { key: "cost", value: "Cost", kind: "number", summary: "sum" },
        ],
        rows: [
          { id: 1, region: "EMEA", cost: 1200 },
          { id: 2, region: "EMEA", cost: 2300 },
        ],
        groupBy: "region",
        filters: [{ key: "cost", op: "gte", values: [1000] }],
      },
    });

    const total = document.querySelector(
      ".bx--table-row-group .bx--table-column--number",
    );
    expect(total?.textContent?.trim()).toBe("3,500");
    expect(screen.getByText(/1,000/)).toBeInTheDocument();
  });
});
