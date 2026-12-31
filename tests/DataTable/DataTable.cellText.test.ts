import { render, screen, within } from "@testing-library/svelte";
import { pivot } from "carbon-components-svelte/DataTable/pivot.js";
import DataTableCellText from "./DataTableCellText.test.svelte";

const props = {
  locale: "de-DE",
  headers: [
    { key: "name", value: "Bank" },
    {
      key: "paid",
      value: "Paid",
      kind: "number",
      format: { minimumFractionDigits: 2 },
    },
    {
      key: "open",
      value: "Open",
      display: (value: number) => `${value} invoices`,
    },
  ] as const,
  rows: [
    { id: "a", name: "Sparkasse", paid: 12480.5, open: 3 },
    { id: "b", name: "Volksbank", paid: null, open: 0 },
  ],
};

const texts = (id: string) =>
  within(screen.getByTestId(id))
    .getAllByRole("row")
    .map((row) => row.textContent?.replace(/\s+/g, " ").trim());

describe("DataTable cell slot text", () => {
  it.each([
    ["rows", {}],
    ["a row header", { rowHeader: "name" }],
    ["virtualized rows", { virtualize: { threshold: 1 } }],
  ])("is what the table writes without the slot, with %s", (_, extra) => {
    render(DataTableCellText, { props: { table: { ...props, ...extra } } });

    expect(texts("slotted")).toEqual(texts("plain"));
    expect(texts("slotted")[1]).toContain("12.480,50");
  });

  it("is a dash for a total without a number in a number column", () => {
    const missing = { value: "Paid", summary: "sum" } as const;
    render(DataTableCellText, {
      props: {
        table: {
          headers: [
            { key: "name", value: "Bank" },
            { ...missing, key: "paid", kind: "number" },
            {
              ...missing,
              key: "due",
              kind: "number",
              display: (value: number) => `$${value}`,
            },
            { ...missing, key: "open" },
          ],
          rows: [{ id: "a", name: "Nord", paid: null, due: null, open: "" }],
          groupBy: "name",
        },
      },
    });

    expect(texts("slotted")).toEqual(texts("plain"));
    expect(texts("slotted")[1]).toMatch(/^Nord 1 ?– ?–$/);
  });

  it("is a dash on the heading of a group without a record", () => {
    const { headers, rows, groupBy } = pivot(
      [
        { bank: "Nord", month: "Oct", reason: "Closed", amount: 1200 },
        { bank: "Sur", month: "Oct", reason: "Timed out", amount: 5 },
      ],
      { rows: ["bank", "month"], columns: "reason", value: "amount" },
    );
    render(DataTableCellText, {
      props: { table: { locale: "de-DE", headers, rows, groupBy } },
    });

    expect(texts("slotted")).toEqual(texts("plain"));
    expect(texts("slotted")[1]).toMatch(/^Nord 1 ?1\.200 ?– ?1\.200$/);
  });
});
