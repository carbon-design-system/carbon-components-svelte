import { render, screen } from "@testing-library/svelte";
import DataTableComponent from "carbon-components-svelte/DataTable/DataTable.svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import DataTable from "./DataTable.test.svelte";
import DataTableRefreshRow from "./DataTableRefreshRow.test.svelte";
import DataTableRowsMutatedInPlace from "./DataTableRowsMutatedInPlace.test.svelte";
import {
  eventNames,
  getBodyRows,
  getCells,
  getFirstBodyRow,
  getRowTexts,
} from "./helpers";
import { describeRowsMutatedInPlace } from "./rows-mutated-in-place-suite";

const NAME_HEADER = /Name/;

describe("DataTable body cells", () => {
  const rows = [
    { id: "a", name: "Load Balancer 3", protocol: "HTTP" },
    { id: "b", name: "Load Balancer 1", protocol: "HTTP" },
  ];

  describe("empty column", () => {
    const headers = [
      { key: "name", value: "Name" },
      { key: "actions", value: "", empty: true },
    ] as const;

    it("pairs a data cell with its header and leaves an empty cell unpaired", () => {
      render(DataTable, { props: { headers, rows } });

      const nameHeader = screen.getAllByRole("columnheader")[0];
      const [nameCell, actionsCell] = getCells(getBodyRows()[0]);

      expect(nameHeader.id).toBeTruthy();
      expect(nameCell).toHaveAttribute("headers", nameHeader.id);
      expect(actionsCell).not.toHaveAttribute("headers");
    });

    it("dispatches cell events for a data cell but not an empty cell", async () => {
      const onevent = vi.fn();
      render(DataTable, { props: { headers, rows, onevent } });

      const [nameCell, actionsCell] = getCells(getBodyRows()[0]);

      await user.click(actionsCell);
      expect(eventNames(onevent, "click")).toEqual(["click", "click:row"]);

      onevent.mockClear();
      await user.click(nameCell);
      expect(eventNames(onevent, "click")).toEqual([
        "click",
        "click:cell",
        "click",
        "click:row",
      ]);
    });
  });
});

describe("DataTable refreshRow / refreshCells", () => {
  it("updates a row after in-place edit when refreshRow is called", async () => {
    const { component } = render(DataTableRefreshRow);
    expect(getRowTexts(getFirstBodyRow())).toEqual(["alpha", "ALPHA"]);

    component.mutateAndRefreshRow();
    await tick();

    expect(getRowTexts(getFirstBodyRow())).toEqual(["beta", "BETA"]);
  });

  it("does not update cells after in-place edit without refresh", async () => {
    const { component } = render(DataTableRefreshRow);
    expect(getRowTexts(getFirstBodyRow())).toEqual(["alpha", "ALPHA"]);

    component.mutateNoRefresh();
    await tick();

    expect(getRowTexts(getFirstBodyRow())).toEqual(["alpha", "ALPHA"]);
  });

  it("updates all rows when refreshCells is called", async () => {
    const { component } = render(DataTableRefreshRow);
    expect(getRowTexts(getFirstBodyRow())).toEqual(["alpha", "ALPHA"]);

    component.mutateAndRefreshCells();
    await tick();

    expect(getRowTexts(getFirstBodyRow())).toEqual(["delta", "DELTA"]);
  });
});

describe("DataTable highlightedRowIds", () => {
  const headers = [
    { key: "name", value: "Name" },
    { key: "port", value: "Port" },
  ] as const;

  const rows = [
    { id: "a", name: "Load Balancer 3", port: 3000 },
    { id: "b", name: "Load Balancer 1", port: 443 },
    { id: "c", name: "Load Balancer 2", port: 80 },
  ];

  it("reacts when highlightedRowIds changes", async () => {
    const { container, rerender } = render(DataTableComponent, {
      props: { headers, rows, highlightedRowIds: [] },
    });

    expect(
      container.querySelector(".bx--data-table--highlighted-row"),
    ).not.toBeInTheDocument();

    await rerender({ headers, rows, highlightedRowIds: ["c"] });

    const highlightedRow = container.querySelector("tr[data-row='c']");
    expect(highlightedRow).toHaveClass("bx--data-table--highlighted-row");
    expect(container.querySelector("tr[data-row='a']")).not.toHaveClass(
      "bx--data-table--highlighted-row",
    );
  });
});

