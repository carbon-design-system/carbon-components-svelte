import { fireEvent, render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import ArcDiagram from "./ArcDiagram.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Line" });
const said = () => slider().getAttribute("aria-valuetext");
const names = () =>
  Array.from(document.querySelectorAll("g > .bx--viz-graph__name")).map(
    (name) => name.textContent,
  );
const lit = () =>
  Array.from(document.querySelectorAll(".bx--viz-graph__link")).map((link) =>
    link.classList.contains("bx--viz-graph__link--active"),
  );

describe("ArcDiagram", () => {
  it("goes along the line, with what each node is linked to", async () => {
    const onhover = vi.fn();
    render(ArcDiagram, { onhover });
    expect(said()).toBe("3 names, 3 links.");
    expect(slider()).toHaveAccessibleDescription(
      "3 names, 3 links. Largest: Cutting to Sealing, 40.",
    );

    slider().focus();
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(said()).toBe(
      "Leak test, Tests, 2 links. From Sealing 38. To Sealing 5",
    );
    expect(lit()).toEqual([false, true, true]);
    expect(onhover.mock.lastCall?.[0]).toMatchObject({
      kind: "node",
      id: "test",
      label: "Leak test",
      group: "Tests",
      row: { id: "test" },
      links: [
        { source: "seal", target: "test", value: 38 },
        { source: "test", target: "seal", value: 5 },
      ],
    });
  });

  it("has one link for both directions unless `directed`", async () => {
    render(ArcDiagram, { options: { directed: false } });
    expect(lit()).toHaveLength(2);
    slider().focus();
    await user.keyboard("{End}");
    expect(said()).toBe("Leak test, Tests, 1 link. Linked to Sealing 43");
  });

  it("hovers a link with its rows", async () => {
    const onhover = vi.fn();
    render(ArcDiagram, { onhover });
    const near = document.querySelectorAll(".bx--viz-graph__near")[2];

    await fireEvent.mouseMove(near);
    expect(onhover).toHaveBeenLastCalledWith({
      kind: "link",
      source: "test",
      target: "seal",
      value: 5,
      rows: [{ from: "test", to: "seal", n: 5 }],
    });
    expect(lit()).toEqual([false, false, true]);
    await fireEvent.mouseLeave(near);
    expect(onhover).toHaveBeenLastCalledWith(null);
  });

  it("hides the nodes of a group and their links", async () => {
    render(ArcDiagram);
    await user.click(screen.getByRole("button", { name: /Tests/ }));
    expect(names()).toEqual(["Cutting", "Sealing"]);
    expect(said()).toBe("2 names, 1 link.");
  });

  it("selects a node with Enter when `selectable`", async () => {
    const onselect = vi.fn();
    const { rerender } = render(ArcDiagram, { onselect });
    slider().focus();
    await user.keyboard("{ArrowRight}{Enter}");
    expect(onselect).not.toHaveBeenCalled();

    await rerender({ options: { selectable: true } });
    await user.keyboard("{Enter}");
    expect(onselect).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("selected")).toHaveTextContent("cut");
    expect(said()).toMatch(/^Cutting, Parts, 1 link, selected\./);
    await user.keyboard("{Enter}");
    expect(screen.getByTestId("selected").textContent).toBe("");
  });

  it("lists the links in the table, without a column for no amounts", async () => {
    const cells = () =>
      screen
        .getAllByRole("row")
        .map((row) =>
          Array.from(row.children).map((cell) => cell.textContent?.trim()),
        );
    const { rerender } = render(ArcDiagram, { options: { view: "table" } });
    expect(cells()).toEqual([
      ["From", "To", "Value"],
      ["Cutting", "Sealing", "40"],
      ["Sealing", "Leak test", "38"],
      ["Leak test", "Sealing", "5"],
    ]);
    await rerender({ options: { view: "table", value: undefined } });
    expect(cells()[1]).toEqual(["Cutting", "Sealing"]);
  });
});
