import { fireEvent, render, screen, within } from "@testing-library/svelte";
import { tick } from "svelte";
import { user } from "../utils/user";
import ToolbarSortBy from "./ToolbarSortBy.test.svelte";

type Rule = { key: string; direction: "ascending" | "descending" };

const asc = (key: string): Rule => ({ key, direction: "ascending" });
const desc = (key: string): Rule => ({ key, direction: "descending" });

const header = (name: string) =>
  screen
    .getAllByRole("columnheader")
    .find((cell) => cell.textContent?.includes(name)) as HTMLElement;
const sortButton = (name: string) =>
  header(name).querySelector(".bx--table-sort") as HTMLButtonElement;
const rowIds = () =>
  [...document.querySelectorAll<HTMLElement>("tr[data-row]")].map(
    ({ dataset }) => dataset.row,
  );
const shiftClick = (name: string) =>
  fireEvent.click(sortButton(name), { shiftKey: true, detail: 1 });

describe("DataTable `sortBy`", () => {
  it("adds, turns and removes a column with Shift, in its place", async () => {
    const { component } = render(ToolbarSortBy, { props: { sortBy: [] } });

    await user.click(sortButton("Region"));
    expect(component.sortBy).toEqual([asc("region")]);

    await shiftClick("Cost");
    expect(component.sortBy).toEqual([asc("region"), asc("cost")]);
    expect(rowIds()).toEqual(["d", "b", "a", "c"]);

    await shiftClick("Region");
    expect(component.sortBy).toEqual([desc("region"), asc("cost")]);
    expect(rowIds()).toEqual(["a", "c", "d", "b"]);

    await shiftClick("Region");
    expect(component.sortBy).toEqual([asc("cost")]);
  });

  it("sorts by one column again after a click without Shift", async () => {
    const { component } = render(ToolbarSortBy, {
      props: { sortBy: [asc("region"), asc("cost")] },
    });
    await user.click(sortButton("Cost"));
    expect(component.sortBy).toEqual([desc("cost")]);
  });

  it("adds a column with Shift and Enter where the click has no Shift", async () => {
    const { component } = render(ToolbarSortBy, {
      props: { sortBy: [asc("region")] },
    });
    // What Firefox sends.
    await fireEvent.keyDown(sortButton("Cost"), {
      key: "Enter",
      shiftKey: true,
    });
    await fireEvent.click(sortButton("Cost"), { detail: 0 });
    expect(component.sortBy).toEqual([asc("region"), asc("cost")]);

    await fireEvent.click(sortButton("Owner"), { detail: 0 });
    expect(component.sortBy).toEqual([asc("owner")]);
  });

  it("dispatches every rule, and keeps the sort when canceled", async () => {
    const details: unknown[] = [];
    const { component } = render(ToolbarSortBy, {
      props: {
        sortBy: [desc("region")],
        onSort: (event) => {
          details.push(event.detail);
          event.preventDefault();
        },
      },
    });
    await shiftClick("Cost");
    expect(details).toEqual([
      {
        key: "region",
        direction: "descending",
        sortBy: [desc("region"), asc("cost")],
      },
    ]);
    expect(component.sortBy).toEqual([desc("region")]);
  });

  it("marks one header as sorted, and describes the place of each", () => {
    render(ToolbarSortBy, { props: { sortBy: [asc("region"), desc("cost")] } });
    expect(header("Region")).toHaveAttribute("aria-sort", "ascending");
    expect(header("Cost")).toHaveAttribute("aria-sort", "none");
    expect(sortButton("Cost")).toHaveAccessibleDescription(
      "Sorted descending, 2 of 2",
    );
    expect(sortButton("Owner")).not.toHaveAccessibleDescription();
  });

  it("announces the columns in order", async () => {
    render(ToolbarSortBy, { props: { sortBy: [asc("region")] } });
    await shiftClick("Cost");
    await tick();
    expect(screen.getByRole("status")).toHaveTextContent(
      "Sorted by Region, ascending; then Cost, ascending",
    );
  });

  it("keeps one column with `sortAlways`", async () => {
    const { component } = render(ToolbarSortBy, {
      props: { table: { sortAlways: true }, sortBy: [desc("region")] },
    });
    await shiftClick("Region");
    expect(component.sortBy).toEqual([asc("region")]);

    await shiftClick("Cost");
    await shiftClick("Cost");
    await shiftClick("Cost");
    expect(component.sortBy).toEqual([asc("region")]);
  });

  it("orders the groups by the group column's own rule", async () => {
    const { component } = render(ToolbarSortBy, {
      props: {
        table: { groupBy: "region" },
        sortBy: [asc("cost"), desc("region")],
      },
    });
    expect(rowIds()).toEqual(["a", "c", "d", "b"]);

    component.sortBy = [asc("cost"), asc("region")];
    await tick();
    expect(rowIds()).toEqual(["d", "b", "a", "c"]);
  });

  it("changes only its own column from a header's menu", async () => {
    const { component } = render(ToolbarSortBy, {
      props: { menu: true, sortBy: [asc("region"), asc("cost")] },
    });
    await user.click(screen.getByRole("button", { name: "Cost column" }));
    expect(
      screen.getByRole("menuitemradio", { name: "Smallest first" }),
    ).toBeChecked();
    await user.click(
      screen.getByRole("menuitemradio", { name: "Largest first" }),
    );
    expect(component.sortBy).toEqual([asc("region"), desc("cost")]);
  });
});

