import { render, screen, within } from "@testing-library/svelte";
import { user } from "../utils/user";
import DataTableRowHeader from "./DataTableRowHeader.test.svelte";

const headers = [
  { key: "id", value: "Quote" },
  { key: "supplier", value: "Supplier" },
  { key: "menu", empty: true as const },
];
const rows = [
  { id: "Q-2291", supplier: "Kestrel" },
  { id: "Q-2287", supplier: "Halden" },
];

describe("DataTable rowHeader", () => {
  it.each([false, true])(
    "names each row by one of its cells (virtualize: %s)",
    async (virtualize) => {
      const onCell = vi.fn();
      const onRow = vi.fn();
      render(DataTableRowHeader, {
        props: {
          headers,
          rows,
          virtualize: virtualize && { threshold: 0 },
          onCell,
          onRow,
        },
      });

      const names = screen.getAllByRole("rowheader");
      expect(names.map((name) => name.textContent?.trim())).toEqual([
        "Kestrel",
        "Halden",
      ]);
      expect(names[1]).toHaveAttribute("scope", "row");
      expect(names[1]).toHaveClass("bx--table-cell", "supplier-1");
      // An explicit `headers` would leave the row header out.
      const cell = screen.getByRole("cell", { name: "Q-2287" });
      expect(cell).not.toHaveAttribute("headers");

      await user.click(names[1]);
      expect(onCell.mock.calls[0][0].detail.cell).toMatchObject({
        key: "supplier",
        value: "Halden",
      });
      expect(onCell.mock.calls[0][0].detail.currentTarget).toBe(names[1]);
      expect(onRow).toHaveBeenCalledTimes(1);
      await user.click(
        within(names[1].closest("tr") as HTMLElement).getAllByRole("cell")[1],
      );
      expect(onCell).toHaveBeenCalledTimes(1);
    },
  );
});
