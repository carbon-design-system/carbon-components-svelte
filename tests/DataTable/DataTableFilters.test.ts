import { render, screen } from "@testing-library/svelte";
import type { DataTableFilter } from "carbon-components-svelte/DataTable/column-filters.js";
import { user } from "../utils/user";
import DataTableFilters from "./DataTableFilters.test.svelte";

const protocol = (...values: string[]): DataTableFilter[] => [
  { key: "protocol", op: "eq", values },
];
const rowIds = () =>
  [...document.querySelectorAll<HTMLElement>("tbody tr[data-row]")]
    .filter((row) => !row.hidden)
    .map((row) => row.dataset.row)
    .join();

describe("DataTable filters", () => {
  it("shows the rows that match, and all of them again after", async () => {
    const { rerender } = render(DataTableFilters, {
      props: { filters: protocol("HTTP", "SSH") },
    });
    expect(rowIds()).toBe("a,b,d");

    await user.click(screen.getByRole("button", { name: /^Name/ }));
    expect(rowIds()).toBe("b,d,a");

    await rerender({ filters: protocol("Telnet") });
    expect(screen.getByRole("cell", { name: "No results" })).toBeVisible();

    await rerender({ filters: [] });
    expect(rowIds()).toBe("b,d,c,a");
  });

  it("keeps the rows next to an unknown op, and warns once", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const old = JSON.parse('{ "key": "name", "op": "gt", "values": ["B"] }');
    const { rerender } = render(DataTableFilters, {
      props: { filters: [old] },
    });
    expect(rowIds()).toBe("a,b,c,d");

    await rerender({ filters: [old, ...protocol("HTTP")] });
    expect(rowIds()).toBe("a,b");
    expect(warn.mock.calls).toEqual([
      [expect.stringContaining('on "name" with the unknown op "gt"')],
    ]);
    warn.mockRestore();
  });

  it.each(["remove", "hide"] as const)(
    "combines with the search, and reports both (filterMode: %s)",
    async (filterMode) => {
      const { rerender } = render(DataTableFilters, {
        props: { filterMode, filters: protocol("HTTP") },
      });
      const ids = () =>
        document.querySelector("output:not([data-testid])")?.textContent;
      expect([rowIds(), ids()]).toEqual(["a,b", "a,b"]);

      await user.type(screen.getByRole("searchbox"), "z");
      expect([rowIds(), ids()]).toEqual(["a", "a"]);

      await rerender({ filters: [] });
      expect([rowIds(), ids()]).toEqual(["a", "a"]);

      await user.clear(screen.getByRole("searchbox"));
      await rerender({ filters: protocol("FTP") });
      expect([rowIds(), ids()]).toEqual(["c", "c"]);

      await rerender({
        rows: [
          { id: "e", name: "Kilo", protocol: "HTTP" },
          { id: "f", name: "Lima", protocol: "FTP" },
        ],
      });
      expect([rowIds(), ids()]).toEqual(["f", "f"]);
    },
  );

  it("selects only the rows that match", async () => {
    render(DataTableFilters, {
      props: {
        batchSelection: true,
        filterMode: "hide",
        filters: protocol("HTTP"),
      },
    });

    await user.click(screen.getByRole("checkbox", { name: "Select all rows" }));
    expect(screen.getByTestId("selected")).toHaveTextContent("a,b");
  });

  it("sees a filter added to the same list", async () => {
    render(DataTableFilters, { props: { filters: [] } });

    await user.click(screen.getByRole("button", { name: "Add a filter" }));
    expect(rowIds()).toBe("c");
  });
});
