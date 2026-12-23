import { render, screen, within } from "@testing-library/svelte";
import type { DataTableFilter } from "carbon-components-svelte/DataTable/column-filters.js";
import { user } from "../utils/user";
import TableColumnFilter from "./TableColumnFilter.test.svelte";

const menuButton = (column: string) =>
  screen.getByRole("button", { name: new RegExp(`^${column} column`) });
const form = () => screen.getByRole("form");
async function open(column: string, item = "Filter") {
  await user.click(menuButton(column));
  await user.click(screen.getByRole("menuitem", { name: item }));
}
const press = (name: string) =>
  user.click(within(form()).getByRole("button", { name }));
const options = () =>
  [...form().querySelectorAll(".bx--table-column-filter__option")].map(
    (option) => option.textContent?.replace(/\s+/g, " ").trim(),
  );
const orders = () =>
  [...document.querySelectorAll("tbody tr td:first-child")]
    .map((cell) => cell.textContent?.trim())
    .join();

describe("TableColumnFilter", () => {
  it("filters by the values checked, in the order of the list", async () => {
    const onFilter = vi.fn();
    render(TableColumnFilter, { props: { onFilter } });

    await open("Status");
    expect(form()).toHaveAccessibleName("Filter by Status");
    expect(options()).toEqual(["Approved 2", "Draft 1", "Blank 1"]);
    expect(screen.getByRole("checkbox", { name: "Approved" })).toHaveFocus();

    await user.click(screen.getByRole("checkbox", { name: "Blank" }));
    await user.click(screen.getByRole("checkbox", { name: "Draft" }));
    expect(onFilter).not.toHaveBeenCalled();
    await press("Apply");
    expect(onFilter.mock.calls).toEqual([
      [[{ key: "status", op: "eq", values: ["Draft", ""] }]],
    ]);
    expect(orders()).toBe("PO-2,PO-4");
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
    expect(menuButton("Status")).toHaveFocus();
    expect(menuButton("Status")).toHaveAccessibleName(
      "Status column, filtered",
    );
  });

  it("counts the rows that the other filters leave", async () => {
    render(TableColumnFilter, {
      props: {
        filters: [
          { key: "amount", op: "gte", values: [10000] },
          { key: "status", op: "eq", values: ["Draft"] },
        ],
      },
    });

    await open("Status", "Change filter");
    expect(options()).toEqual(["Approved 2", "Draft 0", "Blank 0"]);
    expect(screen.getByRole("checkbox", { name: "Blank" })).toBeDisabled();
    const draft = screen.getByRole("checkbox", { name: "Draft" });
    expect(draft).toBeChecked();
    expect(draft).toBeEnabled();
  });

  it("filters booleans, named by the header", async () => {
    render(TableColumnFilter);

    await open("Urgent");
    expect(options()).toEqual(["No 3", "Yes 1"]);
    await user.click(screen.getByRole("checkbox", { name: "Yes" }));
    await press("Apply");
    expect(orders()).toBe("PO-1");
  });

  it("searches a list of more than seven values", async () => {
    const values = ["a", "b", "c", "d", "e", "f", "g", "h"];
    const { rerender } = render(TableColumnFilter, {
      props: { options: values.slice(1).map((value) => ({ value })) },
    });
    await open("Status");
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();

    await rerender({ options: values.map((value) => ({ value })) });
    await user.type(screen.getByRole("searchbox"), "h");
    expect(options()).toEqual(["h"]);
    await user.type(screen.getByRole("searchbox"), "x");
    expect(form()).toHaveTextContent("No values match “hx”.");
  });

  it.each<[string, string, string, DataTableFilter]>([
    [
      "9000",
      "48000.5",
      "PO-1,PO-2,PO-3",
      { key: "amount", op: "between", values: [9000, 48000.5] },
    ],
    [
      "48000.5",
      "9000",
      "PO-1,PO-2,PO-3",
      { key: "amount", op: "between", values: [9000, 48000.5] },
    ],
    ["10000", "", "PO-1,PO-3", { key: "amount", op: "gte", values: [10000] }],
    ["", "0", "", { key: "amount", op: "lte", values: [0] }],
  ])("filters numbers from %p to %p", async (from, to, ids, filter) => {
    const onFilter = vi.fn();
    render(TableColumnFilter, { props: { onFilter } });

    await open("Amount");
    if (from) await user.type(screen.getByLabelText("From"), from);
    if (to) await user.type(screen.getByLabelText("To"), to);
    await user.keyboard("{Enter}");
    expect(onFilter.mock.calls).toEqual([[[filter]]]);
    expect(orders().replace("No results", "")).toBe(ids);

    await open("Amount", "Change filter");
    const { op, values } = filter;
    expect(screen.getByLabelText("From")).toHaveValue(
      op === "lte" ? "" : String(values[0]),
    );
    expect(screen.getByLabelText("To")).toHaveValue(
      op === "gte" ? "" : String(values[values.length - 1]),
    );
  });

  it("filters dates", async () => {
    const onFilter = vi.fn();
    render(TableColumnFilter, {
      props: {
        filters: [{ key: "ordered", op: "gte", values: ["2026-12-09"] }],
        onFilter,
      },
    });

    await open("Ordered", "Change filter");
    expect(screen.getByLabelText("From")).toHaveValue("2026-12-09");
    expect(screen.getByLabelText("To")).toHaveValue("");
    await user.type(screen.getByLabelText("To"), "2026-12-14{Enter}");
    expect(onFilter.mock.calls).toEqual([
      [
        [
          {
            key: "ordered",
            op: "between",
            values: ["2026-12-09", "2026-12-14"],
          },
        ],
      ],
    ]);
    expect(orders()).toBe("PO-2,PO-3");
  });

  it("filters text, and clears the filter", async () => {
    render(TableColumnFilter);

    await open("Supplier");
    expect(
      within(form()).getByRole("button", { name: "Clear" }),
    ).toBeDisabled();
    await user.type(screen.getByLabelText("Supplier contains"), "e{Enter}");
    expect(orders()).toBe("PO-1,PO-2,PO-4");

    await open("Supplier", "Change filter");
    expect(screen.getByLabelText("Supplier contains")).toHaveValue("e");
    await press("Clear");
    expect(orders()).toBe("PO-1,PO-2,PO-3,PO-4");
    expect(menuButton("Supplier")).toHaveFocus();
  });

  it.each<[Omit<DataTableFilter, "key">, string, string]>([
    [{ op: "eq", values: ["Draft", ""] }, "status", "Is not Draft, Blank"],
    [{ op: "contains", values: ["e"] }, "supplier", "Does not contain “e”"],
    [{ op: "gte", values: [1] }, "amount", "Is not from 1"],
    [{ op: "between", values: ["", 9] }, "amount", "Is not up to 9"],
    [{ op: "between", values: [1, 9] }, "amount", "Is not 1 to 9"],
  ])("names a negated filter: %j", async (filter, key, text) => {
    render(TableColumnFilter, {
      props: { filters: [{ key, ...filter, negated: true }] },
    });
    const column = key.charAt(0).toUpperCase() + key.slice(1);
    await open(column, "Change filter");
    expect(
      within(form()).getByRole("button", { name: `Remove filter ${text}` }),
    ).toBeInTheDocument();
  });

  it("keeps a negated filter until it is removed or replaced", async () => {
    const onFilter = vi.fn();
    const filters: DataTableFilter[] = [
      { key: "status", op: "eq", values: ["Draft"], negated: true },
    ];
    const { rerender } = render(TableColumnFilter, {
      props: { filters, onFilter },
    });

    await open("Status", "Change filter");
    expect(screen.getByRole("checkbox", { name: "Approved" })).toHaveFocus();
    await press("Apply");
    expect(onFilter).not.toHaveBeenCalled();
    expect(orders()).toBe("PO-1,PO-3,PO-4");

    await open("Status", "Change filter");
    await press("Remove filter Is not Draft");
    expect(onFilter.mock.calls).toEqual([[[]]]);
    expect(orders()).toBe("PO-1,PO-2,PO-3,PO-4");
    expect(menuButton("Status")).toHaveFocus();

    await rerender({ filters });
    await open("Status", "Change filter");
    await user.click(screen.getByRole("checkbox", { name: "Blank" }));
    await press("Apply");
    expect(onFilter.mock.calls[1]).toEqual([
      [{ key: "status", op: "eq", values: [""] }],
    ]);
  });

  it("opens a range without an end as an empty field", async () => {
    render(TableColumnFilter, {
      props: { filters: [{ key: "amount", op: "between", values: [10, ""] }] },
    });
    await open("Amount", "Change filter");
    expect(screen.getByLabelText("From")).toHaveValue("10");
    expect(screen.getByLabelText("To")).toHaveValue("");
  });

  it("leaves the filter as it was on Escape, or without a change", async () => {
    const onFilter = vi.fn();
    render(TableColumnFilter, {
      props: {
        filters: [{ key: "status", op: "eq", values: ["Draft"] }],
        onFilter,
      },
    });

    await open("Status", "Change filter");
    await user.click(screen.getByRole("checkbox", { name: "Approved" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
    expect(menuButton("Status")).toHaveFocus();

    await open("Status", "Change filter");
    expect(
      screen.getByRole("checkbox", { name: "Approved" }),
    ).not.toBeChecked();
    await press("Apply");
    expect(onFilter).not.toHaveBeenCalled();
    expect(orders()).toBe("PO-2");
  });

  it("offers no form for a column without `filter`", () => {
    render(TableColumnFilter);
    expect(
      screen.queryByRole("button", { name: "Order column" }),
    ).not.toBeInTheDocument();
  });
});
