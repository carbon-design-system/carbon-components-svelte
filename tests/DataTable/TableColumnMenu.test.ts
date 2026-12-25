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

  it("doesn't count a click on the menu as a click on the header", async () => {
    const onheader = vi.fn();
    render(TableColumnMenu, { props: { sortable: false, onheader } });

    await open("Closed");
    expect(onheader).not.toHaveBeenCalled();
    await user.click(screen.getByText("Closed"));
    expect(onheader).toHaveBeenCalledExactlyOnceWith("closed");
  });
});
