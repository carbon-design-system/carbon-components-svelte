import { render } from "@testing-library/svelte";
import { splitColumns } from "carbon-components-svelte/DataTable/print-view.js";
import type { ComponentProps } from "svelte";
import DataTablePrint from "./DataTablePrint.test.svelte";

type Props = ComponentProps<DataTablePrint>;

const view = () => document.querySelector(".bx--data-table-print");

/** The tables that print, as rows of cell texts. */
function printed() {
  window.dispatchEvent(new Event("beforeprint"));
  const tables = [...(view()?.querySelectorAll("table") ?? [])].map((table) =>
    [...table.rows].map((row) =>
      [...row.cells].map((cell) => cell.textContent),
    ),
  );
  window.dispatchEvent(new Event("afterprint"));
  expect(view()).toBeNull();
  return tables;
}

const setup = (props: Props["props"], rest: Omit<Props, "props"> = {}) =>
  render(DataTablePrint, { props: { props, ...rest } });

describe("DataTable print", () => {
  it("prints every row in the table's order, with the text of display", () => {
    setup({
      print: true,
      title: "Services",
      sortable: true,
      sortKey: "cost",
      sortDirection: "ascending",
      pageSize: 1,
      page: 2,
    });

    expect(printed()).toEqual([
      [
        ["Services"],
        ["Name", "Cost", "Team"],
        ["Search", "$100", "Data"],
        ["Billing", "$200", "Core"],
        ["Payments", "$300", "Core"],
      ],
    ]);
  });

  it("prints the total under its columns, beside a checkbox column", () => {
    setup({ print: { title: "Cost", about: "2026" } }, { footer: true });

    const [[title, , ...rows]] = printed();
    expect(title).toEqual(["Cost, 2026"]);
    expect(rows.at(-1)).toEqual(["Total", "$600", ""]);
  });

  it("prints every group with its count and totals, also a collapsed one", () => {
    const teams = { groupBy: "owner.team", collapsedGroups: ["Core"] } as const;
    const { unmount } = setup({ print: true, ...teams }, { summary: true });
    expect(printed()[0].slice(1)).toEqual([
      ["Core (2)", "$500", ""],
      ["Payments", "$300", "Core"],
      ["Billing", "$200", "Core"],
      ["Data (1)", "$100", ""],
      ["Search", "$100", "Data"],
    ]);
    unmount();

    const row = { id: "z", name: "Archive", cost: 5, owner: { team: "Data" } };
    setup({ print: { rows: () => [row] }, ...teams }, { summary: true });
    expect(printed()[0].slice(1)).toEqual([
      ["Data (1)", "$5", ""],
      ["Archive", "$5", "Data"],
    ]);
  });

  it("does nothing without print", () => {
    setup({});
    expect(printed()).toEqual([]);
  });

  it("waits for the rows of a server before it prints", async () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    const row = { id: "z", name: "Archive", cost: 5, owner: { team: "Data" } };
    const { component } = setup({
      print: { rows: () => Promise.resolve([row]) },
    });

    // The browser's own command can't wait.
    expect(printed()[0]).toHaveLength(4);

    const printing = component.printRows();
    expect(print).not.toHaveBeenCalled();
    await printing;
    expect(print).toHaveBeenCalledTimes(1);
    expect(printed()).toEqual([
      [
        ["Name", "Cost", "Team"],
        ["Archive", "$5", "Data"],
      ],
    ]);
    print.mockRestore();
  });

  it("prints the other tables beside one with no columns", () => {
    setup({ print: true, headers: [] });
    setup({ print: true, title: "Services" });

    expect(printed()[0][0]).toEqual(["Services"]);
  });

  it("leaves nothing behind when the table goes away while it prints", () => {
    const { unmount } = setup({ print: true });
    window.dispatchEvent(new Event("beforeprint"));
    expect(view()).not.toBeNull();
    unmount();
    expect(view()).toBeNull();
  });
});

describe("splitColumns", () => {
  it("starts each part with the first column and fills the page", () => {
    expect(splitColumns([100, 300, 300, 200, 100], 700)).toEqual([
      [0, 1, 2],
      [0, 3, 4],
    ]);
  });

  it("gives a column that never fits a part of its own", () => {
    expect(splitColumns([100, 900, 100], 700)).toEqual([
      [0, 1],
      [0, 2],
    ]);
  });
});
