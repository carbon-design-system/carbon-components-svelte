import { render, screen, waitFor, within } from "@testing-library/svelte";
import { user } from "../utils/user";
import DataTableReorder from "./DataTableReorder.test.svelte";

const order = () =>
  [...document.querySelectorAll<HTMLElement>("tr[data-row]")]
    .map((tr) => tr.dataset.row)
    .join("");
const handle = (name: string) =>
  screen.getByRole("button", { name: `Move ${name}` });
const said = (text: string) =>
  waitFor(() =>
    expect(
      screen.getAllByRole("status").map((el) => el.textContent),
    ).toContainEqual(expect.stringContaining(text)),
  );

async function choose(name: string, item: string) {
  await user.click(handle(name));
  await user.click(await screen.findByRole("menuitem", { name: item }));
}

// The first import compiles it, which can take longer than `waitFor` waits.
beforeAll(async () => {
  await import("carbon-components-svelte/DataTable/DataTableEdit.svelte");
  await import("carbon-components-svelte/DataTable/DataTableEditField.svelte");
  await import("carbon-components-svelte/DataTable/DataTableReorder.svelte");
  await import("carbon-components-svelte/DataTable/DataTableReorderDialog.svelte");
});

describe("DataTable reorderable", () => {
  async function mount(props: object = {}) {
    const onEvent = vi.fn();
    const { component, rerender } = render(DataTableReorder, {
      props: { onEvent, ...props },
    });
    // The menu's part loads after the table shows.
    await waitFor(async () => {
      const button = screen.getAllByRole("button", { name: /^Move / })[0];
      await user.click(button);
      expect(screen.getByRole("menu")).toBeInTheDocument();
    });
    await user.keyboard("{Escape}");
    return { component, onEvent, rerender };
  }

  it("moves a row from its menu, and keeps the focus on the handle", async () => {
    const { onEvent } = await mount();
    await choose("Check the lag", "Move up");
    await waitFor(() => expect(order()).toBe("acbde"));
    expect(onEvent.mock.calls).toEqual([
      [
        "move",
        {
          ids: ["c"],
          index: 1,
          rows: expect.arrayContaining([expect.objectContaining({ id: "c" })]),
        },
      ],
    ]);
    await said("Check the lag moved to position 2 of 5");
    await waitFor(() => expect(handle("Check the lag")).toHaveFocus());

    await choose("Check the lag", "Move to the bottom");
    await waitFor(() => expect(order()).toBe("abdec"));
    await user.click(handle("Check the lag"));
    for (const name of ["Move down", "Move to the bottom"]) {
      expect(screen.getByRole("menuitem", { name })).toHaveAttribute(
        "aria-disabled",
        "true",
      );
    }
  });

  it("says a move once the page has made it", async () => {
    const { component, onEvent } = await mount({ slow: true });
    await choose("Check the lag", "Move to the top");
    await waitFor(() => expect(onEvent).toHaveBeenCalledTimes(1));
    expect(order()).toBe("abcde");
    expect(screen.queryByText(/moved to position/)).not.toBeInTheDocument();
    component.save();
    await said("Check the lag moved to position 1 of 5");
    expect(order()).toBe("cabde");
  });

  it("can't move the row that is open for editing", async () => {
    render(DataTableReorder, {
      props: {
        headers: [{ key: "step", value: "Step", editable: "text" }],
        editingRowId: "a",
      },
    });
    const off = handle("Open a bridge");
    await waitFor(() => expect(off).toHaveAttribute("aria-disabled", "true"));
    await user.click(off);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(handle("Stop the jobs")).not.toHaveAttribute("aria-disabled");
  });

  it("moves no row while the rows load", async () => {
    const { rerender } = await mount();
    await rerender({ loading: true });
    const off = handle("Stop the jobs");
    await waitFor(() => expect(off).toHaveAttribute("aria-disabled", "true"));
    await user.click(off);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("moves the selection together", async () => {
    const { onEvent } = await mount({
      batchSelection: true,
      selectedRowIds: ["d", "a"],
    });
    await choose("Drain traffic", "Move to the bottom");
    await waitFor(() => expect(order()).toBe("bcead"));
    expect(onEvent).toHaveBeenCalledWith(
      "move",
      expect.objectContaining({ ids: ["a", "d"], index: 3 }),
    );
    await said("2 rows moved to position 4 of 5");
    // A row outside the selection moves alone.
    await choose("Take a backup", "Move to the top");
    await waitFor(() => expect(order()).toBe("ebcad"));
  });

  it("keeps a row in its group, and the groups in their order", async () => {
    await mount({ groupBy: "phase" });
    expect(order()).toBe("acebd");
    await choose("Open a bridge", "Move to the bottom");
    await waitFor(() => expect(order()).toBe("ceabd"));
    await said("Open a bridge moved to position 3 of 3");
  });

  it("has one column for the handles and the groups' arrows", async () => {
    await mount({ groupBy: "phase" });
    const widths = screen
      .getAllByRole<HTMLTableRowElement>("row")
      .map((row) =>
        [...row.cells].reduce((sum, cell) => sum + cell.colSpan, 0),
      );
    expect(new Set(widths)).toEqual(new Set([3]));
  });

  it("moves past the rows that a search leaves out", async () => {
    await mount();
    await user.type(screen.getByRole("searchbox"), "Ana");
    await waitFor(() => expect(order()).toBe("ace"));
    await choose("Take a backup", "Move up");
    await waitFor(() => expect(order()).toBe("aec"));
    await user.clear(screen.getByRole("searchbox"));
    await waitFor(() => expect(order()).toBe("abecd"));
  });

  it("offers to clear the sort instead, while there is one", async () => {
    const { onEvent } = await mount({
      sortKey: "step",
      sortDirection: "ascending",
    });
    expect(order()).toBe("cdabe");
    await user.click(handle("Check the lag"));
    const items = screen.getAllByRole("menuitem");
    expect(items).toHaveLength(1);
    await user.click(items[0]);
    expect(items[0]).toHaveTextContent("Clear the sort to move rows");
    await waitFor(() => expect(order()).toBe("abcde"));
    expect(onEvent.mock.calls).toEqual([
      ["sort", { key: null, direction: "none" }],
    ]);
  });

  it("moves a row to a position on another page", async () => {
    await mount({ pageSize: 2, page: 1 });
    await choose("Open a bridge", "Move to position");
    const dialog = await screen.findByRole("dialog");
    const input = within(dialog).getByRole("spinbutton");
    const submit = within(dialog).getByRole("button", { name: "Move" });
    expect(dialog).toHaveTextContent("1 to 5. Now 1.");
    await user.clear(input);
    await user.type(input, "9");
    expect(submit).toBeDisabled();
    await user.clear(input);
    await user.type(input, "4");
    await user.click(submit);
    await waitFor(() => expect(order()).toBe("bc"));
    await said("Open a bridge moved to position 4 of 5");
    // Its row is on the next page, so the one in its place takes the focus.
    await waitFor(() => expect(handle("Stop the jobs")).toHaveFocus());
  });

  it("names a row by its row header", async () => {
    await mount({ rowHeader: "owner", rows: [{ id: "a", owner: "Ana" }] });
    expect(handle("Ana")).toBeInTheDocument();
  });

  it("doesn't click the row", async () => {
    const { onEvent } = await mount();
    await user.click(handle("Check the lag"));
    expect(onEvent).not.toHaveBeenCalled();
  });
});
