import { render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import HivePlot from "./HivePlot.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Ties" });
const said = () => slider().getAttribute("aria-valuetext");
const axes = () =>
  Array.from(document.querySelectorAll("g > .bx--viz-graph__name")).map(
    (name) => name.textContent,
  );

describe("HivePlot", () => {
  it("has an axis per group, and goes along each with the keys", async () => {
    const onhover = vi.fn();
    render(HivePlot, { onhover });
    expect(axes()).toEqual(["Parts1", "Assembly1", "Tests1"]);
    expect(slider()).toHaveAccessibleDescription("3 names, 2 links.");

    slider().focus();
    await user.keyboard("{ArrowRight}{ArrowRight}");
    // Both directions of a pair are one link.
    expect(said()).toBe(
      "Sealing, Assembly, 2 links. Linked to Cutting, Leak test",
    );
    expect(onhover.mock.lastCall?.[0]).toMatchObject({
      id: "seal",
      group: "Assembly",
      links: [
        { source: "cut", target: "seal" },
        { source: "seal", target: "test" },
      ],
    });
  });

  it("puts the axes in `order`, and those it doesn't have after them", () => {
    render(HivePlot, { options: { order: ["Tests", "Parts"] } });
    expect(axes()).toEqual(["Tests1", "Parts1", "Assembly1"]);
  });

  it("selects a node with Enter when `selectable`", async () => {
    const onselect = vi.fn();
    render(HivePlot, { options: { selectable: true }, onselect });
    slider().focus();
    await user.keyboard("{ArrowRight}{Enter}");

    expect(onselect.mock.lastCall?.[0]).toMatchObject({ id: "cut" });
    expect(screen.getByTestId("selected")).toHaveTextContent("cut");
    expect(said()).toMatch(/^Cutting, Parts, 1 link, selected\./);
  });
});
