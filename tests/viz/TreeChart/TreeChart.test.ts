import { fireEvent, render, screen, waitFor } from "@testing-library/svelte";
import { user } from "../../utils/user";
import TreeChart from "./TreeChart.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Parts" });
const said = () => slider().getAttribute("aria-valuetext");
const nodes = () =>
  Array.from(document.querySelectorAll<SVGGElement>(".bx--viz-tree__node"));
const names = () => nodes().map((node) => node.textContent?.trim());
const nodeOf = (name: string) =>
  nodes()[names().findIndex((text) => text?.startsWith(name))];
const dotOf = (name: string) =>
  nodeOf(name).querySelector(".bx--viz-tree__dot") as Element;
const cells = () =>
  Array.from(screen.getByRole("table").querySelectorAll("tr")).map((row) =>
    Array.from(row.children).map((cell) => cell.textContent?.trim()),
  );

describe("TreeChart", () => {
  it("folds what is below a name on a click, and shows how many", async () => {
    const ontoggle = vi.fn();
    render(TreeChart, { ontoggle });
    expect(names()).toEqual(["Pump", "Drive", "Motor", "Coupling", "Wheel"]);

    await user.click(nodeOf("Drive"));
    expect(names()).toEqual(["Pump", "Drive2", "Wheel"]);
    expect(ontoggle).toHaveBeenLastCalledWith({ id: "d", collapsed: true });
    expect(screen.getByTestId("collapsed")).toHaveTextContent("d");

    await user.click(nodeOf("Drive"));
    expect(names()).toHaveLength(5);
    expect(ontoggle).toHaveBeenLastCalledWith({ id: "d", collapsed: false });

    await user.click(nodeOf("Wheel"));
    expect(ontoggle).toHaveBeenCalledTimes(2);
  });

  it("selects a name on a click when `selectable`, and folds at its dot", async () => {
    const onselect = vi.fn();
    render(TreeChart, { options: { selectable: true }, onselect });

    await user.click(nodeOf("Drive"));
    expect(names()).toHaveLength(5);
    expect(screen.getByTestId("selected")).toHaveTextContent("d");
    expect(onselect).toHaveBeenCalledWith({
      id: "d",
      label: "Drive",
      parent: "p",
      depth: 1,
      count: 2,
      datum: expect.objectContaining({ id: "d" }),
      index: 1,
      originalEvent: expect.any(Event),
    });

    await user.click(dotOf("Drive"));
    expect(names()).toHaveLength(3);
    expect(onselect).toHaveBeenCalledTimes(1);
  });

  it("walks the tree with the arrow keys as in a tree view", async () => {
    render(TreeChart);
    expect(said()).toBe("5 names in 3 levels.");
    slider().focus();

    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(said()).toBe("Drive, level 2, expanded");
    await user.keyboard("{ArrowRight}");
    expect(said()).toBe("Motor, level 3");
    await user.keyboard("{ArrowRight}");
    expect(said()).toBe("Motor, level 3");
    await user.keyboard("{ArrowLeft}");
    expect(said()).toBe("Drive, level 2, expanded");
    await user.keyboard("{ArrowLeft}");
    expect(said()).toBe("Drive, level 2, collapsed");
    await user.keyboard("{ArrowDown}");
    expect(said()).toBe("Wheel, level 2");
    await user.keyboard("{ArrowUp}{ArrowRight}");
    expect(said()).toBe("Drive, level 2, expanded");
    await user.keyboard("{Enter}");
    expect(said()).toBe("Drive, level 2, collapsed");
    await user.keyboard("{Escape}");
    expect(said()).toBe("5 names in 3 levels.");
  });

  it("tells which name is under the pointer", async () => {
    const onhover = vi.fn();
    render(TreeChart, { onhover });

    await fireEvent.mouseEnter(nodeOf("Wheel"));
    expect(onhover).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: "w", index: 4 }),
    );
    await fireEvent.mouseLeave(nodeOf("Wheel"));
    expect(onhover).toHaveBeenLastCalledWith(null);
  });

  it("says a long name whole in the tooltip, and no other", async () => {
    const name = "The part that has a name far longer than its column can be";
    render(TreeChart, {
      options: {
        data: [
          { id: "p", up: null, name },
          { id: "q", up: "p", name: "Q" },
        ],
      },
    });
    const tip = () => document.querySelector(".bx--viz-chart-tooltip");
    expect(names()[0]).toMatch(/^The part.*…$/);

    slider().focus();
    await user.keyboard("{ArrowDown}");
    await waitFor(() => expect(tip()).toHaveTextContent(name));
    await user.keyboard("{ArrowDown}");
    await waitFor(() => expect(tip()).toBeNull());
  });

  it("lists what is folded away in the table too", () => {
    render(TreeChart, { collapsed: ["d"], options: { view: "table" } });

    expect(cells()).toEqual([
      ["Name", "Part of", "Level"],
      ["Pump", "", "1"],
      ["Drive", "Pump", "2"],
      ["Motor", "Drive", "3"],
      ["Coupling", "Drive", "3"],
      ["Wheel", "Pump", "2"],
    ]);
  });
});
