import { render, screen } from "@testing-library/svelte";
import { user } from "../utils/user";
import TableColumnMenu from "./TableColumnMenu.test.svelte";

const menuButton = (column: string) =>
  screen.getByRole("button", { name: `${column} column` });
const open = (column: string) => user.click(menuButton(column));
const pick = (name: string, role = "menuitem") =>
  user.click(screen.getByRole(role, { name }));
const items = () =>
  [...screen.getByRole("menu").querySelectorAll("[role^=menuitem]")].map(
    (item) => item.textContent?.trim(),
  );
const firstCells = () =>
  [...document.querySelectorAll("tbody tr td:first-child")].map((cell) =>
    cell.textContent?.trim(),
  );

const names = () =>
  screen
    .getAllByRole("columnheader")
    .map((cell) =>
      cell.querySelector(".bx--table-header-label")?.textContent?.trim(),
    );

describe("TableColumnMenu", () => {
  it("sorts through the table, and checks the current direction", async () => {
    const onsort = vi.fn();
    render(TableColumnMenu, { props: { onsort } });

    await open("Q3 plan");
    await pick("Largest first", "menuitemradio");
    expect(onsort).toHaveBeenLastCalledWith({
      key: "plan",
      direction: "descending",
    });
    expect(firstCells()).toEqual(["Support", "Sales"]);
    expect(menuButton("Q3 plan")).toHaveFocus();

    await open("Q3 plan");
    expect(
      screen.getByRole("menuitemradio", { name: "Largest first" }),
    ).toBeChecked();
    await pick("Largest first", "menuitemradio");
    expect(onsort).toHaveBeenCalledTimes(1);

    await open("Q3 plan");
    await pick("Not sorted", "menuitemradio");
    expect(onsort).toHaveBeenLastCalledWith({ key: null, direction: "none" });
    expect(firstCells()).toEqual(["Sales", "Support"]);
  });

  it("leaves the sort to a page that cancels the event", async () => {
    render(TableColumnMenu, { props: { cancelSort: true } });

    await open("Q3 plan");
    await pick("Largest first", "menuitemradio");
    expect(firstCells()).toEqual(["Sales", "Support"]);

    await open("Q3 plan");
    expect(
      screen.getByRole("menuitemradio", { name: "Not sorted" }),
    ).toBeChecked();
  });

  it.each([
    [
      "Region",
      ["A to Z", "Z to A", "Not sorted", "Group by region", "Hide column"],
    ],
    ["Closed", ["Oldest first", "Newest first", "Not sorted", "Hide column"]],
    [
      "Q3 plan",
      ["Smallest first", "Largest first", "Not sorted", "Hide column"],
    ],
    // The first column names the row, so it can't be hidden.
    ["Cost center", ["A to Z", "Z to A", "Not sorted"]],
  ])("offers what the %s column can do", async (column, expected) => {
    render(TableColumnMenu);

    await open(column);
    expect(items()).toEqual(expected);
  });

  it("can't clear the sort with sortAlways", async () => {
    render(TableColumnMenu, { props: { sortAlways: true } });

    await open("Cost center");
    expect(items()).toEqual(["A to Z", "Z to A"]);
  });

  it("has no button without anything to offer", () => {
    render(TableColumnMenu, { props: { sortable: false, hideable: false } });

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("groups by the column, and stops", async () => {
    render(TableColumnMenu);

    await open("Region");
    await pick("Group by region");
    expect(screen.getByRole("button", { name: "EMEA 1" })).toBeVisible();

    await open("Region");
    await pick("Stop grouping");
    expect(
      screen.queryByRole("button", { name: "EMEA 1" }),
    ).not.toBeInTheDocument();
  });

  it.each([
    [true, "Closed", /^Q3 plan/],
    [true, "Q3 plan", /^Closed/],
    [false, "Closed", "Q3 plan column"],
  ])(
    "hides a column (sortable: %p), and moves focus from %s",
    async (sortable, column, next) => {
      const onchange = vi.fn();
      render(TableColumnMenu, { props: { sortable, onchange } });

      await open(column);
      await pick("Hide column");
      expect(
        screen.queryByRole("button", { name: `${column} column` }),
      ).not.toBeInTheDocument();
      expect(onchange).toHaveBeenCalledExactlyOnceWith([
        column === "Closed" ? "closed" : "plan",
      ]);
      expect(document.activeElement).toHaveAccessibleName(next);
      expect(document.activeElement?.closest("th")).toBeInTheDocument();
    },
  );

  it("moves focus between columns whose keys have a space", async () => {
    render(TableColumnMenu, {
      props: {
        headers: [
          { key: "name", value: "Cost center" },
          { key: "q3 plan", value: "Q3 plan" },
          { key: "q4 plan", value: "Q4 plan" },
        ],
      },
    });

    await open("Q3 plan");
    await pick("Hide column");
    expect(document.activeElement).toHaveAccessibleName(/^Q4 plan/);
  });

  it("moves a column past its neighbor, and focus goes with it", async () => {
    const onchange = vi.fn();
    render(TableColumnMenu, { props: { movable: true, onchange } });

    await open("Region");
    expect(items().slice(4)).toEqual([
      "Pin to start",
      "Pin to end",
      "Move before Cost center",
      "Move after Closed",
      "Hide column",
    ]);
    await pick("Move after Closed");
    expect(names()).toEqual(["Cost center", "Closed", "Region", "Q3 plan"]);
    expect(menuButton("Region")).toHaveFocus();
    expect(onchange).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("Region, position 3 of 4")).toBeVisible();

    await open("Q3 plan");
    expect(items()).not.toContain("Move after Region");
    expect(items()).toContain("Move before Region");
  });

  it("keeps the first shown column when the one before it is hidden", async () => {
    render(TableColumnMenu, {
      props: {
        headers: [
          { key: "region", value: "Region", columnHidden: true },
          { key: "name", value: "Cost center" },
          { key: "plan", value: "Q3 plan" },
        ],
      },
    });

    await open("Q3 plan");
    expect(items()).toContain("Hide column");
    await user.keyboard("{Escape}");
    await open("Cost center");
    expect(items()).not.toContain("Hide column");
  });

  it("pins a column, and unpins it to its old place", async () => {
    render(TableColumnMenu, { props: { movable: true } });

    await open("Closed");
    await pick("Pin to start");
    expect(names()).toEqual(["Closed", "Cost center", "Region", "Q3 plan"]);
    expect(menuButton("Closed")).toHaveFocus();
    expect(
      await screen.findByText(
        "Closed pinned to start. Closed, position 1 of 4",
      ),
    ).toBeVisible();

    // Its only neighbors are on the other side of the pin.
    await open("Closed");
    expect(items().slice(3)).toEqual(["Unpin", "Hide column"]);
    await pick("Unpin");
    expect(names()).toEqual(["Cost center", "Region", "Closed", "Q3 plan"]);
    expect(menuButton("Closed")).toHaveFocus();
  });

  it("offers to fit a column that can be resized", async () => {
    render(TableColumnMenu, {
      props: {
        resizable: true,
        headers: [
          { key: "name", value: "Cost center", columnResizable: false },
          { key: "region", value: "Region" },
        ],
      },
    });

    await screen.findByRole("separator", { name: /Region/ });
    await open("Region");
    expect(items()).toContain("Fit to content");
    await user.keyboard("{Escape}");
    await open("Cost center");
    expect(items()).not.toContain("Fit to content");
  });

  it("doesn't count a click on the menu as a click on the header", async () => {
    const onheader = vi.fn();
    render(TableColumnMenu, { props: { sortable: false, onheader } });

    await open("Closed");
    expect(onheader).not.toHaveBeenCalled();
    await user.click(screen.getByText("Closed"));
    expect(onheader).toHaveBeenCalledExactlyOnceWith("closed");
  });
});
