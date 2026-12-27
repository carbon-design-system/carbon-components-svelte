import { render, screen, within } from "@testing-library/svelte";
import { user } from "../../utils/user";
import BreakdownTree from "./BreakdownTree.test.svelte";

const lists = () =>
  screen.getAllByRole("list").map((list) => list.getAttribute("aria-label"));
const group = (list: string, name: RegExp) =>
  within(screen.getByRole("list", { name: list })).getByRole("button", {
    name,
  });

describe("BreakdownTree", () => {
  it("opens a column for the picked group, and closes it again", async () => {
    const onchange = vi.fn();
    render(BreakdownTree, { onchange });
    expect(lists()).toEqual(["November: Service"]);

    await user.click(group("November: Service", /^Log storage ?990$/));

    expect(lists()).toEqual(["November: Service", "Log storage: Region"]);
    expect(group("November: Service", /^Log storage/)).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(onchange).toHaveBeenLastCalledWith({
      path: [{ key: "service", value: "Log storage" }],
      next: undefined,
    });

    await user.click(group("November: Service", /^Log storage/));

    expect(lists()).toEqual(["November: Service"]);
    expect(onchange).toHaveBeenLastCalledWith({ path: [], next: "service" });
  });

  it("changes a split from the column's menu and keeps it for the next group", async () => {
    render(BreakdownTree, { path: [{ key: "service", value: "Servers" }] });

    await user.click(
      screen.getByRole("combobox", { name: "Split by: Servers" }),
    );
    await user.click(screen.getByRole("option", { name: "Team" }));
    expect(lists()).toEqual(["November: Service", "Servers: Team"]);
    expect(
      screen.getByRole("combobox", { name: "Split by: Servers" }),
    ).toHaveFocus();

    await user.click(group("Servers: Team", /^Cards/));
    // The cards team has servers in one region only.
    expect(lists()).toHaveLength(2);

    await user.click(group("November: Service", /^Log storage/));
    // Log storage has one team, so its column falls back to the region.
    expect(lists()).toEqual(["November: Service", "Log storage: Region"]);
  });

  it("walks the columns with the arrow keys", async () => {
    render(BreakdownTree);

    group("November: Service", /^Log storage/).focus();
    await user.keyboard("{ArrowDown}");
    expect(group("November: Service", /^Servers/)).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    expect(group("Servers: Region", /^Frankfurt/)).toHaveFocus();

    await user.keyboard("{ArrowLeft}");
    expect(group("November: Service", /^Servers/)).toHaveFocus();
    // Going back by key leaves the column open.
    expect(lists()).toHaveLength(2);
  });

  it("shows the folded groups in place of their row", async () => {
    render(BreakdownTree, { limit: 1 });
    const others = screen.getByRole("button", { name: /^3 others ?110$/ });

    await user.click(others);

    expect(others).not.toBeInTheDocument();
    expect(group("November: Service", /^Servers ?80$/)).toHaveFocus();
  });

  it("keeps the focus in the column when a small group folds again", async () => {
    render(BreakdownTree, {
      limit: 1,
      path: [{ key: "service", value: "Servers" }],
    });

    await user.click(group("November: Service", /^Servers/));

    expect(lists()).toEqual(["November: Service"]);
    expect(screen.getByRole("list")).toContainElement(
      document.activeElement as HTMLElement,
    );
  });

  it.each([
    ["loading", { loading: true }, "November"],
    ["error", { error: true }, "Could not load this chart"],
    ["empty", { rows: [] }, "No data"],
  ])("has no columns to walk: %s", (_, props, text) => {
    render(BreakdownTree, props);

    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: "November" })).toHaveTextContent(
      text,
    );
  });
});
