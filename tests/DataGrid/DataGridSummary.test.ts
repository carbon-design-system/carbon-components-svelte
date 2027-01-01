import { render, screen } from "@testing-library/svelte";
import DataGridSummary from "carbon-components-svelte/DataGrid/DataGridSummary.svelte";
import type { ComponentProps } from "svelte";

const dollars = (value: number) => `$${value.toFixed(2)}`;
const percent = (value: number) => `${value.toFixed(1)}%`;

const columns = [
  { key: "service" },
  { key: "spend", format: dollars },
  { key: "budget", format: dollars },
  { key: "used", format: percent, summary: ["average" as const] },
];
const rows = [
  { service: "Billing", spend: 10, budget: 20, used: 50 },
  { service: "Checkout", spend: 30, budget: null, used: 75 },
  { service: "Search", spend: 5.5, budget: 11, used: 50 },
];

/** Select from a row and column to another, both inclusive. */
const range = (
  startRow: number,
  startColumn: number,
  endRow: number,
  endColumn: number,
) => ({ startRow, startColumn, endRow, endColumn });

function setup(props: Partial<ComponentProps<DataGridSummary>>) {
  render(DataGridSummary, { props: { rows, columns, ...props } });
  const group = screen.getByRole("group", { name: "Selection summary" });
  return {
    text: group.querySelector("span")?.textContent?.trim(),
    figures: [...group.querySelectorAll("dt")].map((name) => [
      name.textContent,
      name.nextElementSibling?.textContent?.trim(),
    ]),
  };
}

describe("DataGridSummary", () => {
  it("shows the number of rows when nothing is selected", () => {
    expect(setup({ selection: null })).toEqual({ text: "3 rows", figures: [] });
  });

  it("counts the changes that aren't saved", () => {
    const changed = rows.map((row, id) => ({ ...row, id }));
    expect(
      setup({
        rows: changed,
        changes: { 1: { budget: 60 }, 2: { spend: 99 } },
        selection: range(0, 1, 1, 2),
      }).figures,
    ).toEqual([
      ["Average", "$30.00"],
      ["Count", "4"],
      ["Sum", "$120.00"],
    ]);
  });

  it("writes the figures with the columns' format, over numbers only", () => {
    expect(setup({ selection: range(0, 0, 1, 2) })).toEqual({
      text: "2 rows by 3 columns",
      figures: [
        ["Average", "$20.00"],
        ["Count", "3"],
        ["Sum", "$60.00"],
      ],
    });
  });

  it("only counts numbers with different formats", () => {
    expect(setup({ selection: range(0, 1, 1, 3) }).figures).toEqual([
      ["Count", "5"],
    ]);
  });

  it("only counts numbers whose format reads the row", () => {
    const format = (value: number, row: Record<string, unknown>) =>
      value.toLocaleString("en", {
        style: "currency",
        currency: String(row.currency),
      });
    expect(
      setup({
        columns: [{ key: "price", format }],
        rows: [
          { price: 1, currency: "USD" },
          { price: 2, currency: "EUR" },
        ],
        selection: range(0, 0, 1, 0),
      }).figures,
    ).toEqual([["Count", "2"]]);
  });

  it("leaves out a figure the column doesn't allow", () => {
    expect(setup({ selection: range(0, 3, 1, 3) }).figures).toEqual([
      ["Average", "62.5%"],
      ["Count", "2"],
    ]);
  });

  it("shows no figures for text, or for one number", () => {
    expect(setup({ selection: range(0, 0, 2, 0) }).figures).toEqual([]);
    document.body.innerHTML = "";
    expect(setup({ selection: range(0, 0, 0, 1) }).figures).toEqual([]);
  });

  it("shows no figures while a selected row is missing", () => {
    expect(
      setup({ rows: [rows[0], rows[1]], selection: range(0, 1, 2, 2) }),
    ).toEqual({
      text: "1 of the selected rows hasn't loaded",
      figures: [],
    });
  });

  it("says that rows are loading, but only after a second", async () => {
    vi.useFakeTimers();
    setup({ selection: null, totalRows: 128400, loading: true });
    const group = screen.getByRole("group", { name: "Selection summary" });
    expect(group).toHaveTextContent(`${(128400).toLocaleString()} rows`);

    await vi.advanceTimersByTimeAsync(1000);
    expect(group).toHaveTextContent(/^Loading rows$/);
    vi.useRealTimers();
  });

  it("shows the figures the page picks, in its order", () => {
    expect(
      setup({ selection: range(0, 1, 2, 1), figures: ["sum", "average"] })
        .figures,
    ).toEqual([
      ["Sum", "$45.50"],
      ["Average", "$15.17"],
    ]);
  });
});
