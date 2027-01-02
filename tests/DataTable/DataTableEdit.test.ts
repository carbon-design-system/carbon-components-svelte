import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/svelte";
import { flushMacrotask } from "../utils/flush-macrotask";
import { user } from "../utils/user";
import DataTableEdit from "./DataTableEdit.test.svelte";

const row = (name: string) => screen.getByRole("row", { name: RegExp(name) });
const button = (name: string) => screen.getByRole("button", { name });
const message = () => document.querySelector(".bx--table-row-message");
const field = (name: string) => screen.getByRole("textbox", { name });

// The first import compiles it, which can take longer than `waitFor` waits.
beforeAll(async () => {
  await import("carbon-components-svelte/DataTable/DataTableEdit.svelte");
  await import("carbon-components-svelte/DataTable/DataTableEditField.svelte");
});

describe("DataTable editable columns", () => {
  const mount = (props: object = {}) =>
    render(DataTableEdit, { props }).component;

  async function open(name: string) {
    await user.click(button(`Edit ${name}`));
    await waitFor(() => expect(field(`${name}, Forecast`)).toHaveFocus());
  }

  it("keeps a change apart from the rows, and restores the row", async () => {
    const component = mount();
    await open("Compute");
    await user.keyboard("108");
    await user.tab();
    expect(field("Compute, Reason")).toHaveFocus();
    await user.tab();
    expect(button("Keep changes to Compute")).toHaveFocus();
    await user.keyboard("{Enter}");

    await waitFor(() => expect(button("Edit Compute")).toHaveFocus());
    expect(component.read()).toMatchObject({
      changes: { a: { forecast: 108 } },
      editingRowId: null,
      rows: [{ forecast: 104 }, {}, {}],
    });
    expect(row("Compute")).toHaveTextContent("108 Changed, was 104");

    await user.click(button("Undo changes to Compute"));
    expect(component.read().changes).toEqual({});
    expect(row("Compute")).toHaveTextContent("104");
    await waitFor(() => expect(button("Edit Compute")).toHaveFocus());
  });

  it("isn't a change once the saved value is back", async () => {
    const component = mount();
    await open("Compute");
    await user.keyboard("1");
    expect(component.read().changes).toEqual({ a: { forecast: 1 } });
    await user.keyboard("04{Enter}");
    expect(component.read().changes).toEqual({});
  });

  it("drops only this edit with Escape", async () => {
    const component = mount({ changes: { a: { forecast: 106 } } });
    await open("Compute");
    await user.keyboard("109{Tab}Prices{Escape}");
    expect(component.read().changes).toEqual({ a: { forecast: 106 } });
    await waitFor(() => expect(button("Edit Compute")).toHaveFocus());
  });

  it("drops what came after a save", async () => {
    const component = mount({ changes: { a: { forecast: 106 } } });
    await open("Compute");
    component.save();
    await user.keyboard("109{Escape}");
    expect(component.read().changes).toEqual({});
    expect(row("Compute")).toHaveTextContent("106");
  });

  it("follows changes that the page edits in place", async () => {
    const component = mount({ changes: { a: { forecast: 108 } } });
    expect(row("Compute")).toHaveTextContent("108");
    component.drop("a");
    await waitFor(() => expect(row("Compute")).not.toHaveTextContent("108"));
    expect(row("Compute")).toHaveTextContent("104");
  });

  it("doesn't bring back a change that the page dropped in place", async () => {
    const component = mount({ changes: { a: { forecast: 108 } } });
    await open("Compute");
    component.drop("a");
    await flushMacrotask();
    await user.keyboard("{Escape}");
    expect(component.read().changes).toEqual({});
  });

  it("keeps the digits that a number field doesn't show", async () => {
    const component = mount({
      rows: [{ id: "a", name: "Compute", plan: 2000, forecast: 1234.5678 }],
    });
    await open("Compute");
    expect(field("Compute, Forecast")).toHaveValue("1,234.568");
    await user.keyboard("{Enter}");
    await waitFor(() => expect(button("Edit Compute")).toHaveFocus());
    expect(component.read().changes).toEqual({});
  });

  it("drops only this edit after another row was saved", async () => {
    const { component, rerender } = render(DataTableEdit, {
      props: { changes: { b: { forecast: 52 } } },
    });
    await open("Compute");
    await user.keyboard("109");
    await rerender({ changes: { a: { forecast: 109 } } });
    await user.keyboard("{Escape}");
    expect(component.read().changes).toEqual({});
  });

  it("opens and restores no row while the rows load", async () => {
    const changes = { a: { forecast: 108 } };
    const { component, rerender } = render(DataTableEdit, {
      props: { changes },
    });
    await open("Storage");
    await rerender({ loading: true });
    await waitFor(() =>
      expect(button("Edit Compute")).toHaveAttribute("aria-disabled", "true"),
    );
    await user.keyboard("52{Enter}");
    await waitFor(() => expect(button("Edit Storage")).toHaveFocus());

    await user.click(button("Undo changes to Compute"));
    await user.click(button("Edit Compute"));
    await user.click(screen.getByText("108"));
    expect(component.read()).toMatchObject({
      changes: { ...changes, b: { forecast: 52 } },
      editingRowId: null,
    });

    await rerender({ loading: false });
    await open("Compute");
  });

  it("keeps a native dialog around the table open with Escape", async () => {
    mount();
    await open("Compute");
    expect(
      await fireEvent.keyDown(field("Compute, Forecast"), { key: "Escape" }),
    ).toBe(false);
  });

  it("stays open for a number that can't be read", async () => {
    const component = mount({ validateRow: () => ({}) });
    await open("Compute");
    await user.keyboard("1,5{Enter}");
    await flushMacrotask();
    expect(component.read().editingRowId).toBe("a");
    expect(field("Compute, Forecast")).toHaveFocus();
    expect(field("Compute, Forecast")).toBeInvalid();
    expect(field("Compute, Forecast")).toHaveValue("1,5");

    await user.clear(field("Compute, Forecast"));
    await user.keyboard("1,500{Enter}");
    await waitFor(() => expect(button("Edit Compute")).toHaveFocus());
    expect(component.read().changes).toEqual({ a: { forecast: 1500 } });
  });

  it("keeps the text of a number that can't be read when the reader leaves", async () => {
    const component = mount();
    await open("Compute");
    await user.keyboard("1,5");
    await user.click(button("Elsewhere"));
    await flushMacrotask();
    expect(button("Elsewhere")).toHaveFocus();
    expect(component.read().editingRowId).toBe("a");
    expect(field("Compute, Forecast")).toHaveValue("1,5");

    // Without a pointer on the button, whose tooltip would take the Escape.
    await fireEvent.click(button("Edit Storage"));
    await waitFor(() => expect(field("Compute, Forecast")).toHaveFocus());
    expect(component.read().editingRowId).toBe("a");

    await user.keyboard("{Escape}");
    expect(component.read().changes).toEqual({});
  });

  it("stays open while the reader is in a calendar outside the table", async () => {
    const component = mount({ hasDate: true });
    await open("Compute");
    field("Compute, Due").focus();
    await user.keyboard("{ArrowDown}");
    const calendar = document.querySelector(".bx--date-picker__calendar");
    await waitFor(() =>
      expect(calendar).toContainElement(
        document.activeElement as HTMLElement | null,
      ),
    );
    expect(component.read().editingRowId).toBe("a");
  });

  it("closes a row that is locked while it's open, with its changes", async () => {
    const { component, rerender } = render(DataTableEdit);
    await open("Compute");
    await user.keyboard("109");
    await rerender({ nonEditableRowIds: ["a"] });
    expect(component.read()).toMatchObject({
      changes: { a: { forecast: 109 } },
      editingRowId: null,
    });
    expect(screen.queryByRole("textbox")).toBeNull();

    await rerender({ editingRowId: "a" });
    expect(component.read().editingRowId).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("takes the focus to a problem, until it is gone", async () => {
    mount();
    await open("Compute");
    await user.keyboard("150{Enter}");
    const reason = field("Compute, Reason");
    await waitFor(() => expect(reason).toHaveFocus());
    expect(reason).toBeInvalid();
    expect(reason).toHaveAccessibleDescription("Say why");

    await user.keyboard("Prices");
    expect(reason).toBeValid();
    expect(message()).toBeNull();
    await user.keyboard("{Enter}");
    await waitFor(() => expect(button("Edit Compute")).toHaveFocus());
  });

  it("keeps a draft with a problem when the reader leaves", async () => {
    const component = mount();
    await open("Compute");
    await user.keyboard("{Backspace}");
    expect(message()).toBeNull();
    await user.click(button("Elsewhere"));

    expect(button("Elsewhere")).toHaveFocus();
    expect(component.read()).toMatchObject({
      changes: { a: { forecast: null } },
      editingRowId: null,
    });
    expect(message()).toHaveTextContent("Enter a forecast");
    expect(row("Compute").nextElementSibling).toBe(message());

    await user.click(button("Edit Compute"));
    await waitFor(() => expect(field("Compute, Forecast")).toHaveFocus());
    expect(field("Compute, Forecast")).toHaveAccessibleDescription(
      "Enter a forecast",
    );
  });

  it("says a warning without stopping the reader", async () => {
    const component = mount({ theirs: 112 });
    await open("Compute");
    await user.keyboard("108{Enter}");
    await waitFor(() => expect(button("Edit Compute")).toHaveFocus());
    expect(component.read().editingRowId).toBeNull();
    expect(message()).toHaveTextContent("Kofi changed this to 112");

    await open("Compute");
    expect(field("Compute, Forecast")).toBeValid();
    expect(field("Compute, Forecast")).toHaveAccessibleDescription(
      "Kofi changed this to 112",
    );
    await user.keyboard("150{Enter}");
    await waitFor(() => expect(field("Compute, Reason")).toHaveFocus());
    expect(message()).toHaveTextContent("Say why Kofi changed this to 112");

    await user.keyboard("{Escape}");
    await user.click(button("Undo changes to Compute"));
    expect(message()).toBeNull();
  });

  it("opens the cell that is pressed, but not in a locked row", async () => {
    const onClick = vi.fn();
    const component = mount({ onClick });
    await waitFor(async () => {
      await user.click(within(row("Storage")).getAllByRole("cell")[3]);
      expect(field("Storage, Reason")).toHaveFocus();
    });
    onClick.mockClear();
    await user.click(field("Storage, Forecast"));
    await user.click(button("Cancel changes to Storage"));
    expect(onClick).not.toHaveBeenCalled();

    await user.click(within(row("Network")).getAllByRole("cell")[3]);
    expect(component.read().editingRowId).toBeNull();
    expect(within(row("Network")).queryByRole("button")).toBeNull();
  });

  it("sorts by the saved values", async () => {
    mount({ changes: { a: { forecast: 1 } } });
    await user.click(screen.getByRole("button", { name: /^Forecast/ }));
    expect(
      [...document.querySelectorAll<HTMLElement>("tr[data-row]")].map(
        (tr) => tr.dataset.row,
      ),
    ).toEqual(["c", "b", "a"]);
  });

  it("opens the row that the page asks for", async () => {
    const { rerender } = render(DataTableEdit, {
      props: { rowHeader: "name" },
    });
    await open("Storage");
    await user.keyboard("{Escape}");
    await rerender({ editingRowId: "a" });
    await waitFor(() => expect(field("Compute, Forecast")).toHaveFocus());
    expect(screen.getByRole("rowheader", { name: "Compute" })).toBeVisible();
  });

  it("has no fields in a virtualized table", () => {
    mount({ virtualize: true });
    expect(screen.queryByRole("button", { name: "Edit Compute" })).toBeNull();
    expect(screen.getAllByRole("columnheader")).toHaveLength(4);
  });
});
