import { fireEvent, render, screen } from "@testing-library/svelte";
import { user } from "../../utils/user";
import SequenceSunburst from "./SequenceSunburst.test.svelte";

const slider = () => screen.getByRole("slider", { name: "Visits" });
const arcs = () =>
  Array.from(document.querySelectorAll<SVGPathElement>(".bx--viz-rings__arc"));
const colors = () =>
  arcs().map((arc) => arc.style.getPropertyValue("--bx-viz-color"));
const center = () =>
  Array.from(document.querySelectorAll("svg text tspan")).map(
    (node) => node.textContent,
  );
const rows = () =>
  screen
    .getAllByRole("button")
    .map((button) => button.textContent?.replace(/\s+/g, " ").trim());
const trail = () =>
  document
    .querySelector(".bx--viz-rings-trail")
    ?.textContent?.replace(/\s+/g, " ")
    .trim();

describe("SequenceSunburst", () => {
  it("colors by step, and counts who came to each one", () => {
    render(SequenceSunburst);

    const [home, search, cart, searchFirst] = colors();
    expect(search).toBe(searchFirst);
    expect(new Set([home, search, cart]).size).toBe(3);
    expect(center()).toEqual(["All", "100"]);
    expect(rows()).toEqual(["Home 50", "Search 100", "Cart 70"]);
  });

  it("leaves out the ways with a hidden step", async () => {
    render(SequenceSunburst);

    await user.click(screen.getByRole("button", { name: /Home/ }));
    expect(center()).toEqual(["All", "50"]);
    expect(rows()).toEqual(["Home", "Search 50", "Cart 50"]);
    expect(arcs()).toHaveLength(2);
  });

  it("says the way, and how many stopped", async () => {
    const onselect = vi.fn();
    render(SequenceSunburst, { options: { selectable: true }, onselect });

    slider().focus();
    await user.keyboard("{ArrowRight}{ArrowRight}{Enter}");
    expect(slider()).toHaveAttribute(
      "aria-valuetext",
      "Search: 50, 50%, Home, selected",
    );
    expect(onselect).toHaveBeenLastCalledWith({
      path: ["Home", "Search"],
      step: "Search",
      depth: 2,
      value: 50,
      share: 0.5,
      stopped: 30,
      rows: [
        { way: "Home/Search/Cart", visits: 20 },
        { way: "Home/Search", visits: 30 },
      ],
      originalEvent: expect.any(Event),
    });
  });

  it("lists only the steps that it draws", async () => {
    const { rerender } = render(SequenceSunburst, { options: { maxDepth: 2 } });
    expect(rows()).toEqual(["Home 50", "Search 100", "Cart 50"]);
    await rerender({ options: { maxDepth: 1 } });
    expect(rows()).toEqual(["Home 50", "Search 50"]);
  });

  it("can bring back a step that every way has", async () => {
    render(SequenceSunburst);

    const search = () => screen.getByRole("button", { name: /Search/ });
    await user.click(search());
    expect(rows()).toEqual(["Home", "Search", "Cart"]);
    await user.click(search());
    expect(rows()).toEqual(["Home 50", "Search 100", "Cart 70"]);
  });

  it("shows the way above the chart with `trail`, or to what is selected", async () => {
    render(SequenceSunburst, {
      options: { trail: true, selectable: true },
    });

    expect(trail()).toBe("");
    await fireEvent.mouseEnter(arcs()[1]);
    expect(trail()).toBe("HomeSearch 50% of 100");
    await user.click(arcs()[1]);
    await fireEvent.mouseEnter(arcs()[0]);
    expect(trail()).toBe("Home 50% of 100");
    await fireEvent.mouseLeave(arcs()[0]);
    expect(trail()).toBe("HomeSearch 50% of 100");
  });

  it("lists each way in the table", async () => {
    render(SequenceSunburst, { options: { toolbar: true } });

    await user.click(screen.getByRole("button", { name: "Show as table" }));
    expect(
      screen.getAllByRole("rowheader").map((cell) => cell.textContent?.trim()),
    ).toEqual([
      "Home",
      "Home › Search",
      "Home › Search › Cart",
      "Search",
      "Search › Cart",
    ]);
  });
});
