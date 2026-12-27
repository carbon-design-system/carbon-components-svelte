import { within } from "@testing-library/svelte";

/** The texts of a table's cells, row by row, without the empty ones. */
export const rowTexts = (table: HTMLElement) =>
  within(table)
    .getAllByRole("row")
    .map((row) =>
      Array.from(row.children, (cell) => cell.textContent?.trim() ?? "").filter(
        Boolean,
      ),
    );