describe("DataTable displayedRowIds", () => {
  const headers = [
    { key: "name", value: "Name" },
    { key: "port", value: "Port" },
  ] as const;

  const rows = [
    { id: "a", name: "Echo", port: 3000 },
    { id: "b", name: "Alpha", port: 443 },
    { id: "c", name: "Delta", port: 80 },
    { id: "d", name: "Alpine", port: 8080 },
  ];

  it("follows the sort on every page", async () => {
    const ondisplayedrowids = vi.fn();
    render(DataTable, {
      props: {
        headers,
        rows,
        sortable: true,
        pageSize: 2,
        page: 1,
        ondisplayedrowids,
      },
    });
    expect(ondisplayedrowids).toHaveBeenLastCalledWith(["a", "b", "c", "d"]);

    await user.click(screen.getByRole("button", { name: NAME_HEADER }));

    expect(ondisplayedrowids).toHaveBeenLastCalledWith(["b", "d", "c", "a"]);
  });

  it.each(["remove", "hide"] as const)(
    "leaves out the rows a search filters out with filterMode %s",
    async (filterMode) => {
      const ondisplayedrowids = vi.fn();
      render(DataTable, {
        props: {
          headers,
          rows,
          filterMode,
          search: true,
          sortable: true,
          sortKey: "port",
          sortDirection: "descending",
          ondisplayedrowids,
        },
      });

      await user.type(screen.getByRole("searchbox"), "alp");
      expect(ondisplayedrowids).toHaveBeenLastCalledWith(["d", "b"]);

      await user.clear(screen.getByRole("searchbox"));
      expect(ondisplayedrowids).toHaveBeenLastCalledWith(["d", "a", "b", "c"]);
    },
  );

  it("follows the groups and leaves out the rows of a collapsed one", async () => {
    const ondisplayedrowids = vi.fn();
    const { rerender } = render(DataTable, {
      props: {
        headers,
        rows,
        sortKey: "port",
        sortDirection: "ascending",
        sortable: true,
        groupBy: (row: { id: string }) =>
          "bd".includes(row.id) ? "A" : row.id,
        ondisplayedrowids,
      },
    });
    expect(ondisplayedrowids).toHaveBeenLastCalledWith(["a", "b", "d", "c"]);

    await rerender({ collapsedGroups: ["A"] });
    expect(ondisplayedrowids).toHaveBeenLastCalledWith(["a", "c"]);
  });

  it("keeps the same array when a cell changes but the order doesn't", async () => {
    const ondisplayedrowids = vi.fn();
    const { rerender } = render(DataTable, {
      props: { headers, rows, ondisplayedrowids },
    });
    const before = ondisplayedrowids.mock.lastCall?.[0];

    await rerender({
      rows: rows.map((row) => (row.id === "c" ? { ...row, port: 81 } : row)),
    });
    expect(screen.getByText("81")).toBeInTheDocument();
    expect(ondisplayedrowids.mock.lastCall?.[0]).toBe(before);

    await rerender({ rows: rows.slice(1) });
    expect(ondisplayedrowids).toHaveBeenLastCalledWith(["b", "c", "d"]);
  });
});

describeRowsMutatedInPlace("reassigned to itself", DataTableRowsMutatedInPlace);

describe("DataTable rows mutated in place without reassignment", () => {
  it("sorts the rows it holds", async () => {
    render(DataTableRowsMutatedInPlace);
    await user.click(
      screen.getByRole("button", { name: "Replace rows silently" }),
    );
    await user.click(screen.getByRole("button", { name: NAME_HEADER }));

    expect(getBodyRows().map((row) => row.textContent?.trim())).toEqual([
      "Charlie",
      "Delta",
    ]);
  });
});
