import { render, screen, waitFor } from "@testing-library/svelte";
import type { DataTableFilter } from "carbon-components-svelte/DataTable/column-filters.js";
import { user } from "../utils/user";
import TableFilters from "./TableFilters.test.svelte";

const FILTERS: DataTableFilter[] = [
  { key: "supplier", op: "contains", values: ["e"] },
  { key: "status", op: "eq", values: ["Approved"] },
  { key: "amount", op: "gte", values: [10000] },
];
const tags = () =>
  [...document.querySelectorAll(".bx--tag__label")].map((tag) =>
    tag.textContent?.trim(),
  );
const rows = () => screen.queryAllByRole("row").length - 1;
const remove = (text: string) =>
  screen.getByRole("button", { name: `Remove filter ${text}` });

describe("TableFilters", () => {
  it.each<[Omit<DataTableFilter, "key">, string]>([
    [{ op: "eq", values: [1, 2000] }, "1, 2,000"],
    [{ op: "eq", values: [1, 2, 3] }, "1 and 2 more"],
    [{ op: "eq", values: [""] }, "blank"],
    [{ op: "eq", values: [1], negated: true }, "not 1"],
    [{ op: "contains", values: ["1000"] }, "contains “1000”"],
    [{ op: "gte", values: [1000] }, "from 1,000"],
    [{ op: "lte", values: [1000] }, "up to 1,000"],
    [{ op: "between", values: [1000, 2000] }, "1,000 to 2,000"],
    [{ op: "between", values: ["", 2000] }, "up to 2,000"],
  ])("names %j", (filter, text) => {
    render(TableFilters, {
      props: { filters: [{ key: "amount", ...filter }] },
    });
    expect(tags()).toEqual([`Amount, USD: ${text}`]);
  });

  it("takes a text for one filter and formats the others", () => {
    render(TableFilters, {
      props: {
        filters: FILTERS,
        filterText: ({ key }) => (key === "status" ? "signed" : undefined),
      },
    });
    expect(tags()).toEqual([
      "Supplier: contains “e”",
      "Status: signed",
      "Amount, USD: from 10,000",
    ]);
  });

  it("removes a filter, and moves focus to the next, then the search", async () => {
    const onFilter = vi.fn();
    render(TableFilters, { props: { filters: FILTERS, onFilter } });
    expect(rows()).toBe(1);

    await user.click(remove("Status: Approved"));
    expect(screen.getByText("supplier,amount")).toBeInTheDocument();
    expect(remove("Amount, USD: from 10,000")).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(remove("Supplier: contains “e”")).toHaveFocus();
    expect(rows()).toBe(2);

    await user.keyboard("{Enter}");
    expect(screen.getByRole("searchbox")).toHaveFocus();
    expect(rows()).toBe(3);
    expect(onFilter.mock.calls).toEqual([
      ["supplier,amount"],
      ["supplier"],
      [""],
    ]);
  });

  it("clears every filter", async () => {
    render(TableFilters, { props: { filters: FILTERS } });

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(rows()).toBe(3);
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    expect(screen.getByRole("searchbox")).toHaveFocus();
  });

  it("shows no tag for a filter without a value", () => {
    render(TableFilters, {
      props: { filters: [{ key: "supplier", op: "contains", values: [" "] }] },
    });
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
  });

  it("keeps the filters when the event is canceled", async () => {
    render(TableFilters, { props: { filters: FILTERS, cancel: true } });

    await user.click(remove("Status: Approved"));
    expect(tags()).toHaveLength(3);
    expect(remove("Status: Approved")).toHaveFocus();
  });

  it("announces the number of rows when it changes", async () => {
    render(TableFilters, { props: { filters: FILTERS } });
    const announced = () =>
      screen.getAllByRole("status").map((status) => status.textContent);
    expect(screen.getByRole("group")).toHaveTextContent("1 of 3 rows");
    expect(announced().join("")).toBe("");

    await user.click(remove("Amount, USD: from 10,000"));
    await waitFor(() => expect(announced()).toContain("2 of 3 rows"));

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => expect(announced()).toContain("3 rows"));
  });

  it("leaves the rows of a server as given", async () => {
    const onFilter = vi.fn();
    const { rerender } = render(TableFilters, {
      props: { externalFilter: true, filters: FILTERS, onFilter },
    });
    expect(rows()).toBe(3);

    await user.click(remove("Status: Approved"));
    expect(onFilter).toHaveBeenCalledWith("supplier,amount");
    expect(tags()).toHaveLength(2);

    await rerender({ rows: [] });
    expect(screen.getByRole("cell", { name: "No results" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByRole("cell", { name: "No orders yet" })).toBeVisible();
  });
});
