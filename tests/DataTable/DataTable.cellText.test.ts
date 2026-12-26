import { render, screen, within } from "@testing-library/svelte";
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

describe("DataTable cell slot text", () => {
  it.each([
    ["rows", {}],
    ["a row header", { rowHeader: "name" }],
    ["virtualized rows", { virtualize: { threshold: 1 } }],
  ])("is what the table writes without the slot, with %s", (_, extra) => {
    render(DataTableCellText, { props: { table: { ...props, ...extra } } });
    const texts = (id: string) =>
      within(screen.getByTestId(id))
        .getAllByRole("row")
        .map((row) => row.textContent?.replace(/\s+/g, " ").trim());

    expect(texts("slotted")).toEqual(texts("plain"));
    expect(texts("slotted")[1]).toContain("12.480,50");
  });
});
