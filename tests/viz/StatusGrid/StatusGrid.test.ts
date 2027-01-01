import { render, screen, within } from "@testing-library/svelte";
import { user } from "../../utils/user";
import { showTable } from "../table-view";
import StatusGrid from "./StatusGrid.test.svelte";

const cells = () =>
  screen.getAllByRole("listitem").map((cell) => cell.textContent?.trim());
const legend = () =>
  Array.from(document.querySelectorAll(".bx--viz-legend__name")).map((entry) =>
    entry.textContent?.replace(/\s+/g, " ").trim(),
  );
const tooltip = () =>
  document
    .querySelector(".bx--viz-chart-tooltip")
    ?.textContent?.replace(/\s+/g, " ")
    .trim();

describe("StatusGrid", () => {
  it("starts a line for each group, and counts the states", () => {
    render(StatusGrid);
    expect(
      within(screen.getByRole("list", { name: "Turin" }))
        .getAllByRole("listitem")
        .map((cell) => cell.textContent?.trim()),
    ).toEqual(["Press 1, Running", "Press 3, Running"]);
    expect(screen.getAllByRole("list")).toHaveLength(2);
    // One that no machine is in counts too, and one without a color is last.
    expect(legend()).toEqual(["Running 2", "Waiting 0", "Stopped 1", "Slow 1"]);
  });

  it("is one list, in the order of the data, without groups", () => {
    render(StatusGrid, { options: { group: undefined, label: undefined } });
    expect(screen.getAllByRole("list")).toHaveLength(1);
    expect(screen.getByRole("list", { name: "Machines" })).toBeInTheDocument();
    expect(cells()).toEqual([
      "1, Running",
      "2, Stopped",
      "3, Running",
      "4, Slow",
    ]);
  });

  it("names what has no state, and not what has no group", async () => {
    render(StatusGrid, {
      data: [
        { id: 1, name: "Press 1" },
        { id: 2, name: "Press 2", site: "Porto", state: "Slow" },
      ],
      options: { selectable: true, noValueText: "Not known" },
    });
    expect(legend()).toEqual([
      "Running 0",
      "Waiting 0",
      "Stopped 0",
      "Slow 1",
      "Not known 1",
    ]);
    expect(screen.getByRole("list", { name: "Machines" })).toBeInTheDocument();
    await user.tab();
    expect(
      screen.getByRole("button", { name: "Press 1, Not known" }),
    ).toHaveFocus();
    await user.keyboard("{ArrowRight}{ArrowLeft}");
    expect(tooltip()).toBe("Press 1 Not known");
  });

  it("moves with the keys in the order that is drawn, and selects", async () => {
    const onselect = vi.fn();
    const onhover = vi.fn();
    render(StatusGrid, {
      onselect,
      onhover,
      selected: 3,
      options: { selectable: true },
    });
    await user.tab();
    expect(
      screen.getByRole("button", { name: "Press 3, Running" }),
    ).toHaveFocus();

    await user.keyboard("{ArrowRight}");
    const next = screen.getByRole("button", { name: "Press 2, Stopped" });
    expect(next).toHaveFocus();
    expect(tooltip()).toBe("Press 2 Stopped Porto");
    expect(onhover).toHaveBeenLastCalledWith({
      id: "2",
      label: "Press 2",
      state: "Stopped",
      group: "Porto",
      datum: { id: 2, name: "Press 2", site: "Porto", state: "Stopped" },
      index: 1,
    });
    await user.keyboard("{Escape}");
    expect(tooltip()).toBeUndefined();
    expect(onhover).toHaveBeenLastCalledWith(null);

    await user.keyboard("{Enter}");
    expect(next).toHaveAttribute("aria-pressed", "true");
    expect(onselect).toHaveBeenCalledWith(
      expect.objectContaining({ id: "2", originalEvent: expect.any(Event) }),
    );
    expect(screen.getByRole("status")).toHaveTextContent("2");
    await user.keyboard("{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent(/^$/);
  });

  it("goes without a cell that is gone", async () => {
    const { rerender } = render(StatusGrid, { options: { selectable: true } });
    await user.tab();
    await user.keyboard("{ArrowRight}");
    await rerender({
      data: [{ id: 2, name: "Press 2", site: "Porto", state: "Running" }],
      options: { selectable: true },
    });
    expect(tooltip()).toBeUndefined();
    expect(
      screen.getByRole("button", { name: "Press 2, Running" }),
    ).toHaveAttribute("tabindex", "0");
    expect(legend()).toEqual(["Running 1", "Waiting 0", "Stopped 0"]);
  });

  it("lists the cells as a table, and says which have no state", async () => {
    render(StatusGrid, {
      data: [
        { id: 1, name: "Press 1", site: "Turin", state: "Running" },
        { id: 2, name: "Press 2", site: "Porto" },
      ],
      options: { toolbar: true, noValueText: "Silent" },
    });

    expect(await showTable()).toEqual([
      ["ID", "Name", "Group", "State"],
      ["1", "Press 1", "Turin", "Running"],
      ["2", "Press 2", "Porto", "Silent"],
    ]);
  });
});
