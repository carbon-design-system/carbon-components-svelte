import { render, screen } from "@testing-library/svelte";
import type { DataTableRow } from "carbon-components-svelte/DataTable/DataTable.svelte";
import DataTableNumericSearch from "./DataTableNumericSearch.test.svelte";

describe("DataTable numeric search values", () => {
  it("filters rows when the initial search value is a number", () => {
    render(DataTableNumericSearch);
    expect(screen.getByTestId("matched")).toHaveTextContent(/^1$/);
    expect(screen.getByRole("cell", { name: "8080" })).toBeInTheDocument();
    expect(screen.queryByRole("cell", { name: "443" })).not.toBeInTheDocument();
  });

  it("treats zero as a search term rather than an empty query", () => {
    render(DataTableNumericSearch, { props: { value: 0 } });
    expect(screen.getByTestId("matched")).toHaveTextContent(/^1,3$/);
    expect(screen.queryByRole("cell", { name: "443" })).not.toBeInTheDocument();
  });

  it("shows every row while the value is null", () => {
    render(DataTableNumericSearch, { props: { value: null } });
    expect(screen.getByTestId("matched")).toHaveTextContent(/^1,2,3$/);
  });

  it("replays a numeric search when rows or filter mode change", async () => {
    const { rerender } = render(DataTableNumericSearch);
    await rerender({
      rows: [
        { id: 4, port: 8080 },
        { id: 5, port: 443 },
      ],
    });
    expect(screen.getByTestId("matched")).toHaveTextContent(/^4$/);
    await rerender({ filterMode: "hide" });
    expect(screen.getByTestId("matched")).toHaveTextContent(/^4$/);
    expect(screen.getByRole("cell", { name: "8080" })).toBeInTheDocument();
    await rerender({ filterMode: "remove" });
    expect(screen.getByTestId("matched")).toHaveTextContent(/^4$/);
    await rerender({ value: "" });
    expect(screen.getByTestId("matched")).toHaveTextContent(/^4,5$/);
  });

  it("passes the normalized text to a custom filter", () => {
    const custom = vi.fn(
      (row: DataTableRow, query: string | number) => String(row.port) === query,
    );
    render(DataTableNumericSearch, { props: { shouldFilterRows: custom } });
    expect(custom).toHaveBeenCalledWith({ id: 1, port: 8080 }, "8080");
    expect(screen.getByTestId("matched")).toHaveTextContent(/^1$/);
  });
});