describe("ToolbarSortBy", () => {
  const openPanel = async () => {
    await user.click(screen.getByRole("button", { name: "Sort" }));
    return screen.getByRole("dialog", { name: "Sort" });
  };
  const pick = async (button: string, item: string) => {
    await user.click(screen.getByRole("button", { name: button }));
    await user.click(screen.getByRole("menuitem", { name: item }));
    await tick();
  };
  const rowTexts = (panel: HTMLElement) =>
    within(panel)
      .queryAllByRole("listitem")
      .map((item) => item.textContent?.replace(/\s+/g, " ").trim());

  it("adds columns, and turns one", async () => {
    const { component } = render(ToolbarSortBy, { props: { sortBy: [] } });
    const panel = await openPanel();
    expect(panel).toHaveTextContent("Not sorted");

    await pick("Add column", "Cost");
    await pick("Add column", "Owner");
    expect(component.sortBy).toEqual([asc("cost"), asc("owner")]);
    expect(rowTexts(panel)).toEqual([
      "1 Cost Smallest first",
      "2 Owner Oldest first",
    ]);

    await user.click(
      screen.getByRole("button", { name: "Cost, Smallest first" }),
    );
    expect(component.sortBy).toEqual([desc("cost"), asc("owner")]);

    await pick("Add column", "Region");
    expect(
      screen.queryByRole("button", { name: "Add column" }),
    ).not.toBeInTheDocument();
  });

  it("moves and removes a column, and keeps the focus in the panel", async () => {
    const { component } = render(ToolbarSortBy, {
      props: { sortBy: [asc("region"), asc("cost")] },
    });
    await openPanel();

    await pick("Move or remove Cost", "Move up");
    expect(component.sortBy).toEqual([asc("cost"), asc("region")]);
    expect(
      screen.getByRole("button", { name: "Move or remove Cost" }),
    ).toHaveFocus();

    await pick("Move or remove Cost", "Remove");
    expect(component.sortBy).toEqual([asc("region")]);
    expect(
      screen.getByRole("button", { name: "Move or remove Region" }),
    ).toHaveFocus();

    await pick("Move or remove Region", "Remove");
    expect(component.sortBy).toEqual([]);
    expect(screen.getByRole("button", { name: "Add column" })).toHaveFocus();
  });

  it("clears the sort, unless the table sorts always", async () => {
    const sortBy = [asc("region"), asc("cost")];
    const { component, unmount } = render(ToolbarSortBy, { props: { sortBy } });
    await openPanel();
    await user.click(screen.getByRole("button", { name: "Clear" }));
    expect(component.sortBy).toEqual([]);
    unmount();

    render(ToolbarSortBy, { props: { sortBy, table: { sortAlways: true } } });
    await openPanel();
    expect(
      screen.queryByRole("button", { name: "Clear" }),
    ).not.toBeInTheDocument();
  });

  it("sorts a table without `sortBy` by one column", async () => {
    const onSort = vi.fn();
    render(ToolbarSortBy, { props: { onSort } });
    await openPanel();
    await pick("Add column", "Cost");
    expect(onSort.mock.lastCall?.[0].detail).toEqual(asc("cost"));
    expect(
      screen.queryByRole("button", { name: "Add column" }),
    ).not.toBeInTheDocument();
  });

  it("takes the focus, and gives it back on Escape", async () => {
    const onClose = vi.fn();
    render(ToolbarSortBy, { props: { sortBy: [], onClose } });
    await openPanel();
    expect(screen.getByRole("button", { name: "Add column" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sort" })).toHaveFocus();
    expect(onClose).toHaveBeenCalledWith("escape-key");
  });
});
